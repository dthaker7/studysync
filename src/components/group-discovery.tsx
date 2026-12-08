"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { DemoGroup } from "@/lib/demo-groups";

const requestKey = "studysync:join-requests";

export function GroupDiscovery({ groups, saved }: { groups: DemoGroup[]; saved: boolean }) {
  const [course, setCourse] = useState<"CS 409" | "CS 425">("CS 409");
  const [requested, setRequested] = useState<Set<string>>(new Set());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { setRequested(new Set(JSON.parse(localStorage.getItem(requestKey) ?? "[]"))); } catch { setRequested(new Set()); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleGroups = useMemo(() => groups.filter((group) => group.course === course), [course, groups]);
  const updateRequest = (slug: string) => {
    setRequested((current) => {
      const next = new Set(current);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      localStorage.setItem(requestKey, JSON.stringify([...next]));
      return next;
    });
  };

  return (
    <>
      {saved ? <div className="success-banner" role="status">Availability saved. Your matches have been refreshed.</div> : null}
      <div className="course-tabs" aria-label="Course filter">
        {(["CS 409", "CS 425"] as const).map((code) => <button aria-pressed={course === code} className={course === code ? "active" : ""} key={code} onClick={() => setCourse(code)} type="button">{code}</button>)}
      </div>
      <section className="match-grid">
        {visibleGroups.map((group) => {
          const pending = requested.has(group.slug);
          return <article className={`match-card ${group.best ? "best" : ""}`} key={group.slug}>
            {group.best ? <span className="best-label">Best match</span> : null}
            <h2>{group.name}</h2><p>{group.detail}</p>
            <div className="overlap"><span>Schedule overlap</span><b>{group.overlap} hrs/week</b></div>
            <div className="progress"><i style={{ width: `${Math.min(100, group.overlap / 6 * 100)}%` }} /></div>
            <p className="when">{group.when}</p>
            <div className="match-actions"><Link className="button button-secondary button-small" href={`/groups/${group.slug}`}>View</Link><button className={`button button-small ${pending ? "button-pending" : ""}`} onClick={() => updateRequest(group.slug)} type="button">{pending ? "Cancel request" : "Request to join"}</button></div>
          </article>;
        })}
      </section>
    </>
  );
}
