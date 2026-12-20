import {NextRequest,NextResponse} from "next/server";
import {adminAuth} from "@/lib/firebaseAdmin";
import {checkMemoryRateLimit,getClientIp} from "@/lib/rateLimit";
export const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function identity(req:NextRequest){
  const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if(!token)return null;
  return (await adminAuth.verifyIdToken(token,true).catch(()=>null))?.uid;
}
export function blocked(req:NextRequest){
  return !checkMemoryRateLimit("travel:"+req.nextUrl.pathname+":"+getClientIp(req),60,60000).allowed;
}
