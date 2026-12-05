import type { MetadataRoute } from "next";
import { entries } from "./records";
import { site } from "./site";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const {origin,indexable}=await site();
  if(!indexable)return [];
  const visible=entries;
  return [{url:origin+"/"}, ...visible.map(entry=>({url:origin+"/articulo/"+entry.slug}))];
}
