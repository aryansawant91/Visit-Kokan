import { adminDb } from "@/lib/firebaseAdmin";
import { KONKAN_FERRY_ROUTES } from "@/data/ferryRoutes";
import { SUPPORT_EMAIL, WHATSAPP_NUMBER } from "@/constants/contact";

const fields = {
  destinations:"name slug category region bestSeason highlights howToReach thingsToDo foodToTry entryFee timings warnings nearbyPlaces",
  treks:"name slug region difficulty duration baseVillage bestSeason price advanceAmount scheduledDate bookingStatus isBookable highlights thingsToBring itinerary",
  listings:"name slug category region address amenities price priceUnit maxGuests bedrooms addedBy",
  products:"name slug category region unit price stock shortDescription isActive",
  blogs:"title slug excerpt category tags content",
  routes:"from to distance duration via tip ferryOption",
  trains:"name number from to days stops",
  mitra_knowledge:"title tags summary source"
};
type Source = keyof typeof fields;
type Row = Record<string,any>;
const cache = new Map<Source,{until:number; value:Promise<Row[]>}>();

function rows(key: Source) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const collection = adminDb.collection(key);
  const query = key === "routes" || key === "trains" ? collection : collection.where("approved","==",true);
  const value = query.select(...fields[key].split(" ")).limit(250).get()
    .then(s=>s.docs.map(d=>d.data()).filter(d=>d.isActive!==false && !(key==="listings" && d.addedBy==="seed-script"))
      .map(({addedBy,...publicFields})=>publicFields))
    .catch(()=>{cache.delete(key);return [] as Row[]});
  cache.set(key,{until:Date.now()+60000, value});
  return value;
}

const aliases: Record<string,string> = {
  "पुणे":"pune","मुंबई":"mumbai","मालवण":"malvan","दापोली":"dapoli","तारकर्ली":"tarkarli",
  "गणपतीपुळे":"ganpatipule","रत्नागिरी":"ratnagiri","रायगड":"raigad","अलिबाग":"alibaug",
  "ट्रेक":"trek","किल्ले":"fort","किल्ला":"fort","रेल्वे":"train","गाडी":"train","मुक्काम":"stay",
  "राहायचे":"stay","राहण्याची":"stay","समुद्रकिनारे":"beach","किनारे":"beach","फेरी":"ferry"
};
function normalize(text:string) {
  for (const [word,en] of Object.entries(aliases)) text=text.replaceAll(word," "+en+" ");
  return text.toLowerCase().replace(/\balibag\b/g,"alibaug").replace(/\b(beache|trek|fort|product|stay|temple|train)s\b/g,"$1")
    .replace(/\bbeache\b/g,"beach").replace(/[-_/]/g," ");
}
const terms = (text:string) => [...new Set(normalize(text).split(/[^\p{L}\p{M}0-9]+/u)
  .filter(w=>w.length>=3 && !/^(the|from|with|for|and|what|about|how|are|can|our|near|want|any|best|show|give|trip|plan|day|days|konkan|kokan|please|that|this|visit)$/.test(w)))];

function trainFacts(train:Row,q:string) {
  const stops:Row[] = Array.isArray(train.stops) ? train.stops : [];
  const direct = q.includes(String(train.name).toLowerCase()) || q.includes(String(train.number));
  const hits = stops.map((s,i)=>{
    const station=String(s.station).toLowerCase();
    const matches = station.split(" ").some(w=>w.length>2 && q.includes(w)) ||
      (s.code && q.split(/\s+/).includes(String(s.code).toLowerCase())) ||
      (station==="khed" && /dapoli|harnai|velas/.test(q)) ||
      (station==="ratnagiri" && q.includes("ganpatipule")) ||
      (/kudal|kankavli/.test(station) && /malvan|tarkarli|devbag/.test(q));
    return matches ? i : -1;
  }).filter(i=>i>=0);
  if (!direct && !hits.length) return;
  let day=0, previous="";
  const selected = stops.flatMap((s,i)=>{
    const time=s.arrival || s.departure;
    if(time && previous && time<previous) day++;
    previous=time || previous;
    if(!direct && !hits.includes(i)) return [];
    return [{station:s.station,arrival:s.arrival,departure:s.departure,day:day+1}];
  });
  return {name:train.name,number:train.number,operatingDays:train.days,from:train.from,to:train.to,stops:selected};
}

