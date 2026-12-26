import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { entries } from "../../records";
import { site } from "../../site";

const illustrations:Record<string,string>={
  "fechas-estreno-anime":"/noticias-editorial.webp",
  "aplicaciones-web-instalables":"/tecnologia-editorial.webp",
};
type Props={params:Promise<{slug:string}>};
async function resolve({params}:Props){
  const {slug}=await params;
  const {origin,indexable}=await site();
  const visible=entries;
  const entry=visible.find(candidate=>candidate.slug===slug);
  if(!entry)notFound();
  return {entry,origin,indexable,related:visible.filter(candidate=>candidate.slug!==slug).slice(0,3)};
}
export async function generateMetadata(props:Props):Promise<Metadata>{
  const {entry,origin,indexable}=await resolve(props);
  const title=entry.title+" · NexoDistrito";
  const canonical=origin+"/articulo/"+entry.slug;
  const images=[origin+(illustrations[entry.slug] ?? "/noticias-editorial.webp")];
  return {title,description:entry.body,alternates:{canonical},robots:{index:indexable,follow:true},
    openGraph:{title,description:entry.body,url:canonical,type:"article",locale:"es_PE",section:entry.section,images},
    twitter:{card:"summary_large_image",title,description:entry.body,images}};
}
export default async function Detail(props:Props){
  const {entry,origin,related}=await resolve(props);
  const illustration=illustrations[entry.slug];
  const resources:Record<string,{href:string;label:string}[]>={
    "aplicaciones-web-instalables":[{href:"https://games.nexodistrito.lat/",label:"Explorar juegos desde el navegador"}],
    "clasificaciones-videojuegos":[{href:"https://games.nexodistrito.lat/",label:"Consultar el catálogo de juegos online"},{href:"https://wikigames.nexodistrito.lat/",label:"Consultar guías de videojuegos"}],
    "fechas-estreno-anime":[{href:"https://anime.nexodistrito.lat/",label:"Explorar el portal de anime"}],
  };
  const links=resources[entry.slug]??[];
  const schema={
    "@context":"https://schema.org","@type":"Article",headline:entry.title,
    description:entry.body,inLanguage:"es",articleSection:entry.section,
    mainEntityOfPage:origin+"/articulo/"+entry.slug,
    publisher:{"@type":"Organization",name:"NexoDistrito",url:"https://nexodistrito.lat/"},
    ...(illustration ? {image:origin+illustration} : {}),
  };
  return <>
    <header><a className="brand" href="/">NexoDistrito / {entry.section}</a></header>
    <main className="detail">
      <a href="/">← Volver a la portada</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll("<","\\u003c")}}/>
      <article className="reading">
        <p className="label">{entry.section} · {entry.summary}</p>
        <h1>{entry.title}</h1>
        {illustration&&<Image className="article-art" src={illustration} width={768} height={512} alt="" sizes="(max-width: 760px) 90vw, 720px"/>}
        <p>{entry.body}</p>
        {entry.sections?.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.text}</p></section>)}
        <p><a href={entry.reference}>Consultar fuente · {entry.source}</a></p>
        {links.length>0&&<section aria-labelledby="ecosystem-resources"><h2 id="ecosystem-resources">Recursos relacionados</h2><ul>{links.map(link=><li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></section>}
      </article>
      <section aria-labelledby="related">
        <h2 id="related">Más guías</h2>
        <ul>{related.map(item=><li key={item.slug}><a href={"/articulo/"+item.slug}>{item.title}</a></li>)}</ul>
      </section>
    </main>
  </>;
}
