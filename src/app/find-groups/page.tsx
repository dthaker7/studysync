import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";

export const metadata: Metadata = { title: "Find groups" };

const groups = [
  { name: "Exam Review Crew", detail: "3 of 5 members · Exam review", overlap: 6, when: "Usually Tue & Thu evenings", best: true },
  { name: "Weekend Web Devs", detail: "4 of 5 members · Homework help", overlap: 4, when: "Usually Sat & Sun mornings" },
  { name: "Late-Night Labs", detail: "2 of 4 members · Project discussion", overlap: 2, when: "Usually Mon & Wed after 9 PM" },
];

export default function FindGroupsPage() {
  return (
    <><AppHeader active="find" /><main className="dashboard"><h1>Suggested groups</h1><p className="dashboard-lede">Ranked by how many hours you and the group are both free each week.</p><div className="course-tabs"><button className="active" type="button">CS 409</button><button type="button">CS 425</button></div><section className="match-grid">{groups.map((group) => <article className={`match-card ${group.best ? "best" : ""}`} key={group.name}>{group.best ? <span className="best-label">Best match</span> : null}<h2>{group.name}</h2><p>{group.detail}</p><div className="overlap"><span>Schedule overlap</span><b>{group.overlap} hrs/week</b></div><div className="progress"><i style={{ width: `${group.overlap / 6 * 100}%` }} /></div><p className="when">{group.when}</p><div className="match-actions"><button className="button button-secondary button-small" type="button">View</button><button className="button button-small" type="button">Request to join</button></div></article>)}</section></main></>
  );
}
