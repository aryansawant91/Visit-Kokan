import {KONKAN_MAP_SPOTS} from "@/data/konkanMapLocations";
import {COMMON_START_HUBS} from "@/data/startHubs";

export type Place={id:string;name:string;lat:number;lng:number;note?:string;trek?:boolean};
export const placePath=(places:Place[])=>"/map?places="+places.map(p=>encodeURIComponent(p.id)).join(",");
const destinations:Place[]=KONKAN_MAP_SPOTS.filter(p=>p.type==="destination")
  .map(({slug,name,lat,lng})=>({id:slug,name,lat,lng}));

// Additional public guides. Town pins and shared guide landmarks are labelled explicitly.
export const localPlaces:Place[]=[
  ...destinations,
  ...COMMON_START_HUBS.map(({id,name,lat,lng})=>({id,name,lat,lng,note:"City meeting point"})),
  // https://mapcarta.com/W621080475
  {id:"mithmumbari-beach",name:"Mithmumbari Beach",lat:16.35269,lng:73.38812},
  // https://www.netfishmpeda.org/publications/pdf/monthly-reports/2023/NETFISH-Monthly-Report-December-2023.pdf#page=25
  {id:"devgad-harbour",name:"Devgad Harbour",lat:16.381075,lng:73.375323,note:"Harbour area"},
  // https://mapcarta.com/35567316
  {id:"devgad-fort",name:"Devgad Fort",lat:16.38875,lng:73.37202,note:"Lighthouse at the fort"},
  // https://geographic.org/streetview/india/maharashtra/konkan/sindhudurg.html
  {id:"devgad",name:"Devgad",lat:16.37512,lng:73.38455,note:"Town centre"},
  {id:"vijaydurg",name:"Vijaydurg",lat:16.559,lng:73.333,note:"Vijaydurg Fort"},
  {id:"korlai-revdanda",name:"Korlai & Revdanda",lat:18.5348,lng:72.9069,note:"Korlai Fort · Add Revdanda as a second stop"},
  // https://mapcarta.com/15010662
  {id:"velas",name:"Velas",lat:17.96087,lng:73.03452,note:"Village centre"},
  // https://mapcarta.com/37708286
  {id:"mandangad",name:"Mandangad",lat:17.9888,lng:73.2583,note:"Town centre"},
  // https://geographic.org/streetview/india/maharashtra/konkan/ratnagiri.html
  {id:"malgund",name:"Malgund",lat:17.165707,lng:73.266856,note:"Village centre"},
  // https://www.searchspot.ai/places/bhandarpule-beach-india
  {id:"bhandarpule-beach",name:"Bhandarpule Beach",lat:17.1235,lng:73.27122},
  // https://mapcarta.com/N5999709090
  {id:"chiplun-parshuram",name:"Parshuram Temple, Chiplun",lat:17.55802,lng:73.50208,note:"Parshuram village · Approximate area, not the temple entrance"},
];

let pending:Promise<Place[]>|undefined;
export function tripPlaces(){
  if(!pending) pending=fetch("/api/treks?map=1",{signal:AbortSignal.timeout(9000)})
    .then(async res=>{
      if(!res.ok)throw Error("Trek map unavailable");
      const treks:Place[]=await res.json();
      return [...localPlaces,...treks];
    }).catch(()=>{pending=undefined;return localPlaces});
  return pending;
}
const clean=(value:string)=>value.toLowerCase().replace(/\balibag\b/g,"alibaug")
  .replace(/[^\p{L}\p{M}0-9]+/gu," ").trim();

export function matchStops(stops:{place:string;mapsQuery?:string}[],places:Place[]){
  const matches:Place[]=[];
  for(const stop of stops){
    const names=[clean(stop.place),clean(stop.mapsQuery||"").replace(/ maharashtra( india)?$/,"")];
    const place=places.find(p=>names.includes(clean(p.name)) || names.includes(clean(p.id))) ||
      places.find(p=>!p.id.includes("~") && names.includes(clean(p.name.split("(")[0]))) ||
      places.find(p=>!p.trek && p.name.includes(" & ") && names.includes(clean(p.name.split(" & ")[0])));
    if(place && matches.at(-1)?.id!==place.id)matches.push(place);
  }
  return matches;
}
export function googleTrip(places:Place[]){
  const points=places.map(p=>p.lat+","+p.lng);
  if(points.length===1)return "https://www.google.com/maps/search/?api=1&query="+points[0];
  const query=new URLSearchParams({api:"1",origin:points[0],destination:points[points.length-1],travelmode:"driving"});
  if(points.length>2)query.set("waypoints",points.slice(1,-1).join("|"));
  return "https://www.google.com/maps/dir/?"+query;
}
