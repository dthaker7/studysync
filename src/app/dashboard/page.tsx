import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { createClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Dashboard" };
export default async function DashboardPage() {
  const db=await createClient();
  const {data:claims}=await db.auth.getClaims();
  const user=claims?.claims?.sub;
  if(!user) redirect("/login");
  const name=String(claims.claims.user_metadata?.full_name??claims.claims.email?.split("@")[0]??"Student");
  const [{data:profile,error:profileError},{data:memberships,error:memberError},{count,error:availabilityError}]=await Promise.all([
    db.from("profiles").select("timezone,onboarding_completed").eq("id",user).maybeSingle(),
    db.from("group_members").select("group_id,role").eq("profile_id",user),
    db.from("availability_slots").select("id",{count:"exact",head:true}).eq("profile_id",user)
  ]);
  if(profileError||memberError||availabilityError) throw new Error("Could not load your dashboard.");
  if(!profile) redirect("/onboarding");
  if(!profile.onboarding_completed) redirect("/availability");
  const ids=(memberships??[]).map(m=>m.group_id);
  const [{data:groups,error:groupError},{data:sessions,error:sessionError}]=ids.length?await Promise.all([
    db.from("study_groups").select("id,name,focus").in("id",ids),
    db.from("sessions").select("id,group_id,title,starts_at,ends_at").in("group_id",ids).gte("ends_at",new Date().toISOString()).order("starts_at")
  ]):[{data:[],error:null},{data:[],error:null}];
  if(groupError||sessionError) throw new Error("Could not load your groups.");
  const {data:rsvps}=sessions?.length?await db.from("session_rsvps").select("session_id,response").eq("profile_id",user).in("session_id",sessions.map(s=>s.id)):{data:[]};
  const format=(d:string)=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:profile.timezone,weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(d));}catch{return new Date(d).toISOString();}};
  return (
    <>
      <AppHeader name={name}/>
      <<main className="dashboard">
      <<h1>Welcome, {name}</h1>
      <<p className="dashboard-lede">Your study groups and upcoming sessions, in your selected time zone.</p>
      <<div className="dashboard-grid">
      <<section className="panel">
      <<h2>Upcoming sessions</h2>{!sessions?.length&&<div className="empty-callout">
      <<strong>No upcoming sessions</strong>
      <<p>Join a group and propose a time on its calendar.</p>
      <<Link className="button button-small" href="/find-groups">Find groups</Link>
      <</div>}{(sessions??[]).map(s=>
      <<article key={s.id} className="session-card">
      <<div>
      <<h3>
      <<Link href={"/groups/"+s.group_id}>{s.title}</Link>
      <</h3>
      <<p>{groups?.find(g=>g.id===s.group_id)?.name} · {format(s.starts_at)}</p>
      <<p>RSVP: {rsvps?.find(r=>r.session_id===s.id)?.response?.replaceAll("_"," ")??"Not answered"}</p>
      <</div>
      <</article>)}<div className="availability-inline">
      <<strong>Your availability</strong>
      <<span>{count??0} hrs/week</span>
      <<Link href="/availability">Edit availability</Link>
      <</div>
      <</section>
      <<aside className="panel">
      <<h2>My groups</h2>{!groups?.length&&<p>You have not joined a study group yet.</p>}<div className="group-list">{(groups??[]).map(g=>
      <<Link key={g.id} className="group-row" href={"/groups/"+g.id}>
      <<strong>{g.name}</strong>
      <<span>{g.focus.replaceAll("_"," ")}</span>
      <</Link>)}</div>
      <<Link className="button button-secondary button-small find-more" href="/find-groups">+ Find more groups</Link>
      <</aside>
      <</div>
      <</main>
    </>
  );
}
