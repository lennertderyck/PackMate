export interface ProjectDependency {
  name: string;
  version: string;
  type: string;
  status?: DependencyStatus;
}

export interface DependencyStatus {
  update: boolean;
  satisfies: boolean;
}

export interface Package {
  'dist-tags': {
    latest: string;
  }
}

export interface QueryCache<T> {
  payload: T;
  lastUpdated: string;
}