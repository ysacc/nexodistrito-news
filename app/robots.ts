import type { MetadataRoute } from "next";
import { site } from "./site";
export default async function robots():Promise<MetadataRoute.Robots>{
  const {origin,indexable}=await site();
  return {rules:{userAgent:"*",allow:indexable?"/":undefined,disallow:indexable?undefined:"/"},sitemap:indexable?origin+"/sitemap.xml":undefined};
}
