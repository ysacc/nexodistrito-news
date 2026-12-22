import type { Metadata } from "next";
import Image from "next/image";
import { Catalog } from "./catalog";
import { ArticleLink, NewsSponsoredNotice, NewsSponsoredHint } from "./news-sponsored";
import { entries } from "./records";
import { site } from "./site";

export async function generateMetadata():Promise<Metadata>{
  const {origin,indexable}=await site();
  const title="Noticias y guías de videojuegos, anime y tecnología | NexoDistrito";
  const description="Consulta guías en español sobre estrenos de anime, clasificación de videojuegos y aplicaciones web.";
  const url=origin+"/";
  const images=[origin+"/noticias-editorial.webp"];
  return {title,description,alternates:{canonical:url},robots:{index:indexable,follow:true},
    openGraph:{title,description,url,images,type:"website",locale:"es_PE"},
    twitter:{card:"summary_large_image",title,description,images}};
}
export default function Home(){
  const lead=entries.find(entry=>entry.slug==="fechas-estreno-anime")!;
  return <div className="news">
    <header className="news-bar">
      <a className="brand" href="/"><span aria-hidden="true">N</span> NexoDistrito <small>NOTICIAS</small></a>
      <nav aria-label="Ecosistema">
        <a href="https://anime.nexodistrito.lat">Anime</a>
        <a href="https://manga.nexodistrito.lat">Manga y manhwa</a>
        <a href="https://games.nexodistrito.lat">Juegos</a>
      </nav>
    </header>
    <main>
      <div className="news-masthead">
        <h1>Noticias</h1><p>Guías y análisis sobre anime, videojuegos y tecnología.</p>
      </div>
      <NewsSponsoredNotice/>
      <section className="news-lead" aria-label="Guía destacada">
        <ArticleLink className="news-cover" href={"/articulo/"+lead.slug} aria-label={lead.title}>
          <Image src="/noticias-editorial.webp" alt="" width={768} height={512} priority sizes="(max-width: 760px) 95vw, 52vw"/>
        </ArticleLink>
        <div className="news-lead-copy">
          <p className="label">{lead.section}</p>
          <h2><ArticleLink href={"/articulo/"+lead.slug}>{lead.title}</ArticleLink></h2>
          <p>{lead.body}</p>
          <ArticleLink className="news-read" href={"/articulo/"+lead.slug}>Leer la guía <span aria-hidden="true">→</span></ArticleLink>
          <NewsSponsoredHint/>
        </div>
      </section>
      <Catalog entries={entries}/>
    </main>
    <footer><a href="https://nexodistrito.lat/">NexoDistrito</a> <a href="https://games.nexodistrito.lat/">Arcade Nexus</a> <a href="https://wikigames.nexodistrito.lat/">WikiGames</a></footer>
  </div>;
}
