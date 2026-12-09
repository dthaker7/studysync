import { mutation } from "@/lib/api-mutation";
import { decideStudyRequest, WorkflowError } from "@/lib/study-workflows";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string;requestId:string}>}){
 const {id,requestId}=await params;
 return mutation(request,async(ctx,body)=>{
  if(typeof body.approve!=="boolean") throw new WorkflowError(400,"approve must be boolean.");
  await decideStudyRequest(ctx,id,requestId,body.approve);
  return {status:body.approve?"approved":"rejected"};
 });
}
