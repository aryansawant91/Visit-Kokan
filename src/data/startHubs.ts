// Common Starting Points for Konkan Road Trips
export interface OriginPoint {
  id: string;
  name: string;
  shortName: string;
  lng: number;
  lat: number;
  tag?: string;
}

export const COMMON_START_HUBS: OriginPoint[] = [
  {
    id: "mumbai-dadar",
    name: "Mumbai (Dadar / Central)",
    shortName: "Mumbai",
    lng: 72.8478,
    lat: 19.0178,
    tag: "Capital Hub",
  },
  {
    id: "mumbai-vashi",
    name: "Navi Mumbai (Vashi / Atal Setu)",
    shortName: "Navi Mumbai",
    lng: 72.9992,
    lat: 19.0771,
    tag: "Fastest via MTHL",
  },
  {
    id: "mumbai-thane",
    name: "Thane (Eastern Exp Hwy)",
    shortName: "Thane",
    lng: 72.9781,
    lat: 19.2183,
  },
  {
    id: "pune-kothrud",
    name: "Pune (Kothrud / Chandani Chowk)",
    shortName: "Pune (West)",
    lng: 73.8166,
    lat: 18.5074,
    tag: "Via Tamhini / Varandha",
  },
  {
    id: "pune-hinjawadi",
    name: "Pune (Hinjawadi / Expressway)",
    shortName: "Pune (Exp)",
    lng: 73.728,
    lat: 18.5913,
  },
  {
    id: "kolhapur",
    name: "Kolhapur (Rankala / NH-48)",
    shortName: "Kolhapur",
    lng: 74.2433,
    lat: 16.705,
    tag: "South Konkan Gate",
  },
  {
    id: "panaji",
    name: "Goa (Panaji / Mapusa)",
    shortName: "Goa",
    lng: 73.8278,
    lat: 15.4909,
    tag: "Sindhudurg Border",
  },
];
