import {NextRequest, NextResponse} from "next/server";
import {adminAuth,adminDb} from "@/lib/firebaseAdmin";
import {validItem,updateSaved} from "@/lib/saved";
import {checkMemoryRateLimit,getClientIp} from "@/lib/rateLimit";

async function wishlist(req:NextRequest){
  const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
  if(!checkMemoryRateLimit("saved-"+getClientIp(req),60,60000).allowed) return reply(null,429);
  const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const user=token && await adminAuth.verifyIdToken(token,true).catch(()=>null);
  if(!user) return reply(null,401);
  const ref=adminDb.collection("saved_places").doc(user.uid);
  try {
    if(req.method==="GET") return reply((await ref.get()).data()?.items || []);
    if(!req.headers.get("content-type")?.startsWith("application/json") || Number(req.headers.get("content-length"))>8192) return reply(null,400);
    const body=await req.json().catch(()=>null);
    if(!validItem(body?.item) || typeof body.save!=="boolean") return reply(null,400);
    const {kind,slug,name,region,image}=body.item;
    const items=await adminDb.runTransaction(async tx=>{
      const before=(await tx.get(ref)).data()?.items || [];
      const after=updateSaved(before,{kind,slug,name,region,image},body.save);
      if(after.length>150) return null;
      tx.set(ref,{items:after,updatedAt:new Date()});
      return after;
    });
    return items?reply(items):reply(null,409);
  } catch {return reply(null,503)}
}
export {wishlist as GET,wishlist as POST};
