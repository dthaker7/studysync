import { mutation } from "@/lib/api-mutation";
import { scheduleStudySession } from "@/lib/study-workflows";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return mutation(request,(ctx,body)=>scheduleStudySession(ctx,id,body),201);
}
