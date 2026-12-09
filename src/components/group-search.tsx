"use client";
import { useState } from "react";
import Link from "next/link";

type Group = { id: string; name: string; description: string | null };
export function GroupSearch({ course }: { course: string }) {
  const [query,setQuery]=useState("");
  const [results,setResults]=useState<Group[]|null>(null);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function search() {
    setPending(true);setError("");setResults(null);
    try {
      const res=await fetch("/api/groups?course="+encodeURIComponent(course),{cache:"no-store"});
      if(!res.ok) throw new Error("Unable to search groups. Please try again.");
      const body=await res.json() as {groups:Group[]};
      const term=query.trim().toLowerCase();
      setResults(body.groups.filter(g=>g.name.toLowerCase().includes(term)||(g.description??"").toLowerCase().includes(term)));
    } catch {setError("Unable to search groups. Please try again.");}
    finally {setPending(false);}
  }
  return <section className="panel group-search"><form onSubmit={e=>{e.preventDefault();void search();}}><div className="field"><label htmlFor="group-search">Search groups in this course</label><input id="group-search" value={query} onChange={e=>{setQuery(e.target.value);setResults(null);}} placeholder="Group name or topic" disabled={pending}/></div><button type="submit" className="button button-small" disabled={pending}>{pending?"Searching…":"Search groups"}</button></form>{error&&<p role="alert" className="form-message">{error}</p>}{results&&<div role="status"><p>{results.length} matching {results.length===1?"group":"groups"}</p>{results.length>0&&<div className="group-list">{results.map(g=><Link key={g.id} className="group-row" href={"/groups/"+g.id}><strong>{g.name}</strong><span>{g.description}</span></Link>)}</div>}</div>}</section>;
}