// Send only short public travel search terms, never chat history or account data.
async function travelReference(question:string, words:string[]){
  if(/[@\d:/]|\b(my|email|contact|phone|address|pay|booking|refund|today|live|weather|price|train|schedule)\b/i.test(question)
    || !/\b(forts?|treks?|beach|temple|island|waterfall|wildlife|sanctuary|history|museum|maharashtra|konkan|wikipedia)\b/i.test(question)) return;
  const keywords=words.filter(w=>/^[a-z]{3,30}$/.test(w) && !/^(tell|where|which|find|some|suggest|history|wikipedia|internet|web|search|more|another|other|know|does|there|famous|located)$/.test(w)).slice(0,5);
  if(!keywords.length) return;
  try {
    const url=new URL("https://en.wikipedia.org/w/rest.php/v1/search/page");
    url.searchParams.set("q",keywords.join(" "));
    url.searchParams.set("limit","3");
    const res=await fetch(url,{headers:{"User-Agent":"VisitKokanMitra/1.0 (https://visitkokan.in/contact)"},redirect:"error",signal:AbortSignal.timeout(3500),next:{revalidate:86400}});
    if(!res.ok) return;
    const {pages}=await res.json();
    for(const p of pages){
      if(!/^[\w-]+$/.test(p.key) || !keywords.some(k=>String(p.title).toLowerCase().includes(k))) continue;
      const extract=String(p.excerpt).replace(/<[^>]*>/g,"").slice(0,500);
      return {url:"https://en.wikipedia.org/wiki/"+p.key,extract};
    }
  } catch { /* A failed reference lookup should not interrupt chat. */ }
}

export async function trekCatalog() {
  return (await rows("treks")).filter(t=>/^[a-z0-9-]{1,120}$/.test(t.slug || "") &&
    typeof t.name==="string" && typeof t.difficulty==="string").map(t=>({
      slug:String(t.slug),name:String(t.name),difficulty:String(t.difficulty),
      region:t.region,duration:t.duration,highlights:t.highlights
    }));
}

export async function publishedTrek(slug:string){
  const trek=(await rows("treks")).find(t=>t.slug===slug);
  if(!trek || !Array.isArray(trek.itinerary) || !trek.itinerary.length)return;
  const days=trek.itinerary.map((entry:Row,i:number)=>{
    const title=String(entry.title||"").trim();
    const time=title.match(/^\d{1,2}:\d{2}\s*(?:AM|PM)?/i)?.[0] || "Schedule";
    const text=String(entry.description||title);
    const description=text.length>395?text.slice(0,390).replace(/\s+\S*$/,"")+"…":text;
    return {day:i+1,title,stops:[{time,place:trek.name,type:"activity",description}]};
  });
  return {title:trek.name,subtitle:"Published group schedule · "+(trek.duration||trek.region||"Visit Kokan"),days,
    tips:["Confirm pickup, dates and availability with the organiser. Travel from your starting point is not included in this preview."]};
}

