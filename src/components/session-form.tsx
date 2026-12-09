"use client";

import { useState } from "react";
import { proposeSession } from "@/app/groups/actions";
import { SubmitButton } from "./submit-button";

export function SessionForm({ group, times }: { group: string; times: { value: string; label: string }[] }) {
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(30);
  const available = new Set(times.map(t => Date.parse(t.value)));
  const durations = [30,60,90,120].filter(d => start && Array.from({ length: d/30 }, (_,i) => Date.parse(start)+i*1800000).every(t => available.has(t)));
  return <form action={proposeSession}>
    <input type="hidden" name="group" value={group}/>
    <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" required minLength={2} maxLength={120}/></div>
    <div className="field"><label htmlFor="start">Shared start time</label><select id="start" name="start" required value={start} onChange={e=>{setStart(e.target.value);setDuration(30);}}><option value="" disabled>Choose a time</option>{times.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
    <div className="field"><label htmlFor="duration">Duration</label><select id="duration" name="duration" value={duration} disabled={!start} onChange={e=>setDuration(Number(e.target.value))}>{(start?durations:[30]).map(d=><option key={d} value={d}>{d} minutes</option>)}</select><small className="field-hint">Only durations that fit everyone&apos;s shared availability are offered.</small></div>
    <div className="field"><label htmlFor="url">Meeting link (optional)</label><input id="url" name="url" type="url" placeholder="https://…"/></div>
    <div className="field"><label htmlFor="agenda">Agenda (optional)</label><textarea id="agenda" name="agenda" maxLength={2000}/></div>
    <SubmitButton disabled={!start||!durations.includes(duration)} pendingLabel="Scheduling…">Propose session</SubmitButton>
  </form>;
}
