import type { MetadataRoute } from "next";
import { site } from "./site";
export default async function robots():Promise<MetadataRoute.Robots>{
  const {origin,indexable}=await site();
  return indexable
    ? {rules:{userAgent:"*",allow:"/",disallow:["/api/","/identity/"]},sitemap:origin+"/sitemap.xml"}
    : {rules:{userAgent:"*",disallow:"/"}};
}
