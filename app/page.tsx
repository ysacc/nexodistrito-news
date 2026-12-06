import type { Metadata } from "next";
import Image from "next/image";
import { Catalog } from "./catalog";
import { entries } from "./records";

export const metadata:Metadata={
  title:"Noticias · NexoDistrito",
  description:"Guías y análisis en español sobre tecnología, anime, manga y videojuegos.",
  alternates:{canonical:"https://news.nexodistrito.lat/"},
};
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
      <section className="news-lead" aria-label="Guía destacada">
        <a className="news-cover" href={"/articulo/"+lead.slug} aria-label={lead.title}>
          <Image src="/noticias-editorial.webp" alt="" width={768} height={512} priority sizes="(max-width: 760px) 95vw, 52vw"/>
        </a>
        <div className="news-lead-copy">
          <p className="label">{lead.section}</p>
          <h2><a href={"/articulo/"+lead.slug}>{lead.title}</a></h2>
          <p>{lead.body}</p>
          <a className="news-read" href={"/articulo/"+lead.slug}>Leer la guía <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <Catalog entries={entries}/>
    </main>
    <footer>NexoDistrito <a href="https://games.nexodistrito.lat">Arcade Nexus</a></footer>
  </div>;
}
