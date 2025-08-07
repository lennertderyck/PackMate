import axios from 'axios';
import { execSync } from 'child_process';
import fs from 'fs';
import { Config, JsonDB } from 'node-json-db';
import semver from 'semver';
import { PackageJson } from 'type-fest';
import { DependencyStatus, Package, ProjectDependency, QueryCache } from './types';

const SUPPORTED_DEPENDENCY_TYPES = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const MAX_AGE = 1000 * 60 * 60 // 1 hour

type StoredPackage = QueryCache<Package>;

export const mapDependenciesObject = (dependencies: PackageJson.Dependency, type: string): ProjectDependency[] => {
  return Object.keys(dependencies).map((key) => {
    return {
      name: key,
      version: dependencies[key],
      type,
    }
  });
}

/**
 * @returns null:     Not a version number.
 * @returns boolean:  Is outdated.
 */
export const versionCheck = (currentVersion: string, latestVersion: string): DependencyStatus => {
  if (currentVersion === 'latest') return { satisfies: true, update: true };
  else {
    const satisfies = semver.satisfies(latestVersion, currentVersion);
    return { satisfies, update: !satisfies };
  } 
}

export class DependencyStore {
  private db = new JsonDB(new Config("PackMate", true, false, '/'));
  private dataPath = '/dependencies'
  
  async fetch(packageName: string): Promise<Package> {
    console.log('Fetching dependency:', packageName);
    const response = await axios<Package>(`https://registry.npmjs.org/${packageName}`);
    return response.data;
  }
  
  async save(packageName: string, dependency: Package) {
    this.db.push(`${this.dataPath}/${packageName}`, {
      payload: dependency,
      lastUpdated: new Date().toISOString()
    });
    return dependency;
  }
  
  async query(packageName: string) {
    try {
      return this.db.getObjectDefault<StoredPackage>(`${this.dataPath}/` + packageName, undefined);
    } catch (error) {
      return undefined;
    }
  }
  
  async sync(packageName: string) {
    const fetched = await this.fetch(packageName);
    return await this.save(packageName, fetched);
  }
  
  async validate(cache: StoredPackage | undefined) {
    if (!cache) return {
      isStale: true,
      cache: null,
    };
    else {
      const lastUpdated = new Date(cache.lastUpdated).getTime();
      const now = new Date().getTime();
      return {
        isStale: (now - lastUpdated) > MAX_AGE,
        cache,
      };
    }
  }
  
  async package(packageName: string): Promise<Package> {
    const cached = await this.query(packageName);
    const { isStale, cache } = await this.validate(cached);
    if (isStale) return this.sync(packageName);
    return cache.payload;
  }
  
  clear() {
    this.db.delete('/dependencies');
  }
}

export class DependencyManager {
  packageJson: PackageJson;
  dependencies: (ProjectDependency)[] = [];
  
  constructor(private directory: string, private store: DependencyStore) {
    this.getPackageFile();
    this.refresh();
  }
  
  private getPackageFile(directory: string = this.directory): PackageJson {
    const raw = fs.readFileSync(`${directory}/package.json`, 'utf8');
    return this.packageJson = JSON.parse(raw);
  }
  
  private refresh() {
    return this.dependencies = SUPPORTED_DEPENDENCY_TYPES.flatMap((supportedType) => {
      if (!this.packageJson[supportedType]) return [];
      return mapDependenciesObject(this.packageJson[supportedType] as PackageJson.Dependency, supportedType);
    })
  }
  
  get list() {
    return Promise.all(this.dependencies.map((dep) => this.package(dep.name)));
  }
  
  package(name: string) {
    const isListed = this.dependencies.find((dep) => dep.name === name);
    return !isListed ? undefined : this.store.package(name);
  }
  
  // Check wich dependencies are outdated
  async check(): Promise<ProjectDependency[]> {
    return this.dependencies = await Promise.all(this.dependencies.map(async (dep) => {
      const packge = await this.package(dep.name);
      const result = versionCheck(dep.version, packge['dist-tags'].latest);
      
      return {
        ...dep,
        status: {
          update: result.update,
          satisfies: result.satisfies,
        }
      }
    }))
  }
  
  get status() {
    return {
      availableUpdates: this.dependencies.filter((dep) => !dep.status?.update),
    }
  }
  
  update() {
    const shouldUpdate = this.status.availableUpdates.length > 0;
    if (!shouldUpdate) console.log('No updates available');
    else {
      execSync('npm update');
      this.refresh();
    }
  }
}