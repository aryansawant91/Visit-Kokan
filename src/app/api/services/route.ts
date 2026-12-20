import {NextRequest} from "next/server";
import {adminDb} from "@/lib/firebaseAdmin";
import {blocked,identity,reply} from "@/lib/travelAuth";
import {partnerAction,serviceInput,visibleOffer, type Offer} from "@/lib/services";
import {indiaDate} from "@/lib/travel";
import {createHash} from "node:crypto";

async function handle(req:NextRequest){
  if(blocked(req))return reply(null,429);
  const offers=adminDb.collection("local_services");
  const ledger=adminDb.collection("partner_receipts");
  const scope=req.nextUrl.searchParams.get("scope");
  try{
    if(req.method==="GET" && !scope){
      const docs=await offers.where("status","==","approved").get();
      const items=docs.docs.flatMap(doc=>{
        const data=doc.data();
        const parsed=serviceInput.safeParse(data);
        if(!parsed.success || !visibleOffer(data as Offer,indiaDate()))return [];
        return [{...parsed.data,id:doc.id,featured:data.featured===true,status:"approved"}];
      });
      return reply({items:items.sort((a,b)=>Number(b.featured)-Number(a.featured))});
    }
    const uid=await identity(req);
    if(!uid)return reply(null,401);
    const account=(await adminDb.collection("users").doc(uid).get()).data();
    const admin=account?.role==="admin";
    const vendor=account?.role==="vendor" && account.vendorStatus==="approved";
    if(!admin && !vendor)return reply(null,403);
    if(req.method==="GET"){
      if(scope==="admin"&&!admin)return reply(null,403);
      const docs=await (admin?offers:offers.where("owner","==",uid)).get();
      return reply({items:docs.docs.map(d=>({...d.data(),id:d.id})),payments:admin?(await ledger.get()).docs.map(d=>d.data()):[]});
    }
    const result=partnerAction.safeParse(await req.json().catch(()=>null));
    if(!result.success)return reply(null,400);
    const data=result.data;
    if(data.action==="submit"){
      if(data.offer.until && data.offer.until<indiaDate())return reply(null,400);
      await offers.add({...data.offer,owner:uid,status:"pending",featured:false,created:Date.now()});
      return reply(true);
    }
    const ref=offers.doc(data.id);
    if(data.action==="receipt"){
      if(!admin || data.payment.date>indiaDate())return reply(null,403);
      const item=(await ref.get()).data();
      if(!item)return reply(null,404);
      const key=createHash("sha256").update(data.payment.reference.toLowerCase()).digest("hex");
      await ledger.doc(key).create({...data.payment,partner:item.title,offer:data.id,recordedBy:uid});
      return reply(true);
    }
    return await adminDb.runTransaction(async tx=>{
      const item=(await tx.get(ref)).data();
      if(!item || item.status==="withdrawn")return reply(null,409);
      if(data.action==="withdraw" && item.owner===uid)tx.update(ref,{status:"withdrawn",featured:false});
      else if(admin && data.action==="review")tx.update(ref,{status:data.status,featured:data.status==="approved" && data.featured});
      else return reply(null,403);
      return reply(true);
    });
  }catch{return reply(null,503)}
}
export {handle as GET,handle as POST};
