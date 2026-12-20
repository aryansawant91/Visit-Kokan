import {localPlaces} from "@/lib/tripPlaces";
import {adminDb} from "@/lib/firebaseAdmin";
import {forecastDays,weatherNotice} from "@/lib/travelForecast";
import {indiaDate} from "@/lib/travel";
import {visibleOffer,type Offer} from "@/lib/services";

export async function areaContext(question:string,near:string|undefined,page:string){
  const ask=question.toLowerCase();
  const services=/\b(guides?|tours?|taxis?|cabs?|restaurants?|services?|boats?|watersports?|scuba|nearby)\b|जवळ|पास/i.test(ask);
  const weather=/\b(rain\w*|forecast|weather|storms?|monsoon)\b|बारिश|पाऊस|हवामान|मौसम/i.test(ask);
  if(!near && !services && !weather)return "";
  const place=[...localPlaces].sort((a,b)=>b.name.length-a.name.length).find(p=>{
    const name=p.name.toLowerCase();
    return ask.includes(name) || ask.includes(p.id.replaceAll("-"," ")) ||
      (name.endsWith(" beach") && ask.includes(name.slice(0,-6)));
  }) ||
    localPlaces.find(p=>p.id===near) || localPlaces.find(p=>page==="/destinations/"+p.id);
  const info:string[]=[];
  if(place){
    info.push("Approximate area "+place.name);
    if(near || weather){
      try{
        const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+place.lat+"&longitude="+place.lng+"&current=weather_code&daily=weather_code,precipitation_probability_max&forecast_days=3&timezone=Asia%2FKolkata",
          {signal:AbortSignal.timeout(3500),next:{revalidate:900}});
        const data=await r.json();
        const days=forecastDays(data.daily);
        info.push("Open-Meteo forecast. Credit Open-Meteo. "+(weatherNotice(data.current.weather_code,days)||"")+JSON.stringify(days));
      }catch{info.push("Forecast unavailable")}
    }
  }
  if(services || near){
    info.push("Service directory [Local services](/services). Confirm availability directly.");
    const docs=await adminDb.collection("local_services").where("status","==","approved").limit(60).get().catch(()=>null);
    const names=[place?.name.split(" ")[0],...["raigad","ratnagiri","sindhudurg"].filter(d=>ask.includes(d))].filter((n):n is string=>!!n&&n.length>=4);
    for(const d of docs?.docs||[]){
      const o=d.data() as Offer;
      if(visibleOffer(o,indiaDate()) && (names.some(n=>(o.region+" "+o.detail+" "+o.title).toLowerCase().includes(n.toLowerCase())) || ask.includes(o.region.toLowerCase()))){
        info.push(o.category+" · "+o.title+" · "+o.region+(o.featured?" (sponsored)":""));
        if(info.length>=6)break;
      }
    }
  }
  return info.join("\n");
}
