import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { entries } from "../../records";
import { site } from "../../site";

type Props={params:Promise<{slug:string}>};
async function resolve({params}:Props){
  const {slug}=await params;
  const {origin,name}=await site();
  const visible=entries;
  const entry=visible.find(candidate=>candidate.slug===slug);
  if(!entry)notFound();
  return {entry,origin,related:visible.filter(candidate=>candidate.slug!==slug).slice(0,3)};
}
export async function generateMetadata(props:Props):Promise<Metadata>{
  const {entry,origin}=await resolve(props);
  const title=entry.title+" · NexoDistrito";
  const canonical=origin+"/articulo/"+entry.slug;
  return {title,description:entry.body,alternates:{canonical},
    openGraph:{title,description:entry.body,url:canonical,type:"article"}};
}
export default async function Detail(props:Props){
  const {entry,related}=await resolve(props);
  const illustration=entry.slug==="fechas-estreno-anime"?"/noticias-editorial.webp":
    entry.slug==="aplicaciones-web-instalables"?"/tecnologia-editorial.webp":null;
  return <>
    <header><a className="brand" href="/">NexoDistrito / {entry.section}</a></header>
    <main className="detail">
      <a href="/">← Volver a la portada</a>
      <article className="reading">
        <p className="label">{entry.section} · {entry.summary}</p>
        <h1>{entry.title}</h1>
        {illustration&&<Image className="article-art" src={illustration} width={768} height={512} alt="" sizes="(max-width: 760px) 90vw, 720px"/>}
        <p>{entry.body}</p>
        {entry.sections?.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.text}</p></section>)}
        <p><a href={entry.reference}>Consultar fuente · {entry.source}</a></p>
      </article>
      <section aria-labelledby="related">
        <h2 id="related">Más guías</h2>
        <ul>{related.map(item=><li key={item.slug}><a href={"/articulo/"+item.slug}>{item.title}</a></li>)}</ul>
      </section>
    </main>
  </>;
}
