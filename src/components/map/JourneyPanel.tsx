"use client";
import {useState} from "react";
import {ArrowDown,ArrowUp,ChevronDown,ExternalLink,Plus,Share2,X} from "lucide-react";
import {googleTrip,placePath,Place} from "@/lib/tripPlaces";
import {Nearby} from "@/components/travel/GuideTools";

export default function JourneyPanel({places,stops,update,summary,expanded,toggle}:{
  places:Place[];stops:Place[];update:(items:Place[])=>void;summary:string;
  expanded:boolean;toggle:()=>void;
}){
  const [search,setSearch]=useState<string|null>(null);
  const single=stops.length===1;
  function move(i:number,j:number){
    const next=stops.slice();
    [next[i],next[j]]=[next[j],next[i]];
    update(next);
  }
  const candidates=places.filter(p=>!stops.some(s=>s.id===p.id || (s.lat===p.lat && s.lng===p.lng)) &&
    [p.name,p.note,p.id].join(" ").toLowerCase().includes(search?.trim().toLowerCase()||""));
  const share=stops.map((p,i)=>(i+1)+". "+p.name+(p.trek && p.note?" · "+p.note:"")).join("\n")+"\n"+window.location.origin+placePath(stops);
  return <section aria-label="Trip stops" className="absolute bottom-10 inset-x-2 md:bottom-auto md:inset-x-auto md:left-4 md:top-28 z-[80] md:w-[365px] flex flex-col max-h-[47dvh] md:max-h-[calc(100dvh-210px)] rounded-2xl bg-white shadow-xl overflow-hidden text-[#174332]">
    <button type="button" onClick={toggle} aria-expanded={expanded} className="text-left flex items-center justify-between gap-2 px-4 py-3 shrink-0">
      <span className="min-w-0">
        <strong className="block text-sm line-clamp-2">{single?stops[0].name:stops.length+" stops"}</strong>
        <span role="status" className="text-xs text-stone-600">{single?stops[0].note:summary}</span>
      </span><ChevronDown size={18} className={expanded?"rotate-180 shrink-0":"shrink-0"}/>
    </button>
    {expanded && (search!==null?<div className="flex flex-col overflow-hidden px-3 pb-2">
      <div className="flex items-center gap-1">
        <input autoFocus type="search" aria-label="Find a stop" placeholder="Search places or treks" value={search}
          onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==="Escape")setSearch(null)}}
          className="min-w-0 flex-1 rounded-xl px-3 py-2 text-base bg-[#f1f6f2]"/>
        <button type="button" onClick={()=>setSearch(null)} className="p-2 text-xs font-semibold">Cancel</button>
      </div>
      <div className="overflow-y-auto overscroll-contain mt-2">
        {!places.some(p=>p.trek) && <p className="text-xs p-2">Trek locations are unavailable right now.</p>}
        {!candidates.length && <p className="text-sm p-3">No other places found. Try a shorter name.</p>}
        {candidates.map(p=><button type="button" key={p.id} onClick={()=>{update([...stops,p]);setSearch(null)}}
          className="w-full min-h-11 flex items-center justify-between gap-2 text-left border-t py-2 px-1 text-sm hover:bg-emerald-50">
          <span>{p.name}{p.note && <small className="block text-stone-600">{p.note}</small>}</span><Plus size={16} className="shrink-0"/>
        </button>)}
      </div>
    </div>:<>
      {!single && <ol className="overflow-y-auto overscroll-contain px-3">
        {stops.map((p,i)=><li key={i} className="flex items-center gap-1 border-t py-1">
          <span className="w-6 h-6 rounded-full bg-[#245b44] text-white text-center text-xs leading-6 shrink-0">{String.fromCharCode(65+i)}</span>
          <span className="flex-1 min-w-0 text-xs font-semibold">{p.name}{p.note && <span className="block font-normal text-stone-600">{p.note}</span>}</span>
          <button className="p-2 disabled:opacity-25" disabled={!i} aria-label={"Move "+p.name+" up"} onClick={()=>move(i,i-1)}><ArrowUp size={16}/></button>
          <button className="p-2 disabled:opacity-25" disabled={i===stops.length-1} aria-label={"Move "+p.name+" down"} onClick={()=>move(i,i+1)}><ArrowDown size={16}/></button>
          <button className="p-2" aria-label={"Remove "+p.name} onClick={()=>update(stops.filter((_,j)=>j!==i))}><X size={16}/></button>
        </li>)}
      </ol>}
      {single && <div className="px-3 overflow-y-auto"><Nearby title={stops[0].name} point={stops[0]}/></div>}
      <div className="flex gap-1.5 p-3 text-xs font-semibold shrink-0">
        {stops.length<8 && <button onClick={()=>setSearch("")} className="flex items-center justify-center gap-1 rounded-xl bg-emerald-50 px-2 min-h-11"><Plus size={14}/>Add stop</button>}
        <a href={googleTrip(stops)} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1 text-white rounded-xl bg-[#235c44] min-h-11">Google Maps<ExternalLink size={13}/></a>
        <a href={"https://wa.me/?text="+encodeURIComponent(share)} aria-label="Share route on WhatsApp" title="Share route on WhatsApp" target="_blank" rel="noopener noreferrer" className="grid place-items-center rounded-xl border w-11"><Share2 size={16}/></a>
      </div>
    </>)}
  </section>
}
