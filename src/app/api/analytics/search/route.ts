import {NextRequest,NextResponse} from "next/server";
import {FieldValue} from "firebase-admin/firestore";
import {createHash} from "node:crypto";
import {adminDb} from "@/lib/firebaseAdmin";
import {checkMemoryRateLimit,getClientIp} from "@/lib/rateLimit";
import {searchTerm} from "@/lib/searchInsights";
export async function POST(req:NextRequest){
  if(!req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length"))>600 || req.headers.get("sec-fetch-site")==="cross-site")
    return new NextResponse(null,{status:400});
  if(!checkMemoryRateLimit("search-"+getClientIp(req),15,60000).allowed)return new NextResponse(null,{status:429});
  const body=await req.json().catch(()=>null);
  const term=searchTerm(body?.term);
  if(!term || typeof body.empty!=="boolean")return new NextResponse(null,{status:400});
  const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
  const id=date+"-"+createHash("sha256").update(term).digest("hex");
  try{
    await adminDb.collection("search_daily").doc(id).set({term,date,count:FieldValue.increment(1),empty:FieldValue.increment(body.empty?1:0)},{merge:true});
    return new NextResponse(null,{status:204});
  }catch{return new NextResponse(null,{status:503})}
}
