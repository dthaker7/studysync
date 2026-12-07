import Link from "next/link";
import { Logo } from "@/components/logo";

const sampleSlots = [
  false, false, false, false, false, false, true,
  false, true, false, true, false, false, false,
  false, true, false, true, false, false, false,
  false, false, false, false, false, true, true,
];

export default function Home() {
  return (
    <main className="marketing-shell">
      <header className="marketing-nav">
        <Logo />
        <nav aria-label="Account">
          <Link className="text-link" href="/login">Log in</Link>
          <Link className="button button-small" href="/signup">Sign up</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">For online graduate students</span>
          <h1>Go from “anyone want to study?” to a session on the calendar.</h1>
          <p className="hero-lede">
            StudySync matches you with classmates in your courses based on when
            you&apos;re actually free, and shows every time in your own time zone.
          </p>
          <div className="hero-actions">
            <Link className="button" href="/signup">Get started, it&apos;s free</Link>
            <Link className="button button-secondary" href="/login">I have an account</Link>
          </div>

          <div className="benefits" aria-label="StudySync benefits">
            <div><b>1</b><strong>Match by course and free time</strong><span>Groups ranked by real schedule overlap</span></div>
            <div><b>2</b><strong>Your time zone, always</strong><span>No more converting times by hand</span></div>
            <div><b>3</b><strong>One home per group</strong><span>Sessions, agenda and members together</span></div>
          </div>
        </div>

        <div className="hero-preview" aria-label="StudySync product preview">
          <article className="preview-card group-preview">
            <div className="tag-row"><span className="tag">CS 409</span><span className="tag tag-success">6 hrs overlap</span></div>
            <h2>Exam Review Crew</h2>
            <p>3 members · Exam review</p>
            <button className="button button-small" type="button">Request to join</button>
          </article>
          <article className="preview-card calendar-preview">
            <h3>Thu, Nov 19 · everyone&apos;s free</h3>
            <div className="mini-grid">
              {sampleSlots.map((active, index) => (
                <span className={active ? "active" : ""} key={index} />
              ))}
            </div>
            <div className="session-chip">Midterm 2 review · 8:00–9:30 PM CT · 3 of 4 going</div>
          </article>
        </div>
      </section>
    </main>
  );
}
