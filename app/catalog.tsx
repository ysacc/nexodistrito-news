"use client";
import { useState } from "react";
import type { Entry } from "./records";
import { ArticleLink, NewsSponsoredHint } from "./news-sponsored";

const pageSize = 12;

export function Catalog({entries}:{entries:Entry[]}) {
  const [page,setPage]=useState(1);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const categories=[...new Set(entries.map(entry=>entry.section))];
  const normalize=(text:string)=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
  const matches=entries.filter(entry=>(!category||entry.section===category) &&
    normalize([entry.title,entry.summary,entry.section].join(" ")).includes(normalize(query.trim())));
  const pages=Math.max(1,Math.ceil(matches.length/pageSize));
  const currentPage=Math.min(page,pages);
  const start=(currentPage-1)*pageSize;
  function turnPage(step:number) {
    setPage(currentPage+step);
    document.getElementById("ediciones-title")?.focus();
  }
  return <section id="ediciones" className="news-directory" aria-labelledby="ediciones-title">
    <div className="news-tools">
      <h2 id="ediciones-title" tabIndex={-1}>Explorar publicaciones</h2>
      <label htmlFor="search">Buscar<input id="search" type="search" value={query} placeholder="Título o tema" onChange={event=>{setQuery(event.target.value);setPage(1);}}/></label>
    </div>
    <nav className="topic-list" aria-label="Categorías">
      {["",...categories].map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>{setCategory(item);setPage(1);}}>{item||"Todas"}</button>)}
    </nav>
    <p role="status" className="news-results">{matches.length} {matches.length===1?"publicación":"publicaciones"}</p>
    <div className="news-list">{matches.slice(start,start+pageSize).map(entry=><article key={entry.slug} className="news-row">
      <div><span className="label">{entry.section}</span><h3><ArticleLink href={"/articulo/"+entry.slug}>{entry.title}</ArticleLink></h3><p>{entry.summary}</p><NewsSponsoredHint/></div>
      <ArticleLink className="news-row-link" aria-label={"Leer "+entry.title} href={"/articulo/"+entry.slug}>Leer <span aria-hidden="true">↗</span></ArticleLink>
    </article>)}</div>
    {pages>1&&<nav className="topic-list news-pagination" aria-label="Páginas de publicaciones">
      <button type="button" disabled={currentPage===1} onClick={()=>turnPage(-1)}>Anterior</button>
      <span role="status">Página {currentPage} de {pages}</span>
      <button type="button" disabled={currentPage===pages} onClick={()=>turnPage(1)}>Siguiente</button>
    </nav>}
    {!matches.length&&<p>No encontramos publicaciones con esos filtros.</p>}
  </section>;
}
