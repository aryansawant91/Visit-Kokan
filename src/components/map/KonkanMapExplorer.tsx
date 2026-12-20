"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  MapPin,
  Navigation,
  Compass,
  Ship,
  ExternalLink,
  Search,
  X,
  ArrowRight,
  Star,
  Layers,
  Route,
  Info,
  LocateFixed,
  Loader2,
  ChevronDown,
  ChevronRight,
  List,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  KONKAN_MAP_SPOTS,
  KonkanMapSpot,
  MapSpotCategory,
} from "@/data/konkanMapLocations";
import { FALLBACK_DESTINATION_IMAGE } from "@/lib/imageUtils";
import { trackGAEvent } from "@/lib/analytics";
import {localPlaces,Place,placePath,tripPlaces} from "@/lib/tripPlaces";
import JourneyPanel from "./JourneyPanel";

type MapStyleKey = "street" | "satellite" | "terrain" | "osm";

interface MapStyleConfig {
  label: string;
  icon: string;
  description: string;
  style: {url:string; attribution:string; overlay?:string};
}

function buildRasterStyle(tiles:string[], attribution:string, _size:number, overlay?:string[]){
  return {url:tiles[0],attribution,overlay:overlay?.[0]};
}

const MAP_STYLES: Record<MapStyleKey, MapStyleConfig> = {
  street: {
    label: "Travel Map",
    icon: "🗺️",
    description: "Clear highways, coastal towns & beaches",
    style: buildRasterStyle(
      [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      ],
      'Tiles &copy; <a href="https://www.esri.com" target="_blank">Esri</a> &mdash; Source: Esri, HERE, Garmin, OpenStreetMap contributors',
      256
    ),
  },
  satellite: {
    label: "Satellite",
    icon: "🛰️",
    description: "Real aerial imagery with road & city labels",
    style: buildRasterStyle(
      [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      'Tiles &copy; <a href="https://www.esri.com" target="_blank">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics',
      256,
      [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      ]
    ),
  },
  terrain: {
    label: "Terrain",
    icon: "⛰️",
    description: "Topographic elevation for Sahyadri forts & treks",
    style: buildRasterStyle(
      [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      ],
      'Tiles &copy; <a href="https://www.esri.com" target="_blank">Esri</a> &mdash; Esri, HERE, Garmin, USGS, NGA',
      256
    ),
  },
  osm: {
    label: "Classic",
    icon: "🧭",
    description: "Detailed OpenStreetMap street & trail view",
    style: buildRasterStyle(
      ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
      256
    ),
  },
};

// Maritime Ro-Pax Ferry Crossings GeoJSON (drawn directly on the map)
const FERRY_ROUTES_GEOJSON: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Mumbai ⇄ Mandwa Ro-Pax" },
      geometry: {
        type: "LineString",
        coordinates: [
          [72.851, 18.953],
          [72.86, 18.88],
          [72.872, 18.805],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Agardanda ⇄ Dighi Ferry" },
      geometry: {
        type: "LineString",
        coordinates: [
          [73.012, 18.288],
          [72.987, 18.268],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Bagmandla ⇄ Bankot Ferry" },
      geometry: {
        type: "LineString",
        coordinates: [
          [73.035, 17.988],
          [73.043, 17.973],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Dabhol ⇄ Dhopave Ferry" },
      geometry: {
        type: "LineString",
        coordinates: [
          [73.175, 17.59],
          [73.18, 17.575],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Jaigad ⇄ Tavsal Ferry" },
      geometry: {
        type: "LineString",
        coordinates: [
          [73.225, 17.302],
          [73.218, 17.326],
        ],
      },
    },
  ],
};

import {COMMON_START_HUBS, type OriginPoint} from "@/data/startHubs";
export {COMMON_START_HUBS, type OriginPoint};

interface RouteLegSummary {
  fromName: string;
  toName: string;
  distanceKm: number;
  durationMinutes: number;
}

interface RouteResult {
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][];
  summary: string;
  legs: RouteLegSummary[];
  isFallback?: boolean;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function totalPathKm(origin: { lat: number; lng: number }, stops: KonkanMapSpot[]): number {
  if (stops.length === 0) return 0;
  let total = haversineKm(origin.lat, origin.lng, stops[0].lat, stops[0].lng);
  for (let i = 0; i < stops.length - 1; i++) {
    total += haversineKm(stops[i].lat, stops[i].lng, stops[i + 1].lat, stops[i + 1].lng);
  }
  return total;
}

function computeBestStopOrder(
  origin: { lat: number; lng: number },
  stops: KonkanMapSpot[]
): {
  orderedStops: KonkanMapSpot[];
  savedKm: number;
  isAlreadyOptimal: boolean;
} {
  if (stops.length <= 1) {
    return { orderedStops: stops, savedKm: 0, isAlreadyOptimal: true };
  }

  const currentKm = totalPathKm(origin, stops);
  const remaining = [...stops];
  const ordered: KonkanMapSpot[] = [];
  let currLat = origin.lat;
  let currLng = origin.lng;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(currLat, currLng, remaining[i].lat, remaining[i].lng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const chosen = remaining.splice(bestIdx, 1)[0];
    ordered.push(chosen);
    currLat = chosen.lat;
    currLng = chosen.lng;
  }

  // 2-opt local refinement for open path from origin
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < ordered.length - 1; i++) {
      for (let j = i + 1; j < ordered.length; j++) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, j + 1).reverse(),
          ...ordered.slice(j + 1),
        ];
        if (totalPathKm(origin, candidate) + 0.5 < totalPathKm(origin, ordered)) {
          ordered.splice(0, ordered.length, ...candidate);
          improved = true;
        }
      }
    }
  }

  const bestKm = totalPathKm(origin, ordered);
  const savedRoadKm = Math.max(0, Math.round((currentKm - bestKm) * 1.3));
  const sameOrder = ordered.every((s, idx) => s.id === stops[idx].id);

  return {
    orderedStops: ordered,
    savedKm: savedRoadKm,
    isAlreadyOptimal: sameOrder || savedRoadKm < 5,
  };
}

// Marker Styling per Category
function getCategoryMarkerStyle(category: MapSpotCategory) {
  switch (category) {
    case "beach":
      return { bg: "#0284c7", emoji: "🏖️", border: "#38bdf8", label: "Beach" };
    case "fort":
      return { bg: "#b45309", emoji: "🏰", border: "#f59e0b", label: "Fort / Trek" };
    case "temple":
      return { bg: "#7e22ce", emoji: "🛕", border: "#c084fc", label: "Temple" };
    case "waterfall":
      return { bg: "#059669", emoji: "💧", border: "#34d399", label: "Waterfall" };
    case "ferry":
      return { bg: "#0f766e", emoji: "🚢", border: "#2dd4bf", label: "Ferry" };
    default:
      return { bg: "#334155", emoji: "📍", border: "#94a3b8", label: "Spot" };
  }
}

export default function KonkanMapExplorer(){
  // This component is loaded client-side only. Resolve public IDs, never coordinates from the URL.
  const [ids]=useState(()=>new URLSearchParams(window.location.search).get("places")?.split(",") || []);
  const [places,setPlaces]=useState(localPlaces);
  const [loaded,setLoaded]=useState(false);
  const [edited,setEdited]=useState<Place[]|null>(null);
  useEffect(()=>{
    if(ids.length)tripPlaces().then(data=>{setPlaces(data);setLoaded(true)});
  },[ids]);
  const initial=useMemo(()=>ids.map(id=>places.find(p=>p.id===id)).filter((p):p is Place=>!!p),[ids,places]);
  if(!ids.length)return <Explorer/>;
  if(ids.length>8 || initial.length!==ids.length)return <div role="status" className="text-center py-20 text-kokan-earth">
    {loaded || ids.length>8?<><p>This map link includes an unavailable place.</p><a className="underline" href="/map">Explore all places</a></>:"Finding your places…"}</div>;
  return <Explorer trip={edited||initial} places={places} update={next=>{
    setEdited(next);
    window.history.replaceState(window.history.state,"",placePath(next));
  }}/>;
}

function Explorer({trip,places,update}:{trip?:Place[];places?:Place[];update?:(next:Place[])=>void}){
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const userGpsMarkerRef = useRef<L.CircleMarker | null>(null);
  const [tileStatus,setTileStatus]=useState<"loading"|"ready"|"failed">("loading");
  const [retry,setRetry]=useState(0);
  const [mobileList,setMobileList]=useState(false);
  const [locationError,setLocationError]=useState("");

  // View Mode: Explore spots vs Directions / Routing
  const [tab, setActiveTab] = useState<"explore" | "directions">("explore");
  const activeTab=trip?(trip.length===1?"explore":"directions"):tab;
  const [activeStyle, setActiveStyle] = useState<MapStyleKey>("street");

  // Desktop Sidebar State
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);

  // Filters (Explore Mode)
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSpot, setSelectedSpot] = useState<KonkanMapSpot | null>(null);
  const [failedPreviewImages, setFailedPreviewImages] = useState<Record<string, boolean>>({});

  // Directions Mode State (Multi-stop & Best Route support)
  const [startPoint, setStartPoint] = useState<OriginPoint>(COMMON_START_HUBS[0]);
  const [routeStops, setRouteStops] = useState<KonkanMapSpot[]>([KONKAN_MAP_SPOTS[0]]);
  const drive=useMemo(()=>trip || [{name:startPoint.shortName,lat:startPoint.lat,lng:startPoint.lng},...routeStops],[trip,startPoint,routeStops]);
  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false);
  const [isRouting, setIsRouting] = useState<boolean>(false);
  const [routeOptions, setRouteOptions] = useState<RouteResult[]>([]);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState<number>(0);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [showDirectionsDrawer, setShowDirectionsDrawer] = useState<boolean>(true);

  const routeResult = routeOptions[selectedRouteIdx] ?? null;

  const bestOrderSuggestion = useMemo(
    () => computeBestStopOrder(startPoint, routeStops),
    [startPoint, routeStops]
  );

  const [zoom,setZoom]=useState(8);
  const [resetKey,resetView]=useState(0);
  const handleDistrictChange = (district:string) => {
    setSelectedDistrict(district);
    setSelectedSpot(null);
    setMobileList(false);
    resetView(n=>n+1);
  };

  const handleResetView = () => {
    setSelectedDistrict("all");
    setSelectedCategory("all");
    setSearchQuery("");
    setSelectedSpot(null);
    resetView(n=>n+1);
  };

  // Filtered Spots list
  const filteredSpots = useMemo(() => {
    return KONKAN_MAP_SPOTS.filter((spot) => {
      if (selectedCategory !== "all" && spot.category !== selectedCategory) return false;
      if (selectedDistrict !== "all" && spot.district !== selectedDistrict) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          spot.name.toLowerCase().includes(q) ||
          spot.tagline.toLowerCase().includes(q) ||
          spot.district.toLowerCase().includes(q) ||
          spot.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCategory, selectedDistrict, searchQuery]);

  // The map, pins and panels work independently of the remote tile service.
  useEffect(()=>{
    const container=mapContainerRef.current;
    if(!container)return;
    const map=L.map(container,{zoomControl:false,minZoom:5,maxZoom:18,attributionControl:false})
      .setView([17.3,73.3],8);
    mapInstanceRef.current=map;
    map.on("zoomend",()=>setZoom(map.getZoom()));
    L.control.attribution({prefix:false,position:"bottomleft"}).addTo(map);
    L.control.scale({imperial:false,position:"bottomleft"}).addTo(map);
    L.control.zoom({position:"bottomright"}).addTo(map);
    const observer=new ResizeObserver(()=>map.invalidateSize({pan:true}));
    observer.observe(container);
    return ()=>{
      observer.disconnect();
      map.remove();
      userGpsMarkerRef.current=null;
      mapInstanceRef.current=null;
    };
  },[]);

  // Keep the result set in view, leaving room for search and the bottom navigation.
  useEffect(()=>{
    const map=mapInstanceRef.current;
    if(!map || activeTab!=="explore")return;
    if(trip){
      const {x,y}=map.getSize();
      const offset=window.innerWidth<768?L.point(0,Math.round(y*0.08)):L.point(-Math.min(180,x/5),0);
      map.setView(map.unproject(map.project([trip[0].lat,trip[0].lng],13).add(offset),13),13,{animate:false});
      return;
    }
    if(filteredSpots.length)map.fitBounds(filteredSpots.map(p=>[p.lat,p.lng] as L.LatLngTuple),{
      paddingTopLeft:[36,182],paddingBottomRight:[36,80],animate:false,maxZoom:12
    });
  },[activeTab,filteredSpots,resetKey,trip]);

  useEffect(()=>{
    const map=mapInstanceRef.current;
    if(!map)return;
    setTileStatus("loading");
    const {url,attribution,overlay}=MAP_STYLES[activeStyle].style;
    const layer=L.tileLayer(url,{attribution,maxZoom:18});
    let failures=0;
    let timer=setTimeout(()=>setTileStatus("failed"),9000);
    layer.on("loading",()=>{
      failures=0;
      clearTimeout(timer);
      timer=setTimeout(()=>setTileStatus("failed"),9000);
    });
    layer.on("tileload",()=>setTileStatus("ready"));
    layer.on("tileerror",()=>{failures++});
    layer.on("load",()=>{
      setTileStatus(failures?"failed":"ready");
      clearTimeout(timer);
    });
    layer.addTo(map);
    const labels=overlay?L.tileLayer(overlay,{maxZoom:18}).addTo(map):null;
    return ()=>{
      clearTimeout(timer);
      layer.remove();
      layer.off();
      labels?.remove();
    };
  },[activeStyle,retry]);

  useEffect(()=>{
    const map=mapInstanceRef.current;
    if(trip || !map || activeTab!=="explore" || !["all","ferry"].includes(selectedCategory))return;
    const ferries=L.geoJSON(FERRY_ROUTES_GEOJSON,{interactive:false,style:{color:"#0f766e",weight:2,dashArray:"5 6"}}).addTo(map);
    return ()=>{ferries.remove()};
  },[trip,activeTab,selectedCategory]);

  // Multi-stop helpers
  const [addingStop,setAddingStop]=useState(false);

  const handleRemoveStop = (index: number) => {
    if (routeStops.length <= 1) return;
    setRouteStops((prev) => prev.filter((_, i) => i !== index));
  };

  const handleChangeStop = (index: number, spotId: string) => {
    const found = KONKAN_MAP_SPOTS.find((s) => s.id === spotId);
    if (!found) return;
    setRouteStops((prev) => prev.map((s, i) => (i === index ? found : s)));
  };

  const handleMoveStop = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= routeStops.length) return;
    setRouteStops((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  // ══════════════════════════════════════════════════════════════
  // 3. RENDER SPOT MARKERS ON MAP
  // ══════════════════════════════════════════════════════════════
  const selectSpot=useCallback((spot:KonkanMapSpot)=>{
    setMobileList(false);
    setShowSearchDropdown(false);
    if(activeTab==="directions"){
      setRouteStops(prev=>prev.length>=8 || prev.some(s=>s.id===spot.id)?prev:[...prev,spot]);
      setAddingStop(false);
      return;
    }
    setSelectedSpot(spot);
    const map=mapInstanceRef.current;
    if(!map)return;
    const zoom=Math.max(map.getZoom(),11);
    const {x,y}=map.getSize();
    const offset=x<640?L.point(0,Math.round(y*0.10)):L.point(-Math.min(192,x/5),0);
    map.setView(map.unproject(map.project([spot.lat,spot.lng],zoom).add(offset),zoom),zoom,{animate:false});
  },[activeTab]);

  useEffect(()=>{
    const map=mapInstanceRef.current;
    if(!map)return;
    const pins=L.layerGroup().addTo(map);
    function pin(spot:{lat:number;lng:number;name:string},text:string,color:string,important:boolean,onClick?:()=>void){
      const size=important?38:/^\d+$/.test(text)?36:30;
      const node=document.createElement("span");
      node.textContent=text;
      node.className="grid place-items-center rounded-full border-2 border-white shadow-md font-bold text-white w-full h-full";
      node.style.backgroundColor=color;
      if(/^\d+$/.test(text))node.style.boxShadow="0 0 0 5px #21634435, 0 2px 6px #112f2550";
      const marker=L.marker([spot.lat,spot.lng],{
        icon:L.divIcon({html:node,className:"konkan-pin",iconSize:[size,size]}),
        title:spot.name,alt:spot.name,riseOnHover:true,zIndexOffset:important?1000:0
      }).addTo(pins);
      marker.getElement()?.setAttribute("aria-label",spot.name);
      const showLabel=important && (trip?trip.length===1:activeTab==="explore" || routeStops.length===1);
      const label=document.createElement("span");
      label.textContent=spot.name;
      label.style.cssText="display:block;max-width:210px;overflow:hidden;text-overflow:ellipsis";
      marker.bindTooltip(label,{direction:"top",offset:[0,-size/2],permanent:showLabel});
      if(important && !showLabel)marker.on("click",()=>marker.openTooltip());
      if(onClick){
        marker.on("click",onClick);
        marker.on("keydown",e=>{if(e.originalEvent.key==="Enter")onClick()});
      }
    }
    if(trip){
      trip.forEach((place,i)=>pin(place,String.fromCharCode(65+i),i===0?"#146143":"#be3457",true));
      return ()=>{pins.remove()};
    }
    if(activeTab==="directions")pin(startPoint,"A","#146143",true);
    const spots=activeTab==="explore"?filteredSpots:addingStop?KONKAN_MAP_SPOTS:routeStops;
    // Group nearby pins in screen space so a tap can reveal the individual places.
    const groups:KonkanMapSpot[][]=[];
    for(const spot of spots){
      const point=map.project([spot.lat,spot.lng],zoom);
      const group=activeTab==="explore" && zoom<16 && spot!==selectedSpot && groups.find(([first])=>
        first!==selectedSpot && map.project([first.lat,first.lng],zoom).distanceTo(point)<46);
      if(group)group.push(spot);
      else groups.push([spot]);
    }
    for(const group of groups){
      const spot=group[0];
      if(group.length>1){
        const bounds=L.latLngBounds(group.map(p=>L.latLng(p.lat,p.lng)));
        const name=group.length+" places near "+spot.name+" · Zoom in";
        pin({...spot,name},String(group.length),"#14573e",false,()=>{
          setSelectedSpot(null);
          map.fitBounds(bounds,{paddingTopLeft:[45,175],paddingBottomRight:[45,70],maxZoom:Math.min(zoom+3,16),animate:false});
        });
        continue;
      }
      const idx=activeTab==="directions"?routeStops.findIndex(s=>s.id===spot.id):-1;
      const style=getCategoryMarkerStyle(spot.category);
      pin(spot,idx>=0?String.fromCharCode(66+idx):style.emoji,idx>=0?"#be3457":style.bg,
        idx>=0 || selectedSpot?.id===spot.id,()=>selectSpot(spot));
    }
    return ()=>{pins.remove()};
  },[trip,activeTab,filteredSpots,selectedSpot,routeStops,startPoint,zoom,addingStop,selectSpot]);
  const formatDuration=(mins:number)=>[Math.floor(mins/60)?Math.floor(mins/60)+" h":"",mins%60?mins%60+" min":""].filter(Boolean).join(" ") || "<1 min";

  useEffect(()=>{
    const map=mapInstanceRef.current;
    if(!map || activeTab!=="directions")return;
    const lines=L.layerGroup().addTo(map);
    const bounds=L.latLngBounds(drive.map(p=>L.latLng(p.lat,p.lng)));
    routeOptions.forEach((option,i)=>{
      const points=option.coordinates.map(([lng,lat])=>L.latLng(lat,lng));
      const chosen=i===selectedRouteIdx;
      const line=L.polyline(points,{color:chosen?"#1267cd":"#677885",weight:chosen?6:5,opacity:0.94})
        .addTo(lines).bindTooltip(formatDuration(option.durationMinutes)+" · "+option.distanceKm+" km");
      if(chosen)bounds.extend(line.getBounds());
      line.on("click",()=>setSelectedRouteIdx(i));
    });
    const {x,y}=map.getSize();
    const narrow=window.innerWidth<768;
    const left=!narrow && showDirectionsDrawer?Math.min(435,x*0.53):45;
    const bottom=narrow && showDirectionsDrawer?Math.min(y-155,Math.round(window.innerHeight*0.47)+65):90;
    map.fitBounds(bounds,{paddingTopLeft:[left,100],paddingBottomRight:[50,bottom],maxZoom:14,animate:false});
    return ()=>{lines.remove()};
  },[activeTab,routeOptions,selectedRouteIdx,drive,showDirectionsDrawer]);

  const calculateRoute = useCallback(async (signal:AbortSignal) => {
    if (!startPoint || routeStops.length === 0) return;
    setIsRouting(true);
    setRouteError(null);

    const waypoints=drive;

    try {
      const coordsParam = waypoints.map((w) => `${w.lng},${w.lat}`).join(";");
      const altsParam = drive.length === 2 ? "true" : "false";
      const url = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson&alternatives=${altsParam}`;
      const res = await fetch(url,{signal});
      if (!res.ok) throw new Error("Routing service unavailable");

      const data = await res.json();
      if(signal.aborted)return;
      if (!data.routes || data.routes.length === 0) {
        throw new Error("No driving route found.");
      }

      const parsedOptions: RouteResult[] = data.routes
        .map(
          (route: {
            distance: number;
            duration: number;
            geometry: { coordinates: [number, number][] };
            legs?: { distance: number; duration: number; summary?: string }[];
          }) => {
            const distKm = Math.round((route.distance / 1000) * 10) / 10;
            const durationMins = Math.round(route.duration / 60);
            const legs: RouteLegSummary[] = (route.legs || []).map((leg, idx) => ({
              fromName: waypoints[idx]?.name || `Stop ${idx}`,
              toName: waypoints[idx + 1]?.name || `Stop ${idx + 1}`,
              distanceKm: Math.round((leg.distance / 1000) * 10) / 10,
              durationMinutes: Math.round(leg.duration / 60),
            }));
            return {
              distanceKm: distKm,
              durationMinutes: durationMins,
              coordinates: route.geometry.coordinates,
              summary: route.legs?.[0]?.summary || "Driving route",
              legs,
            };
          }
        )
        .sort((a: RouteResult, b: RouteResult) => a.durationMinutes - b.durationMinutes);

      setRouteOptions(parsedOptions);
      setSelectedRouteIdx(0);
      if (parsedOptions[0]) {
        trackGAEvent("map_route_calculated", {
          origin: drive[0].name,
          destination: drive[drive.length-1].name,
          stops_count: drive.length-1,
          distance_km: parsedOptions[0].distanceKm,
          duration_minutes: parsedOptions[0].durationMinutes,
        });
      }
    } catch {
      if(signal.aborted)return;
      setRouteOptions([]);
      setRouteError("Road estimates are unavailable. Open Google Maps for directions.");
    } finally {
      if(!signal.aborted)setIsRouting(false);
    }
  },[drive,startPoint,routeStops]);

  const handleSelectRouteOption=setSelectedRouteIdx;
  useEffect(()=>{
    setRouteError(null);
    setRouteOptions([]);
    setSelectedRouteIdx(0);
    if(activeTab!=="directions")return;
    const controller=new AbortController();
    setIsRouting(true);
    const request=setTimeout(()=>calculateRoute(controller.signal).finally(()=>clearTimeout(timeout)),300);
    const timeout=setTimeout(()=>{
      controller.abort();
      setIsRouting(false);
      setRouteError("The route is taking too long. You can still open Google Maps.");
    },10000);
    return ()=>{controller.abort();clearTimeout(request);clearTimeout(timeout)};
  },[activeTab,calculateRoute]);

  // Locate User GPS & render pulsing blue dot
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationError("Location is unavailable. Choose a place instead.");
      return;
    }
    setLocationError("");
    setIsLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingUser(false);
        const { longitude, latitude } = pos.coords;

        if (activeTab === "directions") {
          setStartPoint({
            id: "gps-current",
            name: "📍 My Current Location",
            shortName: "Current GPS",
            lng: longitude,
            lat: latitude,
            tag: "Live GPS",
          });
        }

        const map = mapInstanceRef.current;
        if (map) {
          userGpsMarkerRef.current?.remove();
          userGpsMarkerRef.current=L.circleMarker([latitude,longitude],{radius:9,color:"white",fillColor:"#027aca",fillOpacity:1}).addTo(map);
          if(activeTab==="explore")map.setView([latitude,longitude],11);
        }
      },
      () => {
        setIsLocatingUser(false);
        setLocationError("Allow location in your browser or choose a place manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };


  const fuelEstimate = useMemo(() => {
    if (!routeResult) return 0;
    return Math.round((routeResult.distanceKm / 14) * 104);
  }, [routeResult]);

  // Smart Ro-Pax Ferry Alert across all stops
  const ferryAdvantage = useMemo(() => {
    if (routeStops.length === 0 || !startPoint) return null;
    const isMumbaiOrigin =
      startPoint.id.includes("mumbai") ||
      (startPoint.lat > 18.9 && startPoint.lng < 73.1);

    if (isMumbaiOrigin && routeStops.some((s) => s.district === "Raigad")) {
      return {
        title: "Mandwa Ro-Pax Ferry Shortcut",
        text: "Taking a car? Check the Mumbai–Mandwa ferry before you set off.",
        link: "/ferry#mandwa-bhauchadhakka",
      };
    }

    if (
      routeStops.some(
        (s) =>
          s.name.includes("Guhagar") ||
          s.name.includes("Jaigad") ||
          s.name.includes("Ganpatipule")
      )
    ) {
      return {
        title: "Jaigad & Dabhol Ferry Route",
        text: "Check the coastal ferry timetable before choosing your route.",
        link: "/ferry#jaigad-tavsal",
      };
    }

    return null;
  }, [routeStops, startPoint]);

  const categories: { id: string; label: string; icon: string }[] = [
    { id: "all", label: "All", icon: "✨" },
    { id: "beach", label: "Beaches", icon: "🏖️" },
    { id: "fort", label: "Forts & Treks", icon: "🏰" },
    { id: "temple", label: "Temples", icon: "🛕" },
    { id: "ferry", label: "Ferry Crossings", icon: "🚢" },
    { id: "waterfall", label: "Waterfalls", icon: "💧" },
  ];

  const getSpotImage = (spot: KonkanMapSpot) => {
    if (failedPreviewImages[spot.id]) return FALLBACK_DESTINATION_IMAGE;
    return spot.image || FALLBACK_DESTINATION_IMAGE;
  };

  return (
    <div className="relative isolate w-full h-[calc(100dvh-120px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-64px)] min-h-[370px] flex overflow-hidden bg-[#e5ebe3] font-sans">
      {/* ══════════════════════════════════════════════════════════════
          LEFT EXPLORER SIDEBAR (Desktop / Laptop Only)
         ══════════════════════════════════════════════════════════════ */}
      {!trip && activeTab === "explore" && (
        <aside
          className={`flex-col bg-white border-r border-[#cadbc7] z-[110] lg:z-30 shadow-lg min-h-0 ${mobileList?"absolute inset-0 flex lg:static":"hidden lg:flex"} ${showSidebar?"lg:w-[330px] xl:w-[360px]":"lg:hidden"}`}
        >
          {/* Sidebar Header */}
          <div className="p-4 border-b border-[#e2ede0] bg-[#f7faf6] space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-black text-[#0f2416] flex items-center gap-1.5">
                  <MapPin size={16} className="text-emerald-700" />
                  <span>Explore Konkan</span>
                </h1>
                <p className="text-[11px] text-[#526b58] font-medium">
                  {filteredSpots.length} places · Tap a number to zoom in
                </p>
              </div>
              <button className="lg:hidden rounded-full px-3 py-2 bg-[#2d6a4f] text-white text-xs font-semibold" onClick={()=>setMobileList(false)}>Map</button>
              <button
                type="button"
                onClick={handleResetView}
                className="p-1.5 rounded-xl bg-white hover:bg-[#edf3eb] border border-[#d6e2d4] text-[#2D6A4F] transition-colors cursor-pointer"
                title="Reset Map & Filters"
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {/* District Selector */}
            <div className="grid grid-cols-4 gap-1 bg-[#e8f0e6] p-1 rounded-xl">
              {(["all", "Raigad", "Ratnagiri", "Sindhudurg"] as const).map((dist) => (
                <button
                  key={dist}
                  type="button"
                  onClick={() => handleDistrictChange(dist)}
                  className={`py-1.5 px-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer truncate ${
                    selectedDistrict === dist
                      ? "bg-[#113822] text-white shadow-xs"
                      : "text-[#334637] hover:bg-white/60"
                  }`}
                >
                  {dist === "all" ? "All" : dist}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Spots List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#fafcf9]">
            {filteredSpots.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-bold text-gray-700">No spots match your search</p>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="px-3 py-1.5 bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Show All Spots
                </button>
              </div>
            ) : (
              filteredSpots.map((spot) => {
                const isSelected = selectedSpot?.id === spot.id;
                const catStyle = getCategoryMarkerStyle(spot.category);
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => selectSpot(spot)}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-all flex gap-3 items-start cursor-pointer ${
                      isSelected
                        ? "bg-emerald-50/90 border-emerald-500 shadow-md ring-1 ring-emerald-500/30"
                        : "bg-white hover:bg-[#f2f7f1] border-[#e0e9df] shadow-2xs"
                    }`}
                  >
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getSpotImage(spot)}
                        alt={spot.name}
                        loading="lazy"
                        onError={() =>
                          setFailedPreviewImages((prev) => ({ ...prev, [spot.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] leading-none">
                        {catStyle.emoji}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="text-xs font-black text-[#0f2416] truncate">
                          {spot.name}
                        </h3>
                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md shrink-0">
                          <Star size={10} className="fill-amber-400 text-amber-400" />
                          {spot.rating}
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-[#2D6A4F] mt-0.5">
                        {spot.district} · {catStyle.label}
                      </p>
                      <p className="text-[11px] text-gray-600 line-clamp-2 mt-1 leading-snug">
                        {spot.tagline}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MAIN MAP VIEWPORT AREA
         ══════════════════════════════════════════════════════════════ */}
      <div className="relative min-w-0 flex-1 h-full overflow-hidden">
        <div className="absolute top-3 inset-x-3 md:inset-x-4 z-[90] space-y-2 pointer-events-none">
          <div className="flex items-center justify-between gap-1 pr-11 md:pr-0">
            <div className="flex items-center p-1 rounded-2xl bg-white shadow-md text-xs sm:text-sm font-semibold pointer-events-auto">
              {trip?<a href="/map" className="px-3 py-2 flex gap-1 items-center text-[#235c44]"><Compass size={16}/>Explore all</a>:(["explore","directions"] as const).map(tab=>(
                <button key={tab} type="button" aria-pressed={activeTab===tab}
                  onClick={()=>{
                    if(tab==="directions"){
                      if(selectedSpot)setRouteStops([selectedSpot]);
                      setSelectedSpot(null);
                      setShowDirectionsDrawer(true);
                    }
                    setAddingStop(false);
                    setShowSearchDropdown(false);
                    setActiveTab(tab);
                  }}
                  className={`rounded-xl flex items-center justify-center gap-1.5 min-h-9 px-2.5 sm:px-4 ${activeTab===tab?"bg-[#235c44] text-white":"text-[#214633] hover:bg-emerald-50"}`}>
                  {tab==="explore"?<><Compass size={16} className="hidden min-[370px]:block"/>Explore</>:<><Route size={16} className="hidden min-[370px]:block"/>Directions</>}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 pointer-events-auto">
              <label className="relative rounded-xl bg-white text-[#24543d] flex items-center justify-center gap-1.5 shadow-md h-10 w-10 sm:w-auto sm:px-3 text-xs font-semibold focus-within:ring-2 ring-emerald-700">
                <Layers size={17}/><span className="hidden sm:inline">{MAP_STYLES[activeStyle].label}</span>
                <ChevronDown size={13} className="hidden sm:block"/>
                <select aria-label="Map style" title="Map style" className="absolute inset-0 w-full opacity-0 cursor-pointer"
                  value={activeStyle} onChange={e=>setActiveStyle(e.target.value as MapStyleKey)}>
                  {Object.entries(MAP_STYLES).map(([key,s])=><option key={key} value={key}>{s.label}</option>)}
                </select>
              </label>
              {!trip && <button onClick={handleLocateMe} disabled={isLocatingUser} title="Use my location" aria-label="Use my location"
                className="grid place-items-center w-10 h-10 rounded-xl bg-white text-[#235c44] shadow-md">
                {isLocatingUser?<Loader2 size={17} className="animate-spin"/>:<LocateFixed size={18}/>}
              </button>}
            </div>
          </div>

          {/* ── MODE A: EXPLORE SUB-BAR (Search & Category Chips) ── */}
          {!trip && activeTab === "explore" && (
            <div className="space-y-2 pointer-events-auto">
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1 max-w-md">
                  <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-white/60 p-1 flex items-center">
                    <Search className="w-4 h-4 text-emerald-800 ml-2.5 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => setShowSearchDropdown(true)}
                      onChange={(e) => {
                        setSelectedSpot(null);
                        setSearchQuery(e.target.value);
                        setShowSearchDropdown(true);
                      }}
                      aria-label="Search the map" placeholder="Search places on the map"
                      onKeyDown={e=>{
                        if(e.key==="Escape")setShowSearchDropdown(false);
                        if(e.key==="Enter" && filteredSpots.length){selectSpot(filteredSpots[0]);e.currentTarget.blur()}
                      }}
                      className="w-full min-w-0 pl-2 pr-1 py-1.5 bg-transparent text-base sm:text-sm text-gray-800 outline-none placeholder:text-gray-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setShowSearchDropdown(false);
                        }}
                        className="p-1 rounded-full hover:bg-gray-200 text-gray-500 mr-1 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {/* Instant Search Autocomplete Dropdown */}
                  {showSearchDropdown && searchQuery.trim().length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-2xl border border-[#cadbc7] max-h-64 overflow-y-auto z-[120] divide-y divide-gray-100">
                      {filteredSpots.length === 0 ? (
                        <div className="p-3 text-xs text-gray-500 text-center">
                          No Konkan spots found for &ldquo;{searchQuery}&rdquo;
                        </div>
                      ) : (
                        filteredSpots.slice(0, 8).map((spot) => {
                          const cat = getCategoryMarkerStyle(spot.category);
                          return (
                            <button
                              key={spot.id}
                              type="button"
                              onClick={() => selectSpot(spot)}
                              className="w-full px-3.5 py-2.5 text-left hover:bg-[#edf3eb] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-base shrink-0">{cat.emoji}</span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#0f2416] truncate">
                                    {spot.name}
                                  </p>
                                  <p className="text-[10px] text-[#526b58]">
                                    {spot.district} · {cat.label}
                                  </p>
                                </div>
                              </div>
                              <ChevronRight size={14} className="text-gray-400 shrink-0" />
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                <button type="button" onClick={()=>window.innerWidth<1024?setMobileList(true):setShowSidebar(!showSidebar)}
                  className="flex items-center justify-center bg-white rounded-xl gap-1.5 px-3 h-10 shadow-md font-semibold text-[#22543e] text-xs">
                  <List size={16}/><span className="lg:hidden">List</span><span className="hidden lg:inline">{showSidebar?"Hide list":"Show list"}</span>
                </button>
              </div>

              {/* Category Pills Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto map-categories pb-1">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selectedCategory===c.id}
                    onClick={()=>{setSelectedSpot(null);setSelectedCategory(c.id);setShowSearchDropdown(false)}}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shadow-md backdrop-blur-md cursor-pointer ${
                      selectedCategory === c.id
                        ? "bg-emerald-700 text-white border border-emerald-400"
                        : "bg-white/95 text-gray-800 hover:bg-white border border-gray-200"
                    }`}
                  >
                    <span>{c.icon}</span>
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {(locationError || tileStatus!=="ready") &&
            <div role="status" className="w-fit max-w-full flex items-center gap-2 rounded-xl px-3 py-2 bg-white shadow-md text-xs text-[#173e2e] pointer-events-auto">
              {locationError?<>{locationError}<button onClick={()=>setLocationError("")} aria-label="Dismiss"><X size={16}/></button></>:
              tileStatus==="failed"?<>Map incomplete.
                <button className="font-bold underline" onClick={()=>setRetry(n=>n+1)}>Retry</button>
                <button className="font-bold underline" onClick={()=>setActiveStyle(activeStyle==="osm"?"street":"osm")}>Switch map</button>
              </>:<><Loader2 size={14} className="animate-spin"/>Loading map…</>}
            </div>}
        </div>
        <div ref={mapContainerRef} aria-label="Konkan travel map" className="konkan-map relative isolate w-full h-full z-0"/>
        {!trip && activeTab==="explore" && zoom<=8 && !selectedSpot && filteredSpots.length>10 && tileStatus==="ready" && (
          <div className="absolute bottom-12 inset-x-0 flex justify-center pointer-events-none lg:hidden">
            <span className="rounded-full shadow bg-white/95 text-[#184634] text-xs font-semibold px-3 py-2">Tap a number to see places</span>
          </div>
        )}
        <style>{`
          .map-categories {scrollbar-width:none}
          .map-categories::-webkit-scrollbar {display:none}
          .konkan-map .leaflet-bottom.leaflet-right {bottom: 84px}
          .konkan-map .leaflet-control-attribution {max-width: min(70vw,460px); font-size:10px}
          .konkan-map .konkan-pin:focus-visible {outline:3px solid #173e2e; border-radius:50%}
          .konkan-map .leaflet-tooltip {border:0; border-radius:10px; font-weight:600; padding:4px 9px}
          @media(max-width:767px){ .konkan-map .leaflet-control-zoom {display:none} }
        `}</style>

        {/* ── 3. MODE B: GOOGLE MAPS-STYLE DIRECTIONS DRAWER ── */}
        {trip && places && update && <JourneyPanel stops={trip} places={places} update={update} expanded={showDirectionsDrawer}
          toggle={()=>setShowDirectionsDrawer(v=>!v)}
          summary={isRouting?"Finding a driving route…":routeError || (routeResult?routeResult.distanceKm+" km · "+formatDuration(routeResult.durationMinutes)+" drive":"")}/>}
        {!trip && activeTab === "directions" && (
          <div className="absolute bottom-10 inset-x-2 md:bottom-auto md:inset-x-auto md:left-4 md:top-28 z-[80] md:w-[365px] pointer-events-auto">
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col max-h-[47dvh] md:max-h-[calc(100dvh-210px)]">
              <button type="button" aria-expanded={showDirectionsDrawer} aria-label="Toggle route details"
                onClick={()=>setShowDirectionsDrawer(!showDirectionsDrawer)}
                className="shrink-0 bg-[#16432f] text-left text-white py-3 px-4 flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <Route size={18} className="shrink-0 text-emerald-200"/>
                  <span className="font-semibold text-sm truncate">
                    {showDirectionsDrawer?"Plan your drive":startPoint.shortName+" → "+routeStops[routeStops.length-1].name}
                    {!showDirectionsDrawer && routeResult?" · "+formatDuration(routeResult.durationMinutes):""}
                  </span>
                </span>
                <ChevronDown size={18} className={showDirectionsDrawer?"rotate-180":""}/>
              </button>

              {/* Collapsible Inputs & Summary */}
              {showDirectionsDrawer && (
                <>
                <div className="min-h-0 p-3 space-y-3 overflow-y-auto overscroll-contain">
                  <div className="space-y-2 relative">
                    {/* Origin Point A */}
                    <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-2 focus-within:border-emerald-600 focus-within:bg-white transition-all">
                      <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                        A
                      </span>
                      <div className="flex-1 min-w-0">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                          From
                        </label>
                        <select
                          aria-label="From"
                          value={startPoint.id}
                          onChange={(e) => {
                            const found = COMMON_START_HUBS.find((h) => h.id === e.target.value);
                            if (found) setStartPoint(found);
                          }}
                          className="w-full bg-transparent font-bold text-xs text-gray-900 outline-none truncate cursor-pointer"
                        >
                          {startPoint.id === "gps-current" && (
                            <option value="gps-current">📍 My Current Location (GPS)</option>
                          )}
                          {COMMON_START_HUBS.map((hub) => (
                            <option key={hub.id} value={hub.id}>
                              {hub.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={handleLocateMe}
                        disabled={isLocatingUser}
                        className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors shrink-0 cursor-pointer"
                        title="Use My GPS"
                      >
                        {isLocatingUser ? (
                          <Loader2 size={15} className="animate-spin text-emerald-700" />
                        ) : (
                          <LocateFixed size={15} />
                        )}
                      </button>
                    </div>

                    {/* Multi-Stop Destinations: B, C, D... */}
                    {routeStops.map((stop, idx) => {
                      const stopLetter = String.fromCharCode(66 + idx);
                      return (
                        <div
                          key={`${stop.id}-${idx}`}
                          className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-2 focus-within:border-emerald-600 focus-within:bg-white transition-all"
                        >
                          <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                            {stopLetter}
                          </span>
                          <div className="flex-1 min-w-0">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                              {idx===routeStops.length-1?"To":"Stop "+(idx+1)}
                            </label>
                            <select
                              aria-label={idx===routeStops.length-1?"To":"Stop "+(idx+1)}
                              value={stop.id}
                              onChange={(e) => handleChangeStop(idx, e.target.value)}
                              className="w-full bg-transparent font-bold text-xs text-gray-900 outline-none truncate cursor-pointer"
                            >
                              {KONKAN_MAP_SPOTS.map((s) => (
                                <option key={s.id} value={s.id} disabled={routeStops.some((other,i)=>i!==idx && other.id===s.id)}>
                                  {s.name} ({s.district})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Reorder & Remove Controls */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {routeStops.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleMoveStop(idx, "up")}
                                  disabled={idx === 0}
                                  className="p-1 rounded-lg hover:bg-gray-200 disabled:opacity-30 text-gray-600 cursor-pointer"
                                  title="Move Up"
                                >
                                  <ArrowUp size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveStop(idx, "down")}
                                  disabled={idx === routeStops.length - 1}
                                  className="p-1 rounded-lg hover:bg-gray-200 disabled:opacity-30 text-gray-600 cursor-pointer"
                                  title="Move Down"
                                >
                                  <ArrowDown size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveStop(idx)}
                                  className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  title="Remove Stop"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    {addingStop && <select autoFocus aria-label="Choose another stop" className="min-w-0 flex-1 text-sm rounded-xl p-2 border" value="" onChange={e=>{
                      const choice=KONKAN_MAP_SPOTS.find(s=>s.id===e.target.value);
                      if(choice)selectSpot(choice);
                    }}>
                    <option disabled value="">Choose a place</option>
                    {KONKAN_MAP_SPOTS.filter(s=>!routeStops.some(stop=>stop.id===s.id)).map(s=><option value={s.id} key={s.id}>{s.name}</option>)}
                    </select>}
                    <button onClick={()=>setAddingStop(!addingStop)} disabled={routeStops.length>=8}
                      className="rounded-full flex gap-1 items-center px-3 py-2 text-xs font-semibold bg-emerald-50 text-emerald-900">
                      {addingStop?<><X size={14}/>Cancel</>:<><Plus size={14}/>Add stop</>}
                    </button>
                  </div>

                  {/* Multi-Stop Best Order Optimizer Banner */}
                  {routeStops.length>=2 && !bestOrderSuggestion.isAlreadyOptimal && (
                    <div
                      className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 ${
                        bestOrderSuggestion.isAlreadyOptimal
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                          : "bg-amber-50 border-amber-300 text-amber-950"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles size={16} className="text-amber-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-black leading-tight">
                            Try a shorter stop order
                          </p>
                          <p className="text-[10px] opacity-80">Based on straight-line distances
                          </p>
                        </div>
                      </div>

                      {!bestOrderSuggestion.isAlreadyOptimal && (
                        <button
                          type="button"
                          onClick={() => setRouteStops(bestOrderSuggestion.orderedStops)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shrink-0 shadow-xs transition-colors cursor-pointer"
                        >
                          Reorder
                        </button>
                      )}
                    </div>
                  )}


                  {isRouting && (
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-center gap-2 text-emerald-900 text-xs font-bold">
                      <Loader2 size={16} className="animate-spin text-emerald-600" />
                      <span>Finding a driving route…</span>
                    </div>
                  )}

                  {routeError && (
                    <div className="p-2.5 bg-amber-50 text-amber-900 rounded-2xl border border-amber-200 text-[11px] font-medium">
                      ⚠️ {routeError}
                    </div>
                  )}

                  {routeResult && !isRouting && (
                    <div className="space-y-3">
                      {/* Alternative Routes Comparison ("Which Route is Best") */}
                      {routeOptions.length > 1 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-black uppercase tracking-wider text-[#2D6A4F]">
                            Choose a route
                          </p>
                          <div className="grid grid-cols-1 gap-1.5">
                            {routeOptions.map((opt, idx) => {
                              const isBest = idx === 0;
                              const isActive = idx === selectedRouteIdx;
                              const extraMins =
                                opt.durationMinutes - routeOptions[0].durationMinutes;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => handleSelectRouteOption(idx)}
                                  className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                    isActive
                                      ? "bg-emerald-50 border-emerald-500 shadow-xs ring-1 ring-emerald-500/30"
                                      : "bg-white hover:bg-gray-50 border-gray-200"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                          isActive ? "bg-emerald-500" : "bg-amber-500"
                                        }`}
                                      />
                                      <span className="text-xs font-black text-gray-900 truncate">
                                        {isBest ? "★ Best Route (Fastest)" : `Alternative ${idx}`}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-gray-500 truncate pl-4 mt-0.5">
                                      {opt.summary}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-xs font-black text-emerald-950">
                                      {formatDuration(opt.durationMinutes)}
                                    </p>
                                    <p className="text-[10px] font-bold text-gray-500">
                                      {opt.distanceKm} km
                                      {!isBest && extraMins > 0 ? ` (+${extraMins}m)` : ""}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="p-2.5 bg-gradient-to-br from-emerald-50 to-emerald-100/70 border border-emerald-200 rounded-2xl text-center">
                          <span className="text-[9px] uppercase font-bold text-emerald-800/80 block">
                            Distance
                          </span>
                          <span className="text-base font-black text-emerald-950">
                            {routeResult.distanceKm} <span className="text-xs font-bold">km</span>
                          </span>
                        </div>

                        <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100/70 border border-blue-200 rounded-2xl text-center">
                          <span className="text-[9px] uppercase font-bold text-blue-800/80 block">
                            Drive time
                          </span>
                          <span className="text-sm sm:text-base font-black text-blue-950">
                            {formatDuration(routeResult.durationMinutes)}
                          </span>
                        </div>

                        <div className="p-2.5 bg-gradient-to-br from-amber-50 to-amber-100/70 border border-amber-200 rounded-2xl text-center">
                          <span className="text-[9px] uppercase font-bold text-amber-800/80 block">
                            Est. Fuel
                          </span>
                          <span className="text-base font-black text-amber-950">
                            ₹{fuelEstimate}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-600">Estimates without live traffic · Fuel at ₹104/L and 14 km/L</p>

                      {/* Leg-by-Leg Breakdown when multiple stops selected */}
                      {routeResult.legs && routeResult.legs.length > 1 && (
                        <div className="p-2.5 bg-[#f7faf6] rounded-2xl border border-[#dce7db] space-y-1.5">
                          <p className="text-[10px] font-black uppercase tracking-wider text-[#2D6A4F]">
                            Stop-by-Stop Breakdown ({routeResult.legs.length} legs)
                          </p>
                          <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                            {routeResult.legs.map((leg, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-xl border border-gray-100"
                              >
                                <span className="font-bold text-gray-800 truncate max-w-[175px]">
                                  {String.fromCharCode(65 + idx)} → {String.fromCharCode(66 + idx)}:{" "}
                                  {leg.toName}
                                </span>
                                <span className="font-bold text-emerald-800 shrink-0 ml-2">
                                  {leg.distanceKm} km · {formatDuration(leg.durationMinutes)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {ferryAdvantage && (
                        <div className="p-3 rounded-2xl bg-[#0f766e]/10 border border-[#0f766e]/30 space-y-1">
                          <div className="flex items-center gap-1.5 text-[#0f766e] font-bold text-xs">
                            <Ship size={14} />
                            <span>{ferryAdvantage.title}</span>
                          </div>
                          <p className="text-[11px] text-gray-700 leading-snug">
                            {ferryAdvantage.text}
                          </p>
                          <Link
                            href={ferryAdvantage.link}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0f766e] hover:underline pt-0.5"
                          >
                            <span>Check Ro-Pax Ferry Schedule</span>
                            <ArrowRight size={10} />
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                  <div className="shrink-0 px-3 pb-3 pt-2 border-t border-gray-100 bg-white flex items-center gap-2">
                        {(() => {
                          const lastStop = routeStops[routeStops.length - 1];
                          const waypointStr =
                            routeStops.length > 1
                              ? `&waypoints=${routeStops
                                  .slice(0, -1)
                                  .map((s) => `${s.lat},${s.lng}`)
                                  .join("|")}`
                              : "";
                          const gmapsHref = `https://www.google.com/maps/dir/?api=1&origin=${startPoint.lat},${startPoint.lng}&destination=${lastStop.lat},${lastStop.lng}${waypointStr}&travelmode=driving`;
                          return (
                            <a
                              href={gmapsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 bg-[#113822] hover:bg-emerald-900 active:scale-98 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-950/20 transition-all cursor-pointer"
                            >
                              <Navigation size={14} className="text-[#b8dc26]" />
                              <span>Open in Google Maps</span>
                              <ExternalLink size={11} className="opacity-70" />
                            </a>
                          );
                        })()}

                        {routeStops.length > 0 && (
                          <Link
                            href={
                              routeStops[routeStops.length - 1].externalLink ||
                              (routeStops[routeStops.length - 1].type === "trek"
                                ? `/treks/${routeStops[routeStops.length - 1].slug}`
                                : `/destinations/${routeStops[routeStops.length - 1].slug}`)
                            }
                            className="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl transition-colors cursor-pointer shrink-0"
                            title="View Final Stop Guide"
                          >
                            <Info size={16} />
                          </Link>
                        )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── 4. MODE A: FLOATING SPOT PREVIEW CARD ── */}
        {selectedSpot && activeTab === "explore" && (
          <div className="absolute bottom-10 inset-x-2 sm:inset-x-auto sm:left-4 z-[85] sm:w-[340px]">
            <div className="bg-white rounded-2xl shadow-xl overflow-y-auto max-h-[42dvh] md:max-h-[55dvh]">
              <div className="relative h-24 md:h-32 w-full bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getSpotImage(selectedSpot)}
                  alt={selectedSpot.name}
                  onError={() =>
                    setFailedPreviewImages((prev) => ({
                      ...prev,
                      [selectedSpot.id]: true,
                    }))
                  }
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                <button
                  type="button"
                  onClick={() => setSelectedSpot(null)}
                  className="absolute top-3 right-3 w-10 h-10 z-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 transition-colors cursor-pointer"
                  aria-label="Close Preview"
                >
                  <X size={14} />
                </button>

                <div className="absolute bottom-2.5 left-3 right-3 text-white flex items-end justify-between">
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-black uppercase tracking-wider">
                      {selectedSpot.district} · {selectedSpot.category}
                    </span>
                    <h3 className="font-bold text-base sm:text-lg text-white leading-tight drop-shadow-sm mt-0.5">
                      {selectedSpot.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 bg-black/55 px-2 py-1 rounded-lg backdrop-blur-xs text-xs font-bold text-[#b8dc26]">
                    <Star size={12} className="fill-[#b8dc26]" />
                    <span>{selectedSpot.rating}</span>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-3 space-y-2 bg-white">
                <p className="text-xs text-gray-700 leading-relaxed font-medium">
                  {selectedSpot.tagline}
                </p>

                <div className="hidden md:grid grid-cols-2 gap-1.5 text-[11px] text-gray-600">
                  <div className="p-2 bg-white rounded-xl border border-gray-200">
                    <span className="text-[9px] uppercase font-bold text-gray-400 block">
                      From Mumbai
                    </span>
                    <span className="font-bold text-[#113822]">
                      {selectedSpot.distanceFromMumbai}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-gray-200">
                    <span className="text-[9px] uppercase font-bold text-gray-400 block">
                      From Pune
                    </span>
                    <span className="font-bold text-[#113822]">
                      {selectedSpot.distanceFromPune}
                    </span>
                  </div>
                </div>

                <div className="hidden md:flex flex-wrap gap-1">
                  {selectedSpot.highlights.slice(0, 3).map((h, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      ✓ {h}
                    </span>
                  ))}
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRouteStops([selectedSpot]);
                      setShowDirectionsDrawer(true);
                      setSelectedSpot(null);
                      setActiveTab("directions");
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-700/20 transition-all cursor-pointer"
                  >
                    <Route size={14} />
                    <span>Directions</span>
                  </button>

                  <Link
                    href={
                      selectedSpot.externalLink ||
                      (selectedSpot.type === "trek"
                        ? `/treks/${selectedSpot.slug}`
                        : `/destinations/${selectedSpot.slug}`)
                    }
                    className="flex items-center justify-center gap-1 py-2.5 px-3 bg-white hover:bg-gray-100 border border-gray-300 text-gray-800 rounded-xl font-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    <span>Guide</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
