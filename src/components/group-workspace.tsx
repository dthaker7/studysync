"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import type { DemoGroup } from "@/lib/demo-groups";

const requestKey = "studysync:join-requests";

export function GroupWorkspace({ group, member, initialTab = "overview" }: { group: DemoGroup; member: boolean; initialTab?: string }) {
  const [requested, setRequested] = useState(false);
  const [tab, setTab] = useState(["overview", "calendar", "members"].includes(initialTab) ? initialTab : "overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [sessionPlanned, setSessionPlanned] = useState(false);
  const [rsvp, setRsvp] = useState("going");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setRequested(new Set(JSON.parse(localStorage.getItem(requestKey) ?? "[]")).has(group.slug));
        setSessionPlanned(localStorage.getItem(`studysync:session:${group.slug}`) === "1");
      } catch { /* Local demo state is optional. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [group.slug]);

  const toggleRequest = () => {
    let requests = new Set<string>();
    try { requests = new Set(JSON.parse(localStorage.getItem(requestKey) ?? "[]")); } catch { requests = new Set(); }
    if (requests.has(group.slug)) requests.delete(group.slug); else requests.add(group.slug);
    localStorage.setItem(requestKey, JSON.stringify([...requests]));
    setRequested(requests.has(group.slug));
  };

  const propose = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    localStorage.setItem(`studysync:session:${group.slug}`, "1");
    setSessionPlanned(true);
    setModalOpen(false);
    setTab("overview");
  };

  if (!member) {
    return <main className="dashboard group-detail"><Link className="back-link" href="/find-groups">← Back to suggested groups</Link><div className="group-detail-grid"><section className="panel"><div className="tag-row-left"><span className="tag">{group.course}</span><span className="tag">{group.focus}</span><span className="tag neutral">{group.detail.split(" · ")[0]}</span></div><h1>{group.name}</h1><p className="group-description">{group.description}</p><h2>Members</h2><div className="member-list">{group.members.map((item) => <div className="member-row" key={item.name}><span className="avatar">{item.initials}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span></div>)}</div><div className="detail-actions"><button className={`button ${requested ? "button-pending" : ""}`} onClick={toggleRequest} type="button">{requested ? "Cancel request" : "Request to join"}</button><Link className="button button-secondary" href="/find-groups">Back</Link></div></section><aside className="panel overlap-panel"><h2>When you overlap</h2><b>{group.overlap} hrs/week, shown in your time zone</b><div className="overlap-times"><span><strong>Tue</strong>8:00–10:00 PM</span><span><strong>Thu</strong>8:00–10:00 PM</span><span><strong>Sun</strong>10:00 AM–12:00 PM</span></div><p>Your profile, courses and availability are shared with the organizer when you request to join.</p></aside></div></main>;
  }

  return <main className="dashboard group-workspace"><div className="workspace-title"><div><p><Link href="/dashboard">Dashboard</Link> / {group.name}</p><h1>{group.name}</h1></div><div className="tag-row-left"><span className="tag">{group.course}</span><span className="tag">{group.focus}</span></div></div><div className="workspace-tabs" role="tablist">{["overview", "calendar", "members"].map((value) => <button aria-selected={tab === value} className={tab === value ? "active" : ""} key={value} onClick={() => setTab(value)} role="tab" type="button">{value[0].toUpperCase() + value.slice(1)}</button>)}</div>{tab === "overview" ? <div className="dashboard-grid"><section className="panel"><h2>Next session</h2>{sessionPlanned ? <article className="session-card"><div className="date-block"><span>THU</span><b>19</b></div><div><h3>Midterm 2 review</h3><p>8:00–9:30 PM · Meeting link optional</p></div></article> : <div className="empty-callout"><strong>Nothing scheduled yet</strong><p>Everyone in the group is free at six shared hours this week.</p><button className="button button-small" onClick={() => setTab("calendar")} type="button">Find a time everyone&apos;s free</button></div>}{sessionPlanned ? <div className="rsvp-row"><strong>Your RSVP</strong>{[["going", "✓ Going"], ["maybe", "Maybe"], ["cant-go", "Can’t go"]].map(([value, label]) => <button className={rsvp === value ? "active" : ""} key={value} onClick={() => setRsvp(value)} type="button">{label}</button>)}</div> : null}<div className="post-box"><b>Pinned by Kaushal</b><p>Midterm 2 covers React hooks, REST APIs and MongoDB. Bring one question each!</p></div></section><aside className="panel"><h2>Members ({group.members.length + 1})</h2><div className="member-list">{group.members.map((item) => <div className="member-row" key={item.name}><span className="avatar">{item.initials}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span></div>)}<div className="member-row"><span className="avatar">YOU</span><span><strong>You</strong><small>Your selected time zone</small></span></div></div></aside></div> : null}{tab === "calendar" ? <section className="panel calendar-panel"><div><h2>Shared availability</h2><p>Darker slots work for more members.</p></div><div className="shared-calendar">{Array.from({ length: 35 }, (_, index) => <button aria-label={`Shared time slot ${index + 1}`} className={index === 10 || index === 17 || index === 24 ? "all-free" : index % 5 === 0 ? "some-free" : ""} key={index} onClick={() => setModalOpen(true)} type="button">{index === 10 || index === 17 ? "All 4" : ""}</button>)}</div><button className="button" onClick={() => setModalOpen(true)} type="button">+ Propose session</button></section> : null}{tab === "members" ? <section className="panel members-panel"><h2>Group members</h2><div className="member-list">{group.members.map((item) => <div className="member-row" key={item.name}><span className="avatar">{item.initials}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span></div>)}</div></section> : null}{modalOpen ? <div className="modal-backdrop" role="presentation"><form aria-label="Propose a session" className="session-modal" onSubmit={propose}><button aria-label="Close" className="modal-close" onClick={() => setModalOpen(false)} type="button">×</button><h2>Propose a session</h2><div className="field"><label htmlFor="session-title">Title</label><input defaultValue="Midterm 2 review" id="session-title" required /></div><div className="field"><label htmlFor="session-when">When</label><select defaultValue="thu" id="session-when"><option value="thu">Thu, 8:00–9:30 PM</option><option value="sun">Sun, 10:00–11:30 AM</option></select></div><div className="field"><label htmlFor="session-link">Meeting link (optional)</label><input id="session-link" placeholder="Paste a Zoom or Meet link" type="url" /></div><div className="field"><label htmlFor="session-agenda">Agenda (optional)</label><textarea defaultValue="Hooks recap and past exam questions" id="session-agenda" /></div><div className="modal-actions"><button className="button button-secondary" onClick={() => setModalOpen(false)} type="button">Cancel</button><button className="button" type="submit">Propose session</button></div></form></div> : null}</main>;
}
