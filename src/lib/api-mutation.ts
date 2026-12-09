import { NextResponse } from "next/server";
import { WorkflowError, workflowContext } from "@/lib/study-workflows";

type Context=Awaited<ReturnType<typeof workflowContext>>;
export async function mutation(request:Request, handler:(ctx:Context,body:Record<string,unknown>)=>Promise<unknown>,status=200){
  try{
    const origin=request.headers.get("origin");
    const host=request.headers.get("host");
    if(origin && new URL(origin).host!==host) throw new WorkflowError(403,"Cross-origin mutation denied.");
    const ctx=await workflowContext();
    if(!request.headers.get("content-type")?.toLowerCase().includes("application/json")) throw new WorkflowError(415,"Expected application/json.");
    let body:unknown;
    try{body=await request.json();}catch{throw new WorkflowError(400,"Invalid JSON.");}
    if(!body||typeof body!=="object"||Array.isArray(body)) throw new WorkflowError(400,"Expected a JSON object.");
    const result=await handler(ctx,body as Record<string,unknown>);
    return NextResponse.json(result??{ok:true},{status,headers:{"Cache-Control":"private, no-store"}});
  }catch(error){
    return NextResponse.json({error:error instanceof WorkflowError?error.message:"Unable to complete the action."},{status:error instanceof WorkflowError?error.status:500,headers:{"Cache-Control":"private, no-store"}});
  }
}
