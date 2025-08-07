import { DependencyManager, DependencyStore } from "src/dependencies";

const PACKAGE_DIRECTORY = '/Users/lennertderyck/Developer/Github/beta.haegepoorters.be/client';
const SCAN_DIRECTORIES = [
  // '/Users/lennertderyck/Developer/GitSweetMustard',
  '/Users/lennertderyck/Developer/Github',
]

const store = new DependencyStore()

const manager = new DependencyManager(process.cwd(), store);
// console.log(manager.list);
console.log('CHECK', await manager.update())
