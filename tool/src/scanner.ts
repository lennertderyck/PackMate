import * as fs from "fs";
import * as path from "path";

export const isPackageDirectoryValidator = (directoryPath: string) => {
  if (!fs.existsSync(directoryPath)) return false;
  if (!fs.statSync(directoryPath).isDirectory()) return false;
  else return fs.readdirSync(directoryPath).includes('package.json')
}

export const findPackageDirectories = (scanSourcePath: string): string[] => {
  const sourceDirectoryFiles = fs.readdirSync(scanSourcePath);
  return sourceDirectoryFiles.flatMap((file) => {
    const filePath = path.join(scanSourcePath, file);
    return isPackageDirectoryValidator(filePath) ? [filePath] : [];
  })
}

export const getProjectNameFromPath = (path: string) => {
  return path.split('/').pop()
}