import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { SubmitButton } from "@/components/submit-button";
import { SessionForm } from "@/components/session-form";
import { createClient } from "@/lib/supabase/server";
import { setJoinRequest, decideJoinRequest, saveRsvp } from "../actions";
export const metadata: Metadata = { title: "Study group" };

export default async function GroupPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; error?: string; success?: string }> }) {
  const [{slug},query]=await Promise.all([params,searchParams]);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug)) notFound();
  const db=await createClient();
  const {data:claims}=await db.auth.getClaims();
  const user=claims?.claims?.sub;
  if (!user) redirect("/login");
  const name=String(claims.claims.user_metadata?.full_name??claims.claims.email?.split("@")[0]??"Student");
  const {data:group,error:groupError}=await db.from("study_groups").select("id,name,description,focus,course_id,organizer_id,max_size").eq("id",slug).maybeSingle();
  if(groupError) throw new Error(groupError.message);
  if(!group) notFound();
  const [{data:members,error:memberError},{data:profile},{data:course},{data:request},{data:shared,error:sharedError}]=await Promise.all([
    db.from("group_members").select("profile_id,role").eq("group_id",slug),
    db.from("profiles").select("timezone").eq("id",user).maybeSingle(),
    db.from("courses").select("code").eq("id",group.course_id).maybeSingle(),
    db.from("join_requests").select("status").eq("group_id",slug).eq("requester_id",user).maybeSingle(),
    db.rpc("study_shared_times",{p_group:slug})
  ]);
  if(memberError) throw new Error(memberError.message);
  const member=(members??[]).some(m=>m.profile_id===user);
  const organizer=group.organizer_id===user;
  const {data:profiles}=await db.from("profiles").select("id,full_name,timezone").in("id",(members??[]).map(m=>m.profile_id));
  const names=new Map((profiles??[]).map(p=>[p.id,p]));
  const {data:sessions,error:sessionError}=member?await db.from("sessions").select("id,title,starts_at,ends_at,meeting_url,agenda").eq("group_id",slug).gte("ends_at",new Date().toISOString()).order("starts_at"):{data:[],error:null};
  if(sessionError) throw new Error(sessionError.message);
  const {data:rsvps}=member&&sessions?.length?await db.from("session_rsvps").select("session_id,response").eq("profile_id",user).in("session_id",sessions.map(s=>s.id)):{data:[]};
  const {data:requests,error:requestError}=organizer?await db.from("join_requests").select("id,requester_id").eq("group_id",slug).eq("status","pending"):{data:[],error:null};
  if(requestError) throw new Error(requestError.message);
  const {data:requesters}=requests?.length?await db.from("profiles").select("id,full_name").in("id",requests.map(r=>r.requester_id)):{data:[]};
  const requesterNames=new Map((requesters??[]).map(p=>[p.id,p.full_name]));
  const tz=profile?.timezone??"America/Chicago";
  const format=(date:string)=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:tz,weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(date));}catch{return new Date(date).toISOString();}};
  const upcoming=(shared??[]).map((s:{starts_at:string})=>s.starts_at).filter((s:string)=>Date.parse(s)>new Date().getTime());
  const tab=member&&["calendar","members"].includes(query.tab??"")?query.tab:"overview";
  const path="/groups/"+slug;
  return (
    <>
      <AppHeader name={name}/>
      <<main className="dashboard group-workspace">
  <Link className="back-link" href={member?"/dashboard":"/find-groups"}>← Back</Link>
  <div className="workspace-title">
      <<div>
      <<h1>{group.name}</h1>
      <<p>{course?.code} · {group.focus.replaceAll("_"," ")} · {(members??[]).length} of {group.max_size} members</p>
      <<p>{group.description}</p>
      <</div>
      <</div>
  {query.error&&<p role="alert" className="form-message">{query.error}</p>}
  {query.success&&<p role="status" className="success-banner">{({created:"Study group created.",requested:"Join request sent.",cancelled:"Join request cancelled.",approved:"Join request approved.",declined:"Join request declined.",scheduled:"Session scheduled successfully.",rsvp:"Your RSVP was saved."} as Record<string,string>)[query.success]??""}</p>}
  {member&&<div className="workspace-tabs">{["overview","calendar","members"].map(t=>
      <<Link className={t===tab?"button button-small":"button button-secondary button-small"} key={t} aria-current={t===tab?"page":undefined} href={path+"?tab="+t}>{t[0].toUpperCase()+t.slice(1)}</Link>)}</div>}
  {!member&&<section className="panel">
      <<h2>Join this group</h2>
      <<p>{request?.status==="pending"?"Your request is pending organizer approval.":request?.status==="rejected"?"Your previous request was declined.":"Request membership to schedule sessions and RSVP."}</p>
      <<form action={setJoinRequest}>
      <<input type="hidden" name="group" value={slug}/>
      <<input type="hidden" name="cancel" value={String(request?.status==="pending")}/>
      <<SubmitButton pendingLabel="Updating request…" disabled={request?.status!=="pending"&&(members??[]).length>=group.max_size}>{request?.status==="pending"?"Cancel request":"Request to join"}</SubmitButton>
      <</form>
      <</section>}
  {(!member||tab==="members"||tab==="overview")&&<section className="panel">
      <<h2>Members</h2>
      <<div className="member-list">{(members??[]).map(m=>
      <<div className="member-row" key={m.profile_id}>
      <<span className="avatar">{(names.get(m.profile_id)?.full_name??"Student").slice(0,2).toUpperCase()}</span>
      <<span>
      <<strong>{names.get(m.profile_id)?.full_name??"Student"}{m.profile_id===user?" (you)":""}</strong>
      <<small>{m.role}</small>
      <</span>
      <</div>)}</div>
      <</section>}
  {organizer&&tab==="overview"&&<section className="panel">
      <<h2>Join requests</h2>{!requests?.length&&<p>No pending requests.</p>}{(requests??[]).map(r=>
      <<form className="match-actions" action={decideJoinRequest} key={r.id}>
      <<input type="hidden" name="group" value={slug}/>
      <<input type="hidden" name="request" value={r.id}/>
      <<strong>{requesterNames.get(r.requester_id)??"Student"}</strong>
      <<SubmitButton className="button button-small" name="approve" value="true" pendingLabel="Approving…">Approve</SubmitButton>
      <<SubmitButton className="button button-secondary button-small" name="approve" value="false" pendingLabel="Declining…">Decline</SubmitButton>
      <</form>)}</section>}
  {(!member||tab==="calendar"||tab==="overview")&&<section className="panel">
      <<h2>Shared availability this week</h2>{sharedError?<p>Availability could not be loaded.</p>:<>
      <<p>{(shared??[]).length/2} shared hours · {tz}</p>{!upcoming.length?<p>No remaining shared slots this week. Update your availability to find a shared time.</p>:<ul>{upcoming.slice(0,30).map((s:string)=>
      <<li key={s}>{format(s)}</li>)}</ul>}</>}</section>}
  {member&&tab==="overview"&&<section className="panel">
      <<h2>Upcoming sessions</h2>{!sessions?.length&&<p>No upcoming sessions.</p>}{(sessions??[]).map(s=>
      <<article className="session-card" key={s.id}>
      <<div>
      <<h3>{s.title}</h3>
      <<p>{format(s.starts_at)} — {format(s.ends_at)}</p>{s.meeting_url&&/^https?:\/\//i.test(s.meeting_url)&&<p><a href={s.meeting_url} target="_blank" rel="noreferrer">Join meeting</a>
      <</p>}<p>{s.agenda}</p>
      <<form action={saveRsvp} className="rsvp-row">
      <<input type="hidden" name="group" value={slug}/>
      <<input type="hidden" name="session" value={s.id}/>{[["going","Going"],["maybe","Maybe"],["cant_go","Can't go"]].map(([value,label])=>
      <<button key={value} name="response" value={value} aria-pressed={rsvps?.find(r=>r.session_id===s.id)?.response===value} className={rsvps?.find(r=>r.session_id===s.id)?.response===value?"active":""} type="submit">{label}</button>)}</form>
      <</div>
      <</article>)}<Link className="button" href={path+"?tab=calendar"}>Find a time</Link>
      <</section>}
  {member&&tab==="calendar"&&<section className="panel">
      <<h2>Propose a session</h2>
      <<SessionForm group={slug} times={upcoming.map((value:string)=>({value,label:format(value)}))}/>
      <</section>}
  </main>
    </>
  );
}
