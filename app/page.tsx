import type { Metadata } from "next";
import { Catalog } from "./catalog";
import { entries } from "./records";
export const metadata:Metadata={
  title:"Noticias · NexoDistrito",
  description:"Guías en español sobre tecnología, anime, manga y videojuegos.",
  alternates:{canonical:"https://news.nexodistrito.lat/"},
};
export default async function Home(){
  const title="Noticias";
  return <>
    <header><a className="brand" href="/">NexoDistrito / {title}</a>
      <nav aria-label="Ecosistema">
        <a href="https://anime.nexodistrito.lat">Anime</a>
        <a href="https://manga.nexodistrito.lat">Manga</a>
        <a href="https://news.nexodistrito.lat">Noticias</a>
        <a href="https://games.nexodistrito.lat">Juegos</a>
      </nav>
    </header>
    <main>
      <section className="intro"><span className="label">TECNOLOGÍA Y ENTRETENIMIENTO</span>
        <h1>{title}</h1><p>Guías sobre tecnología, anime, manga y videojuegos con enlaces a las fuentes.</p>
      </section>
      <Catalog entries={entries}/>
    </main>
    <footer>NexoDistrito <a href="https://games.nexodistrito.lat">Arcade Nexus</a></footer>
  </>;
}
