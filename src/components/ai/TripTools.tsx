"use client";
import {useState,useEffect} from "react";
import {Calculator,ChevronDown,Map as MapIcon} from "lucide-react";
import type {ItineraryData} from "./ItineraryModal";
import {costs,emptyBudget,estimate,money} from "@/lib/tripBudget";
import {SaveTrip} from "@/components/travel/Trips";
import Offline from "@/components/travel/Offline";

type Route={url:string;count:number};
export function useTripTools(data:ItineraryData|null,day:number){
  const [budget,setBudget]=useState(emptyBudget);
  const [include,setInclude]=useState(false);
  const [routes,setRoutes]=useState<Route[]>([]);
  const result=estimate(budget);
  useEffect(()=>{
    setBudget(emptyBudget);setInclude(false);setRoutes([]);
    if(!data)return;
    let active=true;
    import("@/lib/tripPlaces").then(async ({tripPlaces,matchStops,placePath,localPlaces})=>{
      function resolve(places:typeof localPlaces){
        if(!active)return;
        setRoutes(data!.days.map(d=>{
          const items=matchStops(d.stops,places);
          return {url:items.length?placePath(items):"",count:items.length};
        }));
      }
      resolve(localPlaces);
      resolve(await tripPlaces());
    }).catch(()=>{});
    return ()=>{active=false};
  },[data]);
  const route=routes[day];
  const panel=data && <div className="text-xs">
    {route?.url && <a target="_blank" rel="noopener noreferrer" href={route.url}
      className="flex gap-2 items-center min-h-11 text-[#215c43] font-bold">
      <MapIcon size={15}/> View day on map
      <span className="font-normal text-stone-600">{route.count} of {data.days[day]?.stops.length} stops mapped</span>
    </a>}
    <details className="group rounded-xl border border-[#d6e2d4] bg-white">
      <summary className="flex cursor-pointer items-center gap-2 px-3 min-h-11 font-semibold text-[#204d38]">
        <Calculator size={15}/>Trip budget
        <span className="ml-auto">{result?.total?money(result.each)+" each":""}</span>
        <ChevronDown size={15} className="group-open:rotate-180"/>
      </summary>
      <div className="px-3 pb-3 space-y-3">
        <p className="text-stone-600">Enter the whole group’s costs for all days in rupees. Leave unknown costs blank.</p>
        <label className="flex items-center justify-between text-stone-800 font-medium">Travellers
          <input className="w-20 p-2 rounded-lg border text-base" type="text" inputMode="numeric" maxLength={3}
            value={budget.people} onChange={e=>setBudget({...budget,people:e.target.value})}/>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(costs) as (keyof typeof costs)[]).map(k=><label key={k} className="text-stone-800 font-medium">{costs[k]}
            <input className="w-full mt-1 p-2 rounded-lg border text-base font-normal" inputMode="decimal" placeholder="₹0" maxLength={11}
              value={budget[k]} onChange={e=>setBudget({...budget,[k]:e.target.value})}/>
          </label>)}
        </div>
        <p role="status" className="font-semibold text-sm text-[#204d38]">{result?money(result.total)+" total · "+money(result.each)+" per person":"Use 1–999 travellers and positive amounts or zero."}</p>
        <label className="flex items-center gap-2 text-stone-700">
          <input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include my totals when sharing or copying
        </label>
      </div>
    </details>
    <details className="mt-2 rounded-xl border border-[#d6e2d4] px-3 bg-white">
      <summary className="cursor-pointer py-3 font-semibold text-[#204d38]">Save trip &amp; offline copy</summary>
      <SaveTrip entry={{kind:"trip",title:data.title,plan:data,budget}}/>
      <div className="py-2"><Offline title={data.title} body={text()}/></div>
    </details>
  </div>;
  function text(){
    if(!data)return "";
    const lines=["🌊 *"+data.title+"*",data.subtitle];
    if(include && result)lines.push("Group budget: "+money(result.total)+" for "+result.people+" · "+money(result.each)+" each");
    else if(data.totalBudget)lines.push("Estimated budget: "+data.totalBudget);
    const t=data.transportSummary;
    if(t)lines.push([t.name||t.type,t.number,t.from,t.departs,"→",t.to,t.arrives,t.cost].filter(Boolean).join(" "));
    data.days.forEach((d,i)=>{
      lines.push("\n*Day "+d.day+" — "+d.title+"*");
      d.stops.forEach(s=>lines.push("• "+[s.time,s.place,s.cost].filter(Boolean).join(" · ")+(s.description?"\n  "+s.description:"")));
      const map=routes[i];
      if(map?.url)lines.push("Map ("+map.count+"/"+d.stops.length+" stops): "+window.location.origin+map.url);
    });
    if(data.tips?.length)lines.push("\nTips",...data.tips);
    lines.push("\nPlanned with Visit Kokan · https://visitkokan.in");
    return lines.filter(Boolean).join("\n");
  }
  function share(){
    window.open("https://wa.me/?text="+encodeURIComponent(text()),"_blank","noopener,noreferrer");
  }
  return {panel,text,share};
}
