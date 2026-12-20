"use client";
import {useState} from "react";

export async function enableReader(){
  if(!("serviceWorker" in navigator)) throw Error();
  await navigator.serviceWorker.register("/travel-sw.js");
  await Promise.race([navigator.serviceWorker.ready, new Promise((_,reject)=>setTimeout(reject,12000))]);
}

export default function Offline({title,body}:{title:string;body:string}){
  const [state,setState]=useState("");
  async function save(){
    try{
      setState("Saving…");
      await enableReader();
      localStorage.setItem("vk-copy:"+title,JSON.stringify({title,text:body,date:new Date().toLocaleDateString("en-IN")}));
      setState("Saved on this device");
    }catch{setState("Couldn’t save. Check your connection and browser storage.")}
  }
  return <div className="text-xs leading-relaxed text-stone-600">
    <button type="button" disabled={state==="Saving…"} className="py-2 font-semibold text-[#215c43] underline" onClick={save}>Save offline</button>
    {" · "}<a className="underline" href="/offline.html">Offline guides</a>
    <p>Visible to anyone using this browser. Saving again replaces the copy with this title.</p>
    <span role="status">{state}</span>
  </div>
}
