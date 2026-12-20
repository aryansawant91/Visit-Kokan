import {NextRequest,NextResponse} from "next/server";
import {adminDb} from "@/lib/firebaseAdmin";
import {isAuthorizedAdmin} from "@/lib/apiAuth";
import {summarize} from "@/lib/searchInsights";
export async function GET(req:NextRequest){
  if(!isAuthorizedAdmin(req))return NextResponse.json(null,{status:403});
  const days=req.nextUrl.searchParams.get("days");
  const cutoff=new Date(Date.now()+19800000-(days==="7"?6:29)*86400000).toISOString().slice(0,10);
  try{
    const query=adminDb.collection("search_daily").orderBy("date","desc");
    const snap=await (days==="all"?query:query.where("date",">=",cutoff)).limit(1501).get();
    return NextResponse.json(summarize(snap.docs.slice(0,1500).map(d=>d.data()),snap.size>1500),
      {headers:{"Cache-Control":"private, no-store"}});
  }catch{return NextResponse.json(null,{status:503})}
}
