import axios from "axios";
import { Package } from "./types";

export const fetchDependencyInfo = async (packageName: string): Promise<Package> => {
  const response = await axios<Package>(`https://registry.npmjs.org/${packageName}`);
  return response.data;
}