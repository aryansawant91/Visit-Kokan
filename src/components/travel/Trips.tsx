"use client";
import {useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {indiaDate,tripSchema,type Trip} from "@/lib/travel";

type User = ReturnType<typeof useAuth>["user"];
export async function travelRequest(path:string,user:User,body?:unknown,remove=false){
  const res=await fetch(path,{method:remove?"DELETE":body?"POST":"GET",cache:"no-store",
    headers:{"Content-Type":"application/json",...(user?{Authorization:"Bearer "+await user.getIdToken()}: {})},
    body:body?JSON.stringify(body):undefined});
  if(!res.ok)throw Error("Could not complete that request.");
  return res.json();
}
export async function trips(user:User,item?:Trip,remove=false):Promise<Trip[]>{
  if(user){
    if(item)await travelRequest("/api/my-trips",user,item,remove);
    return travelRequest("/api/my-trips",user);
  }
  const key="vk-guest-trips";
  const old=tripSchema.array().parse(JSON.parse(localStorage.getItem(key)||"[]"));
  if(!item)return old;
  const next=old.filter(t=>t.id!==item.id);
  if(!remove)next.unshift(item);
  localStorage.setItem(key,JSON.stringify(next));
  return next;
}

export function SaveTrip({entry}:{entry:Partial<Trip>&Pick<Trip,"kind"|"title">}){
  const {user,loading}=useAuth();
  const [date,setDate]=useState(entry.kind==="trip"?"":indiaDate());
  const [state,setState]=useState("");
  async function save(){
    setState("Saving…");
    try{
      const saved=await trips(user);
      const normalised=tripSchema.parse({...entry,date,id:crypto.randomUUID()});
      const signature=(t:Trip)=>JSON.stringify([t.title,t.plan?.days.map(d=>d.stops.map(s=>[s.time,s.place,s.description]))]);
      const previous=saved.find(t=>t.kind===entry.kind && (entry.kind==="trip"
        ? signature(t)===signature(normalised) && t.date===date : t.slug===entry.slug));
      const next=tripSchema.parse({...previous,...entry,list:entry.list || previous?.list || ["ID","Tickets","Water","Phone charger"],id:previous?.id||normalised.id,date});
      await trips(user,next);
      setState("Saved");
    }catch{setState("Couldn’t save. Check your budget, connection and browser storage.")}
  }
  return <div className="space-y-2 py-2 text-xs text-[#214c39]">
    <label className="block">{entry.kind==="trip"?"Start date (optional)":"Date visited"}
      <input className="ml-2 max-w-full border rounded-lg p-2 bg-white" type="date" value={date}
        max={entry.kind==="trip"?undefined:indiaDate()} onChange={e=>{setDate(e.target.value);setState("")}}/>
    </label>
    <button type="button" disabled={loading || state==="Saving…" || (entry.kind!=="trip" && (!date || date>indiaDate()))}
      className="rounded-full bg-[#255c43] px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={save}>
      {entry.kind==="trip"?"Save to My trips":"Mark as visited"}</button>
    <a className="ml-3 underline" href="/my-trips">My trips</a>
    <p role="status">{state || (user?"Saved trips stay in your account.":"Guest trips stay in this browser.")}</p>
  </div>
}
