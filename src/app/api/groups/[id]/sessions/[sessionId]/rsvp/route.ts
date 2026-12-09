import { mutation } from "@/lib/api-mutation";
import { updateStudyRsvp } from "@/lib/study-workflows";
export async function PUT(request:Request,{params}:{params:Promise<{id:string;sessionId:string}>}){
 const {id,sessionId}=await params;
 return mutation(request,async(ctx,body)=>{
  await updateStudyRsvp(ctx,id,sessionId,body.response);
  return {response:body.response};
 });
}
