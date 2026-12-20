import { z } from "zod";
import { detectItineraryIntent } from "./tripPlanner";

const levels = ["easy","moderate","hard","expert"] as const;
const slug = z.string().regex(/^[a-z0-9-]{1,120}$/);
export const conversation = z.object({
  trek:slug.optional(),
  seen:z.array(slug).max(250).default([]),
  options:z.array(slug).max(3).optional(),
  draft:z.object({
    text:z.string().max(3000),
    pending:z.enum(["days","origin","travel","place"]),
    step:z.number().int().min(1).max(2),
    days:z.number().int().min(1).max(7).optional()
  }).optional()
});
type State=z.infer<typeof conversation>;
type Trek={slug:string;name:string;difficulty:string;region?:string;duration?:string;highlights?:string[]};
type Turn={role:string;content:string};
const labels=["Easy","Moderate","Difficult","Expert"];
function grade(value:string){
  const s=value.trim().toLowerCase();
  return ["difficult","challenging","tough"].includes(s)?2:levels.findIndex(l=>l===s);
}
export function dayCount(text:string){
  const s=text.toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406))
    .replace(/\b(one|two|three|four|five|six|seven)\b/g,w=>String("zero one two three four five six seven".split(" ").indexOf(w)));
  const n=s.match(/\b(\d+)\s*[-+]?\s*(?:full )?(?:days?\b|दिवस)/);
  return n?Number(n[1]):/weekend|दोन दिवस/.test(s)?2:/तीन दिवस/.test(s)?3:/day trip|एक दिवस/.test(s)?1:undefined;
}

