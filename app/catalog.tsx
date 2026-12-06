"use client";
import { useState } from "react";
import type { Entry } from "./records";

export function Catalog({entries}:{entries:Entry[]}) {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const categories=[...new Set(entries.map(entry=>entry.section))];
  const normalize=(text:string)=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
  const matches=entries.filter(entry=>(!category||entry.section===category) &&
    normalize([entry.title,entry.summary,entry.section].join(" ")).includes(normalize(query.trim())));
  return <section id="ediciones" className="news-directory" aria-labelledby="ediciones-title">
    <div className="news-tools">
      <h2 id="ediciones-title">Explorar publicaciones</h2>
      <label htmlFor="search">Buscar<input id="search" type="search" value={query} placeholder="Título o tema" onChange={event=>setQuery(event.target.value)}/></label>
    </div>
    <nav className="topic-list" aria-label="Categorías">
      {["",...categories].map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>setCategory(item)}>{item||"Todas"}</button>)}
    </nav>
    <p role="status" className="news-results">{matches.length} {matches.length===1?"publicación":"publicaciones"}</p>
    <div className="news-list">{matches.map(entry=><article key={entry.slug} className="news-row">
      <div><span className="label">{entry.section}</span><h3><a href={"/articulo/"+entry.slug}>{entry.title}</a></h3><p>{entry.summary}</p></div>
      <a className="news-row-link" aria-label={"Leer "+entry.title} href={"/articulo/"+entry.slug}>Leer <span aria-hidden="true">↗</span></a>
    </article>)}</div>
    {!matches.length&&<p>No encontramos publicaciones con esos filtros.</p>}
  </section>;
}
