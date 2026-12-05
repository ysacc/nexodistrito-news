import type { MetadataRoute } from "next";
import { site } from "./site";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const {origin,indexable}=await site();
  return indexable?[{url:origin+"/"}]:[];
}
