import {NextRequest} from "next/server";
import {adminDb} from "@/lib/firebaseAdmin";
import {blocked,identity,reply} from "@/lib/travelAuth";
import {indiaDate} from "@/lib/travel";
export async function GET(req:NextRequest){
  if(blocked(req))return reply(null,429);
  const uid=await identity(req);
  if(!uid)return reply(null,401);
  try{
    const snap=await adminDb.collection("orders").where("userId","==",uid).orderBy("createdAt","desc").limit(30).get();
    const alerts=snap.docs.flatMap(doc=>{
      const d=doc.data();
      if(d.orderType!=="trek" || d.status!=="confirmed")return [];
      const date=String(d.trekDate||"").slice(0,10);
      if(!/^\d{4}-\d\d-\d\d$/.test(date) || date<indiaDate())return [];
      return [d.trekName+" · Booking confirmed · "+date+(date<=indiaDate(Date.now()+86400000)?" · Departure coming up":"")];
    });
    return reply(alerts);
  }catch{return reply(null,503)}
}
