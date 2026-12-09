import { mutation } from "@/lib/api-mutation";
import { changeJoinRequest, WorkflowError } from "@/lib/study-workflows";
type Params={params:Promise<{id:string}>};
export async function POST(request:Request,{params}:Params){
 const {id}=await params;
 return mutation(request,async(ctx,body)=>{
  if(body.cancel!==undefined && typeof body.cancel!=="boolean") throw new WorkflowError(400,"cancel must be boolean.");
  await changeJoinRequest(ctx,id,body.cancel===true);
  return {status:body.cancel===true?"cancelled":"pending"};
 });
}
