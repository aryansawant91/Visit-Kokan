"use client";
import {localPlaces} from "@/lib/tripPlaces";
import Offline from "./Offline";
import {SaveTrip} from "./Trips";
import {useState} from "react";

type Point={lat:number;lng:number};
export function Nearby({title,point,region}:{title:string;point?:Point;region?:string}){
  const target=point ? point.lat+","+point.lng : title+", "+region+", Maharashtra";
  return <details className="text-sm text-[#204e3a]">
    <summary className="cursor-pointer py-3 font-semibold">Explore nearby</summary>
    <a href={"/services"+(region?"?region="+encodeURIComponent(region):"")} className="inline-block underline py-2">Local guides, taxis &amp; tours</a>
    <p className="text-xs text-stone-600">Search Google Maps near {title}</p>
    <div className="grid grid-cols-2 gap-2 py-2">{["Restaurants","Homestays","Petrol pumps","ATMs","Hospitals","Pharmacies","Attractions","Parking","Bus stops","Train stations"].map(q=>
      <a key={q} className="rounded-xl bg-[#edf3eb] p-3 text-xs font-semibold" target="_blank" rel="noopener noreferrer"
        href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q+" near "+target)}>{q} ↗</a>)}</div>
  </details>
}
export default function GuideTools({slug,title,region,body,packing,base,point}:{
  slug:string;title:string;region:string;body:string;packing?:string[];base?:string;point?:Point
}){
  const place=point||localPlaces.find(p=>p.id===slug);
  const [packed,set]=useState<string[]>([]);
  const list=Array.from(new Set(packing?.filter(Boolean)||[]));
  const heading=base?title+" · "+base:title;
  return <div className="divide-y border-t mt-3 text-[#204e3a]">
    <Nearby title={base || title} point={place} region={region}/>
    <details className="text-sm">
      <summary className="cursor-pointer py-3 font-semibold">Offline guide &amp; travel passport</summary>
      {list.length>0 && <details><summary className="cursor-pointer py-2">Packing list · {packed.length}/{list.length}</summary>
        {list.map(name=><label key={name} className="flex gap-2 py-2"><input type="checkbox" checked={packed.includes(name)}
          onChange={e=>set(e.target.checked?[...packed,name]:packed.filter(n=>n!==name))}/>{name}</label>)}</details>}
      <Offline title={heading} body={[region,place && place.lat+", "+place.lng,body,packed.length && "Packed · "+packed.join(", ")].filter(Boolean).join("\n")}/>
      <SaveTrip entry={{title,slug,region,kind:packing?"trek":"destination",list:list.length?list:undefined,packed}}/>
    </details>
  </div>
}
