import {KONKAN_MAP_SPOTS} from "@/data/konkanMapLocations";
export function nearbyDistances(lat:number,lng:number) {
  const rad=Math.PI/180;
  const distances=new Map<string,number>();
  for(const spot of KONKAN_MAP_SPOTS){
    if(spot.type!=="destination")continue;
    const a=Math.sin((spot.lat-lat)*rad/2)**2 +
      Math.cos(lat*rad)*Math.cos(spot.lat*rad)*Math.sin((spot.lng-lng)*rad/2)**2;
    distances.set(spot.slug,12742*Math.asin(Math.min(1,Math.sqrt(a))));
  }
  return distances;
}
