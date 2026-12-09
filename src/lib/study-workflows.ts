import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export class WorkflowError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function requireId(value: unknown): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) throw new WorkflowError(400, "Invalid identifier.");
  return value;
}
export function clean(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }
export async function workflowContext() {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const user = data?.claims?.sub;
  if (!user) throw new WorkflowError(401, "Authentication required.");
  return { db, user };
}
type Context = Awaited<ReturnType<typeof workflowContext>>;
export async function createStudyGroup({db,user}: Context, input: Record<string, unknown>) {
  const course = requireId(input.course);
  const name = clean(input.name);
  const focus = clean(input.focus);
  const size = Number(input.size);
  if (name.length < 2 || name.length > 80 || !["homework_help","exam_review","project_discussion"].includes(focus) || !Number.isInteger(size) || size < 2 || size > 12) throw new WorkflowError(400, "Please enter valid group details.");
  const { data: enrollment, error: enrollmentError } = await db.from("course_enrollments").select("course_id").eq("profile_id", user).eq("course_id", course).maybeSingle();
  if (enrollmentError) throw new WorkflowError(500, "Could not check course enrollment.");
  if (!enrollment) throw new WorkflowError(403, "Enroll in this course before creating a group.");
  const {data,error} = await db.from("study_groups").insert({course_id:course,organizer_id:user,name,focus,description:clean(input.description).slice(0,2000),max_size:size}).select("id").single();
  if (error || !data) throw new WorkflowError(400, "Could not create your group.");
  return data;
}
export async function changeJoinRequest({db}: Context, group: string, cancel: boolean) {
  requireId(group);
  const {error} = await db.rpc("set_study_request",{p_group:group,p_cancel:cancel});
  if (error) throw new WorkflowError(409,"Could not change request. Check group capacity and course enrollment.");
}
export async function decideStudyRequest({db,user}: Context, group: string, request: string, approve: boolean) {
  requireId(group);requireId(request);
  const {data:g,error:groupError} = await db.from("study_groups").select("id").eq("id",group).eq("organizer_id",user).maybeSingle();
  if(groupError) throw new WorkflowError(500,"Could not check group permissions.");
  if(!g) throw new WorkflowError(403,"Only the organizer may decide requests.");
  const {data:r,error:requestError} = await db.from("join_requests").select("id").eq("id",request).eq("group_id",group).maybeSingle();
  if(requestError) throw new WorkflowError(500,"Could not load request.");
  if(!r) throw new WorkflowError(404,"Request not found.");
  const {error}=await db.rpc("decide_study_request",{p_request:request,p_approve:approve});
  if(error) throw new WorkflowError(409,"Could not decide request. It may no longer be pending or the group may be full.");
}
export async function scheduleStudySession({db,user}: Context, group: string, input: Record<string,unknown>) {
  requireId(group);
  const title=clean(input.title), start=Date.parse(clean(input.start)), duration=Number(input.duration), url=clean(input.url);
  if(title.length<2||title.length>120||!Number.isFinite(start)||start<=Date.now()||![30,60,90,120].includes(duration)) throw new WorkflowError(400,"Enter a valid future session time and title.");
  if(url){let valid=false;try{const parsed=new URL(url);valid=["http:","https:"].includes(parsed.protocol);}catch{} if(!valid) throw new WorkflowError(400,"Enter a valid meeting URL.");}
  const {data:member,error:memberError}=await db.from("group_members").select("group_id").eq("group_id",group).eq("profile_id",user).maybeSingle();
  if(memberError) throw new WorkflowError(500,"Could not check membership.");
  if(!member) throw new WorkflowError(403,"Only members may schedule.");
  const {data:shared,error:sharedError}=await db.rpc("study_shared_times",{p_group:group});
  const times=new Set((shared??[]).map((slot:{starts_at:string})=>Date.parse(slot.starts_at)));
  if(sharedError) throw new WorkflowError(500,"Could not check availability.");
  if(!Array.from({length:duration/30},(_,i)=>start+i*1800000).every(t=>times.has(t))) throw new WorkflowError(409,"Choose a time and duration when everyone is free.");
  const {data,error}=await db.from("sessions").insert({group_id:group,created_by:user,title,starts_at:new Date(start).toISOString(),ends_at:new Date(start+duration*60000).toISOString(),meeting_url:url||null,agenda:clean(input.agenda).slice(0,2000)}).select("id").single();
  if(error||!data) throw new WorkflowError(400,"Could not schedule session.");
  return data;
}
export async function updateStudyRsvp({db,user}:Context,group:string,session:string,response:unknown){
  requireId(group);requireId(session);
  if(typeof response!=="string"||!["going","maybe","cant_go"].includes(response)) throw new WorkflowError(400,"Invalid RSVP.");
  const {data:existing,error:check}=await db.from("sessions").select("id").eq("id",session).eq("group_id",group).maybeSingle();
  if(check) throw new WorkflowError(500,"Could not check session.");
  if(!existing) throw new WorkflowError(404,"Session not found.");
  const {error}=await db.from("session_rsvps").upsert({session_id:session,profile_id:user,response,updated_at:new Date().toISOString()});
  if(error) throw new WorkflowError(403,"Could not save RSVP.");
}
