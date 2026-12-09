import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { AppHeader } from "@/components/app-header";
import { createClient } from "@/lib/supabase/server";
import { listCourseGroups } from "@/lib/study-groups";
import { GroupSearch } from "@/components/group-search";
import { createGroup } from "@/app/groups/actions";

export const metadata: Metadata = { title: "Find groups" };
export default async function FindGroupsPage({ searchParams }: { searchParams: Promise<{ saved?: string; course?: string; error?: string }> }) {
  const db = await createClient();
  const { data: claims } = await db.auth.getClaims();
  const user = claims?.claims?.sub;
  if (!user) redirect("/login");
  const name = String(claims.claims.user_metadata?.full_name ?? claims.claims.email?.split("@")[0] ?? "Student");
  const params = await searchParams;
  const { data: profile } = await db.from("profiles").select("id").eq("id",user).maybeSingle();
  if (!profile) redirect("/onboarding");
  const { data: enrollments, error: enrollmentError } = await db.from("course_enrollments").select("course_id").eq("profile_id",user);
  if (enrollmentError) throw new Error(enrollmentError.message);
  const courseIds = (enrollments ?? []).map(row => row.course_id);
  const { data: courses, error: courseError } = await db.from("courses").select("id,code,title").in("id",courseIds.length ? courseIds : ["00000000-0000-0000-0000-000000000000"]).order("code");
  if (courseError) throw new Error(courseError.message);
  const selected = courses?.some(c=>c.id===params.course) ? params.course : courses?.[0]?.id;
  const { data: groups, error: groupError } = selected ? await listCourseGroups(db,[selected]) : { data: [], error: null };
  if (groupError) throw new Error(groupError.message);
  const ranked = await Promise.all((groups ?? []).map(async group => {
    const [{ data: shared, error: matchError }, { count }, { data: request }] = await Promise.all([
      db.rpc("study_shared_times", { p_group: group.id }),
      db.from("group_members").select("profile_id",{count:"exact",head:true}).eq("group_id",group.id),
      db.from("join_requests").select("status").eq("group_id",group.id).eq("requester_id",user).maybeSingle()
    ]);
    return { ...group, hours: matchError ? null : (shared?.length ?? 0)/2, count: count ?? 0, request: request?.status };
  }));
  ranked.sort((a,b)=>(b.hours??-1)-(a.hours??-1));
  return (
    <>
      <AppHeader active="find" name={name}/>
      <<main className="dashboard">
      <<h1>Suggested groups</h1>
      <<p className="dashboard-lede">Ranked by real shared availability for your enrolled courses.</p>
  {params.error && <p role="alert" className="form-message">{params.error}</p>}
  {params.saved === "1" && <p className="success-banner" role="status">Availability saved.</p>}
  <div className="course-tabs">{(courses??[]).map(c=>
      <<Link key={c.id} aria-current={c.id===selected?"page":undefined} className={c.id===selected?"button button-small":"button button-secondary button-small"} href={"/find-groups?course="+c.id}>{c.code}</Link>)}</div>
  {!courses?.length && <p>No enrolled courses. <Link href="/onboarding">Update profile</Link>.</p>}
  {selected&&<GroupSearch key={selected} course={selected}/>}
  <section className="match-grid">{ranked.map((g,i)=>
      <<article className="match-card" key={g.id}>{i===0 && (g.hours??0)>0 && <span className="best-label">Best match</span>}<h2>{g.name}</h2>
      <<p>{g.count} of {g.max_size} members · {g.focus.replaceAll("_"," ")}</p>
      <<p>{g.description}</p>
      <<div className="overlap">
      <<span>Shared availability this week</span>
      <<b>{g.hours===null?"Unavailable":g.hours+" hrs"}</b>
      <</div>
      {g.request==="pending"&&<p>Request pending</p>}<Link className="button button-small" href={"/groups/"+g.id}>View group</Link>
      <</article>)}</section>
  {selected&&!ranked.length&&<p>No groups in this course yet. Create the first one below.</p>}
  {!!courses?.length && <section className="panel">
      <<h2>Create a study group</h2>
      <<form action={createGroup}>
      <<div className="field">
      <<label htmlFor="course">Course</label>
      <<select id="course" name="course" defaultValue={selected}>{courses.map(c=><option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}</select>
      <</div>
      <<div className="field">
      <<label htmlFor="name">Group name</label>
      <<input id="name" name="name" minLength={2} maxLength={80} required/>
      <</div>
      <<div className="field">
      <<label htmlFor="focus">Focus</label>
      <<select id="focus" name="focus"><option value="exam_review">Exam review</option><option value="homework_help">Homework help</option><option value="project_discussion">Project discussion</option>
      <</select>
      <</div>
      <<div className="field">
      <<label htmlFor="size">Maximum members</label>
      <<input id="size" name="size" type="number" min={2} max={12} defaultValue={5} required/>
      <</div>
      <<div className="field">
      <<label htmlFor="description">Description</label>
      <<textarea id="description" name="description" maxLength={2000}/>
      <</div>
      <<SubmitButton pendingLabel="Creating group…">Create group</SubmitButton>
      <</form>
      <</section>}
  </main>
    </>
  );
}
