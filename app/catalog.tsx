"use client";
import { useState } from "react";
import type { Entry } from "./records";
export function Catalog({entries}:{entries:Entry[]}) {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const categoryOf=(entry:Entry)=>entry.section;
  const categories=[...new Set(entries.map(categoryOf))].sort();
  const normalize=(text:string)=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
  const matches=entries.filter(entry=>(!category || categoryOf(entry)===category) && normalize([entry.title,entry.summary,entry.section].join(" ")).includes(normalize(query.trim())));
  return <section aria-label="Contenido">
    <label htmlFor="search">Buscar por título o categoría</label>
    <input id="search" type="search" value={query} onChange={event=>setQuery(event.target.value)} />
    <label htmlFor="category">Categoría</label>
    <select id="category" value={category} onChange={event=>setCategory(event.target.value)}>
      <option value="">Todas</option>
      {categories.map(option=><option key={option}>{option}</option>)}
    </select>
    <p role="status">{matches.length} {matches.length===1?"resultado":"resultados"}</p>
    <div className="grid">{matches.map(entry=><article key={entry.title}>
      <span className="label">{entry.section}</span><h2><a href={"/articulo/"+entry.slug}>{entry.title}</a></h2>
      <p>{entry.summary}</p><p>{entry.body.split(". ")[0]}.</p>
      <a href={entry.reference}>Consultar fuente · {entry.source}</a>
    </article>)}</div>
  </section>;
}
