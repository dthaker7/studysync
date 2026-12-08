import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  let name = "Student";
  let availabilityCount = 0;
  const configured = isSupabaseConfigured();
  if (configured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    name = String(data?.claims?.user_metadata?.full_name ?? data?.claims?.email?.split("@")[0] ?? "Student");
    const userId = data?.claims?.sub;
    if (userId) {
      const { count } = await supabase.from("availability_slots").select("id", { count: "exact", head: true }).eq("profile_id", userId);
      availabilityCount = count ?? 0;
    }
  }

  return (
    <>
      <AppHeader name={name} />
      <main className="dashboard">
        {!configured ? <div className="setup-note"><strong>Preview mode:</strong> connect a Supabase project in <code>.env.local</code> to enable real accounts and saved data.</div> : null}
        <h1>Good evening, {name}</h1>
        <p className="dashboard-lede">Here&apos;s your week. All times are shown in your time zone.</p>
        <div className="dashboard-grid">
          <section className="panel">
            <h2>Upcoming sessions</h2>
            <article className="session-card">
              <div className="date-block"><span>SAT</span><b>21</b></div>
              <div><h3>Paxos &amp; Raft walkthrough</h3><p>10:00–11:30 AM · Night Owl Coders · CS 425</p></div>
              <span className="going">Going ✓</span>
            </article>
            <div className="empty-callout">
              <strong>No session yet for Exam Review Crew</strong>
              <p>Pick a time on the group calendar. We highlight when everyone is free.</p>
              <Link className="button button-small" href="/groups/exam-review-crew?member=1&tab=calendar">Find a time</Link>
            </div>
            <div className="availability-inline"><strong>Your availability</strong><span>{availabilityCount} hrs/week</span><Link href="/availability">Edit availability</Link></div>
          </section>
          <aside className="panel">
            <h2>My groups</h2>
            <div className="group-list">
              <Link className="group-row" href="/groups/exam-review-crew?member=1"><strong>Exam Review Crew</strong><span>CS 409 · 4 members</span></Link>
              <Link className="group-row" href="/groups/night-owl-coders?member=1"><strong>Night Owl Coders</strong><span>CS 425 · 5 members</span></Link>
            </div>
            <Link className="button button-secondary button-small find-more" href="/find-groups">+ Find more groups</Link>
          </aside>
        </div>
      </main>
    </>
  );
}