export async function knowledge(question:string, previous:string, path:string, plan:boolean, selectedTrek?:string, exhausted=false) {
  const page = path.match(/^\/(destinations|treks|listings|products|blogs)\/([\w-]+)$/);
  const q=normalize(question);
  const context=normalize((/\b(there|it|that|its|another|nearby|those|this|them)\b/.test(q)?previous+" ":"")+question);
  const search=normalize(context+" "+(page?.[2] || ""));
  const keys = new Set<Source>();
  if (page) keys.add(page[1] as Source);
  if (/trek|fort|climb|batch|hike|gad|kille/.test(search)) keys.add("treks");
  if (/stay|hotel|room|resort|cottage|wada|restaurant|lodg|villa/.test(search)) keys.add("listings");
  if (/product|shop|store|buy|mango|hapus|kokum|cashew|masala|spice|stock/.test(search)) keys.add("products");
  if (/blogs?|stories|article|guide|food/.test(search)) keys.add("blogs");
  if (plan || /reach|road|drive|route|car |transport|कसे/.test(search)) keys.add("routes");
  if (plan || /train|station|rail|reach|transport|tutari|shatabdi|express|कसे/.test(search)) keys.add("trains");
  if (!keys.size || plan || /beach|temple|destination|places|waterfall|reach|food|scuba|nearby|season|train/.test(search)) keys.add("destinations");
  const facts:string[]=[];
  if (/offer|discount|coupon|promo|सवलत/.test(search)) {
    const offers=await Promise.all(["coupons","productCoupons"].map(async source=>{
      const snapshot=await adminDb.collection(source).where("isActive","==",true)
        .where("showOnWidget","==",true).select("code","type","label","description","minAmount","expiresAt","usageLimit","usedCount")
        .limit(15).get().catch(()=>null);
      return (snapshot?.docs || []).map(doc=>doc.data()).filter(d=>{
        const expiry=d.expiresAt?.toDate?.() ?? new Date(d.expiresAt);
        return (!d.expiresAt || expiry.getTime()>Date.now()) &&
          (d.usageLimit==null || Number(d.usedCount||0)<d.usageLimit) &&
          (source==="productCoupons" || ["trek","all"].includes(d.type));
      }).slice(0,2).map(d=>JSON.stringify({for:source==="coupons"?"treks":"products",code:d.code,label:d.label,minAmount:d.minAmount,description:d.description}).slice(0,240));
    }));
    facts.push(...offers.flat());
  }
  const links = new Set(["/treks","/destinations","/products","/blogs","/listings","/map","/trip-planner","/terms","/contact","/ferry"]);
  if(exhausted) keys.delete("treks");
  const current=terms(q), past=terms(context===q?"":previous);
  const groups=await Promise.all([...keys].map(async key=>{
    const all=await rows(key);
    const data=key==="treks" && selectedTrek ? all.filter(t=>t.slug===selectedTrek) : all;
    const fort=q.match(/\b([a-z]{4,}) fort\b/)?.[1];
    if(key==="trains") return data.map(t=>trainFacts(t,search)).filter(Boolean)
      .sort((a,b)=>b!.stops.length-a!.stops.length).slice(0,2).map(t=>"Scheduled train "+JSON.stringify(t));
    return data.map(d=>{
      const title=normalize([d.slug,d.name,d.title,d.to].join(" "));
      if(fort && /history|built|historical/.test(q) && !title.includes(fort)) return {d,rank:0};
      const more=normalize([d.region,d.category,d.difficulty,d.baseVillage,d.from,d.address,d.amenities,d.tags].join(" "));
      const score=(w:string)=>title.includes(w)?6:more.includes(w)?2:0;
      const rank=current.reduce((n,w)=>n+score(w),0)+past.reduce((n,w)=>n+score(w)*0.4,0)
        +(key==="treks" && /\b(hard|tough|challenging|difficult)\b/.test(q) && /^(hard|tough|challenging|difficult)$/i.test(d.difficulty)?10:0)
        +(key==="treks" && /trek|hike|climb/.test(q)?1:0)
        +(key==="listings" && /stay|room|hotel/.test(q) && /homestay|hotel/.test(d.category)?1:0)
        +(key==="products" && /product|shop/.test(q)?1:0)
        +(page && d.slug===page[2]?4:0);
      return {d,rank};
    }).filter(({d,rank})=>rank>0 && (key==="routes" || /^[\p{L}\p{M}\d_-]+$/u.test(d.slug||"")))
      .sort((a,b)=>b.rank-a.rank).slice(0,key==="treks" && /\b(three|3)\b/.test(q)?3:2).map(({d})=>{
        const url=key==="routes"?"":"/"+key+"/"+encodeURIComponent(d.slug);
        if(url) links.add(url);
        const detail=key==="blogs" ? {title:d.title,excerpt:d.excerpt,content:String(d.content||"").slice(0,500)} :
          key==="treks" ? {name:d.name,difficulty:d.difficulty,region:d.region,duration:d.duration,
            baseVillage:d.baseVillage,highlights:d.highlights,price:d.price,bookingStatus:d.bookingStatus,
            isBookable:d.isBookable,scheduledDate:d.scheduledDate,...d} : d;
        return key+" "+url+" "+JSON.stringify(detail).slice(0,650);
      });
  }));
  if (path==="/ferry" || /ferry|boat|ro ro|jetty|mandwa/.test(search)) {
    const ferries=KONKAN_FERRY_ROUTES.filter(f=>terms(search).some(w=>normalize(f.name+" "+f.fromPort.name+" "+f.toPort.name).includes(w)));
    for(const f of ferries.slice(0,2)) facts.push("Ferry /ferry "+JSON.stringify({name:f.name,first:f.firstFerry,last:f.lastFerry,frequency:f.frequencyText,fares:f.fares}));
  }
  for(const g of groups) if(g.length) facts.push(g[0]);
  for(const g of groups) if(g[2]) facts.push(g[2]);
  for(const g of groups) if(g[1]) facts.push(g[1]);
  if (/refund|cancel|policy|terms/.test(search)) facts.unshift("/terms Trek refund eligibility depends on notice and non-refundable commitments. Approved refunds take 5–7 business days. Organizer cancellation allows full refund or transfer.");
  if (/support|contact|whatsapp|enquir/.test(search)) facts.unshift("/contact "+SUPPORT_EMAIL+" WhatsApp "+WHATSAPP_NUMBER);
  const focus=terms(selectedTrek || q);
  const referenceOnly=/\b(train|ferry|hotel|price|booking|refund|order|coupon|product|stay)\b/.test(q);
  const notes=(await rows("mitra_knowledge")).filter(n=>!referenceOnly && Array.isArray(n.tags) &&
    /^https:\/\/(maharashtratourism\.gov\.in|indiahikes\.com|sindhudurg\.nic\.in)\/[\w/-]+$/.test(n.source))
    .map(n=>({n,score:n.tags.filter((tag:string)=>focus.includes(tag) && (!["hard","difficult"].includes(tag) || exhausted)).length}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,2);
  for(const {n} of notes){
    links.add(n.source);
    facts.unshift("External background "+n.source+" "+String(n.summary).slice(0,400));
  }
  if(!referenceOnly && !plan && !selectedTrek && (!facts.length || exhausted || /\b(internet|web|wikipedia)\b/.test(q))){
    const result=await travelReference(question,current);
    if(result){
      links.add(result.url);
      facts.push("External Wikipedia background "+result.url+" "+result.extract);
    }
  }
  return {facts:facts.join("\n").slice(0,4200),links};
}
