"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {useSaved} from "@/components/SavedPlaces";
import {indiaDate,type Trip} from "@/lib/travel";
import {alertTypes,defaults,interests,languages,readPrefs,type Prefs} from "@/lib/travelPrefs";
import {forecastDays,weatherNotice} from "@/lib/travelForecast";
import {travelRequest} from "./Trips";
import {enableReader} from "./Offline";

const field="block p-2 mt-1 border rounded-xl w-full bg-white text-base";
const centres={Raigad:[18.2357,73.4443],Ratnagiri:[16.9902,73.312],Sindhudurg:[16.0592,73.4687]};
export default function TravelSettings({items}:{items:Trip[]}){
  const {user}=useAuth();
  const saved=useSaved();
  const [prefs,set]=useState<Prefs & {notify?:boolean}>(defaults);
  const [permission,note]=useState("");
  const [alerts,show]=useState<string[]>([]);
  const [error,fail]=useState(false);
  const [refresh,check]=useState(0);
  useEffect(()=>set(readPrefs(user?.uid)),[user]);
  function update(change:Partial<Prefs> & {notify?:boolean}){
    const next={...prefs,...change};
    try{localStorage.setItem("vk-settings:"+(user?.uid||"guest"),JSON.stringify(next));set(next);fail(false)}
    catch{fail(true)}
  }
  async function toggleNotifications(){
    if(prefs.notify){update({notify:false});note("");return}
    try{
      if(!("Notification" in window) || await Notification.requestPermission()!=="granted")throw Error();
      await enableReader();
      update({notify:true});
      note("Notifications enabled for My trips on this device.");
    }catch{note("Browser notifications unavailable. Updates still appear here.")}
  }
  useEffect(()=>{
    if(!prefs.notify || !prefs.alerts.length)return;
    const timer=setInterval(()=>check(n=>n+1),30*60*1000);
    return ()=>clearInterval(timer);
  },[prefs]);
  useEffect(()=>{
    let active=true;
    const on=(key:string)=>prefs.alerts.includes(key);
    const list:string[]=[];
    const region=prefs.region as keyof typeof centres;
    const tasks:Promise<void>[]=[];
    if(on(alertTypes[0]))for(const t of items){
      if(t.plan && t.date>=indiaDate() && t.date<=indiaDate(Date.now()+7*86400000))list.push(t.title+" starts "+t.date);
    }
    if(on(alertTypes[1]) && user)tasks.push(travelRequest("/api/travel-alerts",user).then(rows=>{list.push(...rows)}));
    if(on(alertTypes[2]))for(const t of saved.items.filter(i=>i.kind==="treks").slice(0,5)){
      tasks.push(travelRequest("/api/treks?slug="+encodeURIComponent(t.slug),null).then(trek=>{
        if(trek.approved && trek.isBookable && trek.bookingStatus==="open" && (!trek.scheduledDate || trek.scheduledDate.slice(0,10)>=indiaDate()))
          list.push(t.name+" · Listed as open. Check availability before booking.");
      }));
    }
    if(on(alertTypes[3]) && centres[region]){
      const [lat,lng]=centres[region];
      tasks.push(fetch("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lng+"&current=weather_code&daily=weather_code&forecast_days=3&timezone=Asia%2FKolkata",{signal:AbortSignal.timeout(9000)})
        .then(r=>r.json()).then(data=>{
          const notice=weatherNotice(data.current.weather_code,forecastDays(data.daily));
          if(notice)list.push(region+" · "+notice);
        }));
    }
    if(on(alertTypes[4]))tasks.push(travelRequest("/api/blogs?events="+region.toLowerCase(),null).then(rows=>{
      for(const r of rows)list.push(r.date+" · "+r.title);
    }));
    if(on(alertTypes[5]))tasks.push(import("@/data/ferryRoutes").then(({KONKAN_FERRY_ROUTES})=>{
      const routes=KONKAN_FERRY_ROUTES.filter(r=>r.district===region);
      if(!routes.length)list.push("No ferry notices listed for "+region);
      for(const r of routes)list.push(r.name+" · Operator guide (check before travel) · "+r.operationalNotice);
    }));
    show([]);
    Promise.allSettled(tasks).then(results=>{
      if(!active)return;
      if(list.length && prefs.notify && "Notification" in window && Notification.permission==="granted"){
        const signature=JSON.stringify([...list].sort());
        const key="vk-alerts:"+(user?.uid||"guest");
        // Keep only the digest of the last set of notices on this device.
        void (async()=>{
          const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(signature));
          const hash=Array.from(new Uint8Array(bytes)).join("-");
          if(!active || localStorage.getItem(key)===hash)return;
          const registration=await navigator.serviceWorker.getRegistration();
          if(!registration || !active)return;
          await registration.showNotification("Visit Kokan",{body:"Your trip updates have changed. Open My trips to review.",tag:"vk-updates",icon:"/icons/icon-192.png"});
          localStorage.setItem(key,hash);
        })().catch(()=>note("Device notification unavailable."));
      }
      if(results.some(r=>r.status==="rejected"))list.push("Some updates couldn’t be checked. Please retry.");
      show(list.length?list:prefs.alerts.length?["No matching updates right now."]:[]);
    });
    return ()=>{active=false};
  },[items,prefs,user,saved.items,refresh]);
  return <section className="text-sm space-y-3">
    {alerts.length>0 && <div className="rounded-2xl bg-[#edf3eb] p-4 space-y-2">
      <h2 className="font-bold">Trip updates</h2>
      {alerts.map((a,i)=><p key={i}>{a}</p>)}
      <div className="flex flex-wrap gap-3 underline text-xs">
        <button onClick={()=>check(n=>n+1)}>Refresh</button>
        {prefs.alerts.includes("Weather") && <><a href="https://open-meteo.com/">Open-Meteo</a><a href="https://mausam.imd.gov.in/">Official warnings</a></>}
        {prefs.alerts.includes("Ferries") && <a href="/ferry">Ferry guide</a>}
      </div>
    </div>}
    <details className="border-t pt-2 space-y-3">
      <summary className="cursor-pointer font-bold py-3">Trip reminders &amp; Mitra preferences</summary>
      <p>Updates appear here when you open My trips or refresh. Ferry notices are from the site guide. Saved trek checks cover the first five.</p>
      <label className="block">District for updates<select value={prefs.region} className={field} onChange={e=>update({region:e.target.value})}>
        {Object.keys(centres).map(s=><option key={s}>{s}</option>)}</select></label>
      {alertTypes.map(s=><label key={s} className="flex gap-3 items-center py-1">
        <input type="checkbox" disabled={s===alertTypes[1]&&!user} checked={prefs.alerts.includes(s)} onChange={e=>update({alerts:e.target.checked?[...prefs.alerts,s]:prefs.alerts.filter(v=>v!==s)})}/>{s}{s===alertTypes[1]&&!user?" (sign in)":""}</label>)}
      {(prefs.alerts.length>0 || prefs.notify) && <div>
        <button className="underline py-2 font-semibold" onClick={toggleNotifications}>{prefs.notify?"Disable":"Enable"} browser notifications</button>
        <p className="text-xs">Checks for changes every 30 minutes while My trips is open. Use calendar reminders for trips when this tab is closed.</p>
        <p role="status">{permission}</p>
      </div>}
      <label className="block">Kokan Mitra language<select className={field} value={prefs.language} onChange={e=>update({language:e.target.value})}>
        {languages.map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="block">Travel interest<select className={field} value={prefs.interest} onChange={e=>update({interest:e.target.value})}>
        <option value="">Any</option>{interests.map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="flex gap-2"><input type="checkbox" checked={prefs.personalise} onChange={e=>update({personalise:e.target.checked})}/>
        Use my interest and up to six saved place names in AI requests</label>
      <p className="text-xs">{error?"Browser settings could not be saved.":"Preferences stay on this device."}</p>
    </details>
  </section>
}
