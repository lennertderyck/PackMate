import axios from "axios";
import { Config, JsonDB } from "node-json-db";
import { Package, QueryCache } from "./types";

const MAX_AGE = 1000 * 60 * 60 // 1 hour

type StoredDependency = QueryCache<Package>;

export const DependencyStore = () => {
  const db = new JsonDB(new Config("PackMate", true, false, '/'));
  
  const fetch = async (packageName: string): Promise<Package> => {
    const response = await axios<Package>(`https://registry.npmjs.org/${packageName}`);
    return response.data;
  }
  
  const store = async (packageName: string, dependency: Package) => {
    db.push(`/dependencies/${packageName}`, {
      payload: dependency,
      lastUpdated: new Date().toISOString()
    });
  };
  
  const query = (packageName: string) => {
    return db.getObject<StoredDependency>('/dependencies/' + packageName);
  }
  
  const sync = async (packageName: string) => {
    const fetched = await fetch(packageName);
    await store(packageName, fetched);
    return fetched;
  }
  
  const validate = async (cache: StoredDependency | undefined) => {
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
  };
  
  const getDependency = async (packageName: string): Promise<Package> => {
    const cached = await query(packageName);
    const { isStale, cache } = await validate(cached);
    if (isStale) return sync(packageName);
    return cache.payload;
  }
  
  const clear = () => {
    db.delete('/dependencies');
  }
  
  return {
    getDependency,
    clear,
  }
}