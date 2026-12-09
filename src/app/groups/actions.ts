"use server";
import { redirect } from "next/navigation";
import { WorkflowError, workflowContext, createStudyGroup, changeJoinRequest, decideStudyRequest, scheduleStudySession, updateStudyRsvp, requireId } from "@/lib/study-workflows";

async function run<T>(path: string, operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (error) {
    if(error instanceof WorkflowError && error.status===401) redirect("/login");
    redirect(path+"?error="+encodeURIComponent(error instanceof WorkflowError?error.message:"Unable to complete the action."));
  }
}
function field(form:FormData,key:string){return String(form.get(key)??"");}
function groupPath(form:FormData){const group=field(form,"group");try{return "/groups/"+requireId(group);}catch{redirect("/find-groups");}}
export async function createGroup(form:FormData){
  const data=await run("/find-groups",async()=>createStudyGroup(await workflowContext(),Object.fromEntries(form)));
  redirect("/groups/"+data.id+"?success=created");
}
export async function setJoinRequest(form:FormData){
  const path=groupPath(form),cancel=field(form,"cancel")==="true";
  await run(path,async()=>changeJoinRequest(await workflowContext(),field(form,"group"),cancel));
  redirect(path+"?success="+(cancel?"cancelled":"requested"));
}
export async function decideJoinRequest(form:FormData){
  const path=groupPath(form),approve=field(form,"approve")==="true";
  await run(path,async()=>decideStudyRequest(await workflowContext(),field(form,"group"),field(form,"request"),approve));
  redirect(path+"?success="+(approve?"approved":"declined"));
}
export async function proposeSession(form:FormData){
  const path=groupPath(form);
  await run(path,async()=>scheduleStudySession(await workflowContext(),field(form,"group"),Object.fromEntries(form)));
  redirect(path+"?success=scheduled");
}
export async function saveRsvp(form:FormData){
  const path=groupPath(form);
  await run(path,async()=>updateStudyRsvp(await workflowContext(),field(form,"group"),field(form,"session"),field(form,"response")));
  redirect(path+"?success=rsvp");
}
