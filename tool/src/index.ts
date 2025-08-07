import { findPackageDirectories, getProjectNameFromPath } from "./scanner";

const SCAN_DIRECTORIES = [
  // '/Users/lennertderyck/Developer/GitSweetMustard',
  '/Users/lennertderyck/Developer/Github',
]

const SCAN_DIRECTORY_PROJECTS = SCAN_DIRECTORIES.map(directory => ({
  directory,
  projects: findPackageDirectories(directory)
}));

const mapped = SCAN_DIRECTORY_PROJECTS.map((result) => (
  [
    '',
    'Projects found in: ' + result.directory,
    result.projects.map(project => '- ' + getProjectNameFromPath(project)).join('\n')
  ].join('\n')
));