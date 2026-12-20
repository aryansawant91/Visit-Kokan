"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {categories,revenueTypes,type Offer,type Receipt} from "@/lib/services";
import {money} from "@/lib/tripBudget";
import {indiaDate} from "@/lib/travel";
import {travelRequest} from "./Trips";

const field="block w-full min-w-0 rounded-xl border border-[#d6e2d4] p-3 my-1 bg-white text-base text-stone-900";
const button="inline-block bg-[#22563e] text-white rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-50";
type Listings={items:Offer[];payments?:Receipt[]};
export default function Services({scope}:{scope?:"vendor"|"admin"}){
  const {user,loading}=useAuth();
  const [data,set]=useState<Listings>();
  const [busy,lock]=useState(false);
  const [message,say]=useState("");
  const [area,filter]=useState("");
  const [category,choose]=useState("");
  const admin=scope==="admin";
  const path="/api/services"+(scope?"?scope="+scope:"");
  useEffect(()=>{
    if(scope && loading)return;
    let active=true;
    set(undefined);
    if(!scope)filter(new URLSearchParams(location.search).get("region")||"");
    travelRequest(path,scope?user:null).then(r=>{if(active)set(r)}).catch(()=>{if(active)say("Couldn’t load services. Try reloading.")});
    return ()=>{active=false};
  },[loading,user,path,scope]);
  async function send(body:unknown,form?:HTMLFormElement){
    lock(true);say("");
    try{
      await travelRequest(path,user,body);
      form?.reset();
      set(await travelRequest(path,user));
      say("Saved");
    }catch{say("Couldn’t save. Check your permissions, dates and any duplicate payment reference.")}
    finally{lock(false)}
  }
  const items=data?.items.filter(o=>(!category || o.category===category) && (o.title+" "+o.region).toLowerCase().includes(area.trim().toLowerCase()));
  return <main className="mx-auto w-full max-w-3xl p-4 pb-32 space-y-4 text-sm text-[#1c432f] bg-[#fafbf7] rounded-2xl [overflow-wrap:anywhere]">
    <h1 className="text-2xl font-bold">{admin?"Partners & revenue":scope?"My local services":"Local services"}</h1>
    {!scope && <p>Enquire directly with the operator. Confirm availability and prices before booking. Partner links may earn Visit Kokan a commission.</p>}
    {scope && <details className="p-4 bg-white rounded-2xl border">
      <summary className="font-semibold cursor-pointer">List a service or package</summary>
      <form className="space-y-3 mt-3" onSubmit={e=>{
        e.preventDefault();const form=e.currentTarget;
        void send({action:"submit",offer:Object.fromEntries(new FormData(form))},form);
      }}>
        <label className="block">Service name<input required name="title" minLength={3} maxLength={100} className={field}/></label>
        <label className="block">Category<select name="category" className={field}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="block">District<input required name="region" minLength={2} maxLength={60} placeholder="Raigad" className={field}/></label>
        <label className="block">Location, offer and pricing<textarea required minLength={8} maxLength={500} name="detail" className={field}/></label>
        <label className="block">Public WhatsApp number<input required pattern="[6-9][0-9]{9}" inputMode="tel" name="phone" className={field} placeholder="10 digits"/></label>
        <label className="block">Booking or affiliate link (optional)<input type="url" pattern="https://.+" maxLength={400} name="website" className={field}/></label>
        <label className="block">Show until (optional)<input type="date" name="until" min={indiaDate()} className={field}/></label>
        <button disabled={busy} className={button}>Submit for approval</button>
      </form>
    </details>}
    {admin && data?.payments && <details className="p-4 bg-white rounded-2xl border">
      <summary className="font-semibold cursor-pointer">Recorded receipts · {money(data.payments.reduce((s,r)=>s+r.amount,0))}</summary>
      <p className="my-2">Manual records only. Record actual payments against each partner below.</p>
      {data.payments.map(p=><p key={p.reference}>{p.date} · {p.partner} · {p.type} · {money(p.amount)} · {p.reference}</p>)}
    </details>}
    <div className="grid sm:grid-cols-2 gap-2">
      <input className={field} aria-label="Search services" type="search" value={area} onChange={e=>filter(e.target.value)} placeholder="Search name or district"/>
      <select aria-label="Service type" className={field} value={category} onChange={e=>choose(e.target.value)}><option value="">All services</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
    </div>
    <p role="status" className="sticky top-20 bg-white">{message || (!data?"Loading services…":"")}</p>
    {items?.length===0 && <p>No matching services yet. {area && <button className="underline" onClick={()=>filter("")}>All districts</button>}</p>}
    {items?.map(o=><article key={o.id} className="border rounded-2xl bg-white p-4 space-y-3">
      <p className="text-xs">{o.featured && "Sponsored · "}{o.category} · {o.region} {scope && " · "+o.status} {o.until && " · Until "+o.until}</p>
      <h2 className="font-bold text-lg">{o.title}</h2><p>{o.detail}</p>
      <div className="flex flex-wrap gap-3 items-center">
        {scope?<span>{o.phone}</span>:<a className={button} href={"https://wa.me/91"+o.phone+"?text="+encodeURIComponent("I found "+o.title+" on Visit Kokan. Could you confirm prices and availability for my trip?")} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a>}
        {o.website && <a className="underline" href={o.website} target="_blank" rel="sponsored noopener noreferrer">Partner · {new URL(o.website).hostname} ↗</a>}
        {scope==="vendor" && o.status!=="withdrawn" && <button className="underline" disabled={busy} onClick={()=>{if(confirm("Withdraw this listing?"))void send({action:"withdraw",id:o.id})}}>Withdraw</button>}
        {admin && o.status!=="withdrawn" && ["Approve","Sponsor","Decline"].map(label=><button key={label} disabled={busy} className={button}
          onClick={()=>send({action:"review",id:o.id,status:label==="Decline"?"declined":"approved",featured:label==="Sponsor"})}>{label}</button>)}
      </div>
      {admin && <details>
        <summary className="cursor-pointer py-2 font-semibold">Record a payment received</summary>
        <form onSubmit={e=>{
          e.preventDefault();const form=e.currentTarget;
          const fields=Object.fromEntries(new FormData(form));
          if(confirm("Record this receipt for "+o.title+"?"))void send({action:"receipt",id:o.id,payment:{...fields,amount:Number(fields.amount)}},form);
        }}>
          <select name="type" aria-label="Revenue type" className={field}>{revenueTypes.map(t=><option key={t}>{t}</option>)}</select>
          <input aria-label="Receipt date" required type="date" name="date" defaultValue={indiaDate()} max={indiaDate()} className={field}/>
          <input required type="number" min=".01" max="10000000" step=".01" name="amount" placeholder="Received in rupees" aria-label="Amount" className={field}/>
          <input required name="reference" maxLength={80} placeholder="Unique receipt reference" aria-label="Reference" className={field}/>
          <button className={button} disabled={busy}>Record receipt</button>
        </form>
      </details>}
    </article>)}
    {!scope && <div className="flex flex-wrap gap-4 underline"><a href="/listings">Stays</a><a href="/treks">Treks</a><a href="/products">Local products</a><a href="/contact">Custom trip enquiry</a></div>}
  </main>
}