export function nextTurn(question:string,path:string,history:Turn[],state:State,treks:Trek[]) {
  const q=question.toLowerCase().trim();
  const previous=history.slice(0,-1);
  const urls=previous.filter(m=>m.role==="assistant").flatMap(m=>Array.from(m.content.matchAll(/\/treks\/([a-z0-9-]+)/g),x=>x[1]));
  const seen=new Set([...state.seen,...urls]);
  const recent=previous.filter(m=>m.role==="assistant").pop()?.content;
  const current=state.trek || recent?.match(/\/treks\/([a-z0-9-]+)/)?.[1] ||
    (!recent ? path.match(/^\/treks\/([\w-]+)/)?.[1] : undefined);
  const active=treks.find(t=>t.slug===current);
  const position=/\b(first|1st)\b/.test(q)?0:/\b(second|2nd)\b/.test(q)?1:/\b(third|3rd)\b/.test(q)?2:-1;
  const option=state.options?.[position];
  const selected=option && treks.find(t=>t.slug===option);
  const named=treks.find(t=>{
    const key=t.slug.replace(/-(trek|expedition)$/,"").replace(/-(peak|fort|durg)$/,"").replaceAll("-"," ");
    return key.length>=4 && q.includes(key);
  });
  const specific=named || selected || active;
  const easier=/\beasier\b|less (?:hard|difficult|challenging)|थोडे सोपे/.test(q);
  const harder=/\bharder\b|more difficult/.test(q);
  const another=/\b(another|other|different|next one|one more|something else|more options)\b|दुसरा/.test(q);
  const requested=/\bexpert\b/.test(q)?3:/\b(hardest|hard|difficult|tough|challenging)\b|कठीण/.test(q)?2:
    /\b(moderate|medium|intermediate)\b|मध्यम/.test(q)?1:/\b(easy|beginner|simple)\b|सोपा/.test(q)?0:-1;
  const lastRequest=[...previous].reverse().find(m=>m.role==="user" && /\b(hard|difficult|tough|moderate|easy)\b/i.test(m.content));
  const lastLevel=lastRequest ? (/hard|difficult|tough/i.test(lastRequest.content)?2:/moderate/i.test(lastRequest.content)?1:0) : -1;
  const oldGrade=state.trek && active ? grade(active.difficulty) : lastLevel>=0 ? lastLevel : active?grade(active.difficulty):-1;
  const level=(easier||harder) && oldGrade>=0 ? Math.min(3,Math.max(0,oldGrade+(easier?-1:1))) :
    requested>=0?requested:another?oldGrade:-1;
  const explicitPlan=detectItineraryIntent(q);
  const trekQuery=/\b(treks?|hikes?|climbs?)\b|ट्रेक/.test(q);
  const unrelated=!trekQuery && /\b(beaches|beach|hotels?|homestays?|products?|trains?|ferry|food|orders?|booking|refund|temples?|resorts?|scuba|snorkell?ing|diving|history|flights?|waterfalls?)\b/.test(q);
  const shortLevel=requested>=0 && /^(?:hard|expert|easy|difficult|moderate|challenging|tough|medium|कठीण|मध्यम|सोपा)(?: please)?[.!?]*$/.test(q);
  // Multi-option and constrained questions need comparison across records.
  const compare=/\b(compare|list|top|between|under|within|near|without|kids|children|family|monsoon|safest|why|when|cost|price|which of|how many|two|three|[2-9])\b/.test(q);
  const recommend=!!selected || !compare && !unrelated && (trekQuery || shortLevel || (!!active && (another || easier || harder || /one|trek/.test(q)))) &&
    (another || easier || harder || requested>=0 || /recommend|suggest|show me/.test(q)) &&
    !/^(?:why|is|are|what makes|compare|how hard|how difficult)\b/.test(q);
  const mr=/[\u0900-\u097f]/.test(q);
  const next:State={seen:[...seen].slice(-250),...(current && !unrelated?{trek:current}:{})};
  const direct=(message:string,choices?:string[],trek?:Trek)=>({
    message,conversation:next, ...(choices?{choices}:{}),
    ...(trek?{card:{slug:trek.slug,name:trek.name,region:trek.region||"",difficulty:trek.difficulty,
      highlights:Array.isArray(trek.highlights)?trek.highlights.slice(0,3):[]}}:{})
  });
  if(!explicitPlan && /\b(?:saved places|my saved|wishlist|my favourites|my favorites)\b/.test(q))
    return direct("Open [Saved places](/saved) to see your destinations, treks, stays and products. Use the star or heart on a page to save it.");
  if(!explicitPlan && /\b(?:near me|around me|near my location)\b/.test(q) && !/trek|hotel|stay|restaurant|shop|food|train/.test(q))
    return direct("Open [Destinations](/destinations) and tap **Near me**. Allow location to see the closest mapped places first, or choose a district without GPS.");
  const count=/\b(two|2)\b/.test(q)?2:/\b(three|3)\b/.test(q)?3:0;
  if(!explicitPlan && trekQuery && count && requested>=0 && !named && !state.draft &&
     !/\b(day|days|under|budget|hours?|monsoon|kids|family|without|near|from|around|within|weekend|price|cost|why|how|with)\b/.test(q) &&
     !/\bin\s+(?!maharashtra|konkan|kokan)/.test(q)){
    const pool=treks.filter(t=>grade(t.difficulty)===requested && !seen.has(t.slug));
    if(pool.length>=count){
      const options=Array.from({length:count},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
      delete next.trek;
      next.options=options.map(t=>t.slug);
      next.seen=[...seen,...next.options].slice(-250);
      const lines=options.map((t,i)=>[(i+1)+". ["+t.name.replace(/[\[\]()]/g,"")+"](/treks/"+t.slug+")",labels[requested],t.region,t.duration].filter(Boolean).join(" · "));
      return direct(lines.join("\n\n"),["First trek","Second trek","Third trek"].slice(0,count));
    }
  }
  if (/^(cancel|stop|never mind|nevermind)$/i.test(q) && state.draft) return direct("Okay, I’ve stopped planning.");
  let chosen=specific;
  const detail=!!selected || !!specific && !another && !/recommend|suggest/.test(q) &&
    (!!named || /how hard|how difficult|is (it|this) (hard|difficult)|difficulty of/.test(q));
  if(recommend && !detail && !(state.draft && !another && !easier && !harder)){
    if(active && (another || easier || harder)) seen.add(active.slug);
    const regions=treks.flatMap(t=>t.region?[t.region.toLowerCase()]:[]);
    const area=regions.find(r=>q.includes(r));
    const matches=treks.filter(t=>grade(t.difficulty)>=0 && (level<0 || grade(t.difficulty)===level) && !seen.has(t.slug)
      && (!area || t.region?.toLowerCase()===area));
    chosen=matches[Math.floor(Math.random()*matches.length)];
    if(!chosen && !explicitPlan) return {conversation:next,missing:labels[level]||"any",exclude:treks.filter(t=>seen.has(t.slug)).map(t=>t.name)};
  }
  if(chosen && !unrelated) next.trek=chosen.slug;
  if(!explicitPlan && chosen && (recommend || (named && /^[\w ]+ difficulty\??$/.test(q))) && (!state.draft || another || easier || harder)) {
    next.seen=[...new Set([...seen,chosen.slug])].slice(-250);
    const difficulty=grade(chosen.difficulty);
    const rating=mr?["सोपा","मध्यम","कठीण","तज्ज्ञ"][difficulty]:labels[difficulty];
    const link="["+chosen.name.replace(/[[\]()]/g,"")+"](/treks/"+chosen.slug+")";
    return direct([link,"**"+(rating||chosen.difficulty)+"**",chosen.region,chosen.duration].filter(Boolean).join(" · "),
      mr?["दुसरा ट्रेक","प्लॅन"]:["Another trek","Plan this trek"],chosen);
  }
  const draft=state.draft;
  if(!explicitPlan && (!draft || (unrelated && draft.pending!=="travel" && draft.pending!=="place") || /^(what|why|how|when|where)\b/.test(q))) return {conversation:next,topic:!unrelated && specific && (named || /\b(it|this|there|its|that trek)\b/.test(q)) ? specific : undefined};
  const dayAnswer=draft?.pending==="days" && /^\d+$/.test(q)?Number(q):dayCount(q);
  const days=dayAnswer ?? draft?.days;
  const topic=(unrelated && !draft) || /\/destinations\//.test(path) && !named && !state.trek ? undefined : chosen;
  const lastOrigin=previous.filter(m=>m.role==="user").map(m=>m.content.match(/\b(?:from|leaving)\s+(mumbai|pune|thane|nashik|nagpur|kolhapur|panvel)\b/i)?.[1]).filter(Boolean).pop();
  const origin=!draft && lastOrigin && !/\bfrom\b|leaving/i.test(q) ? "From "+lastOrigin : "";
  const text=[origin,draft?.text,draft?draft.pending+" preference: "+question:question].filter(Boolean).join("\n").slice(0,3000);
  const step=(draft?.step||0)+1;
  function ask(pending:NonNullable<State["draft"]>["pending"],message:string,choices:string[]){
    next.draft={text,pending,step:Math.min(2,step),...(days && days<=7?{days}:{})};
    return direct(message,choices);
  }
  if(days!==undefined && (days<1||days>7)) return ask("days","Choose a duration from 1 to 7 days.",["1 day","2 days"]);
  if(!days && step<=2 && draft?.pending!=="days") return ask("days",
    mr?"किती दिवसांची सहल हवी आहे?":"How many days do you have"+(topic?" for "+topic.name:"")+"?",["1 day","2 days"]);
  if(step<=2){
    if(!topic && !/\/destinations\//.test(path) && !/\b(to|in|around|for)\s+(?!me\b|a\b|the\b|\d)\w+|dapoli|alibaug|malvan|tarkarli|ganpatipule/i.test(text) && draft?.pending!=="place")
      return ask("place",mr?"कुठे जायचे आहे?":"Where would you like to go?",["Alibaug","Dapoli"]);
    if(!/\bfrom\b|leaving|origin preference|पासून|हून/i.test(text))
      return ask("origin",mr?"कुठून निघणार आहात?":"Where are you starting from?",["Mumbai","Pune"]);
    if(!/\b(train|car|bus|bike|drive|rail|ferry)\b|travel preference|रेल्वे/i.test(text))
      return ask("travel",mr?"प्रवास कसा कराल?":"How would you like to travel?",["Car","Public transport"]);
  }
  return {conversation:next,request:text,days,topic};
}
