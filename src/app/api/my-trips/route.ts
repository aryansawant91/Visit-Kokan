import {NextRequest} from "next/server";
import {adminDb} from "@/lib/firebaseAdmin";
import {blocked,identity,reply} from "@/lib/travelAuth";
import {tripID,tripSchema} from "@/lib/travel";

async function handle(req:NextRequest){
  if(blocked(req))return reply(null,429);
  const uid=await identity(req);
  if(!uid)return reply(null,401);
  const trips=adminDb.collection("travel_accounts").doc(uid).collection("trips");
  try{
    if(req.method==="GET"){
      const snap=await trips.orderBy("updated","desc").get();
      return reply(snap.docs.map(d=>d.data()));
    }
    const data=await req.json().catch(()=>null);
    if(!tripID.safeParse(data?.id).success)return reply(null,400);
    const ref=trips.doc(data.id);
    if(req.method==="DELETE"){await ref.delete();return reply(true)}
    const parsed=tripSchema.safeParse(data);
    if(!parsed.success || JSON.stringify(parsed.data).length>75000)return reply(null,400);
    await ref.set({...parsed.data,updated:Date.now()});
    return reply(true);
  }catch{return reply(null,503)}
}
export {handle as GET,handle as POST,handle as DELETE};
