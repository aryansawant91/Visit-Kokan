"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {trips} from "@/components/travel/Trips";
import Offline,{enableReader} from "@/components/travel/Offline";
import {tripCalendar} from "@/lib/tripCalendar";
import {indiaDate,tripGroup,tripSchema,tripText,type Trip} from "@/lib/travel";
import {estimate,money} from "@/lib/tripBudget";
import TravelSettings from "@/components/travel/TravelSettings";

const action="rounded-full px-4 py-3 bg-[#245b42] text-white font-semibold text-sm disabled:opacity-50";
const field="block border rounded-xl p-2 mt-1 w-full min-w-0 bg-white text-base";
function TripCard({item,update}:{item:Trip;update:(t:Trip,remove?:boolean)=>Promise<void>}){
  const [draft,set]=useState(item);
  const [extra,add]=useState("");
  const [status,say]=useState("");
  const budget=draft.budget && estimate(draft.budget);
  async function save(remove=false){
    const result=tripSchema.safeParse(draft);
    if(!remove && (!result.success || (draft.kind!=="trip" && (!draft.date || draft.date>indiaDate())))){
      say("Check your date and spending amount.");return;
    }
    say("Saving…");
    try{await update(remove?item:draft,remove);say("Saved")}
    catch{say("Couldn’t save changes. Try again.")}
  }
  const edit=(changes:Partial<Trip>)=>{set({...draft,...changes});say("Unsaved changes")};
  return <details className="rounded-2xl border border-[#d6e2d4] bg-white p-4 [overflow-wrap:anywhere]">
    <summary className="cursor-pointer font-semibold py-1">{item.title}
      <span className="block text-xs font-normal mt-1 text-stone-600">{[item.region,item.date || "Choose a date",item.plan && item.plan.days.length+" day plan",item.kind==="trek" && "Trek completed"].filter(Boolean).join(" · ")}</span>
    </summary>
    <div className="mt-3 space-y-4 text-sm">
      {item.plan?<p className="whitespace-pre-line leading-relaxed">{tripText({...item,list:[]})}</p>:
        <a className="underline" href={"/"+(item.kind==="trek"?"treks":"destinations")+"/"+item.slug}>Open guide</a>}
      {budget && <p>Group budget {money(budget.total)} · {money(budget.each)} each</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <label>{item.plan?"Start date":"Visited on"}<input className={field} type="date" value={draft.date} max={item.plan?undefined:indiaDate()} onChange={e=>edit({date:e.target.value})}/></label>
        <label>Personal spending (₹)<input inputMode="decimal" className={field} value={draft.spent} onChange={e=>edit({spent:e.target.value})}/></label>
      </div>
      <details><summary className="cursor-pointer py-2 font-semibold">Packing list · {draft.packed.length}/{draft.list.length}</summary>
        {draft.list.map(name=><label key={name} className="flex gap-2 py-2"><input type="checkbox" checked={draft.packed.includes(name)}
          onChange={e=>edit({packed:e.target.checked?[...draft.packed,name]:draft.packed.filter(n=>n!==name)})}/>{name}</label>)}
        <form className="flex gap-2" onSubmit={e=>{e.preventDefault();if(extra.trim() && !draft.list.includes(extra.trim()))edit({list:[...draft.list,extra.trim()]});add("")}}>
          <input aria-label="Packing item" maxLength={100} className={field} placeholder="Add an item" value={extra} onChange={e=>add(e.target.value)}/>
          <button className="font-semibold" disabled={draft.list.length>=60}>Add</button>
        </form>
      </details>
      <label className="block">Private memories<textarea className={field} maxLength={1500} value={draft.note} onChange={e=>edit({note:e.target.value})}/></label>
      <div className="flex items-center gap-3 flex-wrap">
        <button className={action} disabled={status==="Saving…"} onClick={()=>save()}>Save changes</button>
        <span role="status">{status}</span>
        <button className="underline text-stone-600" disabled={status==="Saving…"} onClick={()=>{if(confirm("Remove this entry from My trips? Offline copies are separate."))void save(true)}}>Remove</button>
      </div>
      {draft.plan && <Offline title={draft.title} body={tripText(draft)}/>}
      {draft.plan && draft.date && <a className="block text-[#235c44] underline" download="visit-kokan.ics"
        href={"data:text/calendar;charset=utf-8,"+encodeURIComponent(tripCalendar(draft))}>Add to calendar · Reminder one day before</a>}
      {item.plan && <button className="underline font-semibold" onClick={()=>window.dispatchEvent(new CustomEvent("vk-adjust",{detail:item.plan}))}>Adjust this plan with Kokan Mitra</button>}
    </div>
  </details>
}

function Journal(){
  const {user}=useAuth();
  const [items,set]=useState<Trip[]>();
  const [error,fail]=useState(false);
  const [reader,message]=useState("");
  useEffect(()=>{
    let active=true;
    trips(user).then(data=>{if(active)set(data)}).catch(()=>{if(active)fail(true)});
    return ()=>{active=false};
  },[user]);
  const visits=items?.filter(i=>i.kind!=="trip")||[];
  const regions=Array.from(new Set(visits.map(v=>v.region).filter(Boolean)));
  const hikes=visits.filter(v=>v.kind==="trek").length;
  const count=(n:number,name:string)=>n+" "+name+(n===1?"":"s");
  const summary=[count(visits.length,"place"),count(hikes,"trek"),count(regions.length,"region")].join(" · ");
  return <main className="mx-auto max-w-2xl px-4 pt-6 pb-32 space-y-5 text-[#1b4431]">
    <h1 className="font-display font-bold text-3xl">My trips</h1>
    <p className="text-sm">{user?"Saved to your account":"Guest trips stay in this browser"} · <a className="underline" href="/saved">Saved places</a> {user && <>· <a href="/orders" className="underline">Bookings</a></>}</p>
    {error?<p role="alert">Couldn’t load trips. <button className="underline" onClick={()=>location.reload()}>Retry</button></p>:!items?<p>Loading trips…</p>:<>
      {!items.length?<div className="rounded-2xl bg-[#edf3eb] p-5 space-y-3">
        <h2 className="font-semibold">Where are you heading?</h2>
        <p className="text-sm">Save an itinerary from Kokan Mitra, or mark a destination or trek as visited to start your passport.</p>
        <a className="inline-block underline" href="/trip-planner">Plan a trip</a>
      </div>:<p className="text-sm">Recorded spending · {money(items.reduce((sum,t)=>sum+Number(t.spent),0))}</p>}
      {["Upcoming & current","Not scheduled","Past trips","Passport"].map(group=>{
        const matches=items.filter(t=>tripGroup(t)===group).sort((a,b)=>group==="Upcoming & current"?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
        if(!matches.length)return null;
        return <section key={group} className="space-y-2">
          <h2 className="text-lg font-bold">{group}</h2>
          {group==="Passport" && <div className="rounded-xl bg-[#e5f0e4] p-4 text-sm space-y-2">
            <strong>{summary}</strong>
            <p>{regions.join(" · ")}</p>
            {hikes>0 && <p>🏅 {hikes>=5?"Five treks completed":"First trek completed"}</p>}
            <a className="underline" href={"https://wa.me/?text="+encodeURIComponent("My Visit Kokan passport · "+summary+" https://visitkokan.in")} target="_blank" rel="noopener noreferrer">Share progress</a>
            {user && <a className="underline ml-4" href="/dashboard/blogs/new">Share a photo story</a>}
          </div>}
          {matches.map(t=><TripCard key={t.id} item={t} update={async(next,remove)=>set(await trips(user,next,remove))}/>)}
        </section>
      })}
      <TravelSettings items={items}/>
    </>}
    <details className="border-t pt-3 text-sm space-y-3">
      <summary className="cursor-pointer py-2 font-semibold">Offline access &amp; installation</summary>
      <p>Use Save offline on any guide or itinerary first. Open your browser menu and choose Install app or Add to Home Screen if available.</p>
      <button className="underline" onClick={()=>enableReader().then(()=>message("Offline reader ready")).catch(()=>message("Offline mode unavailable"))}>Enable offline reader</button>
      <p role="status">{reader}</p><a className="underline" href="/offline.html">Manage offline copies</a>
    </details>
  </main>
}
export default function MyTrips(){
  const {user,loading}=useAuth();
  return loading?<p className="p-6">Loading…</p>:<Journal key={user?.uid||"guest"}/>;
}
