import { Metadata } from "next";
import KonkanMap from "./KonkanMap";
import { SITE_URL } from "@/constants/contact";

export const metadata: Metadata = {
  title: "Interactive Konkan Route Map — Beaches, Forts & Ferries",
  description:
    "Interactive map of coastal Maharashtra. Explore Konkan beaches, Sahyadri forts, treks, and vehicle ferry shortcuts across Raigad, Ratnagiri, and Sindhudurg.",
  alternates: { canonical: "/map" },
  keywords: [
    "Konkan interactive map",
    "Maharashtra coastal route map",
    "Ratnagiri beach map",
    "Sindhudurg tourist map",
    "Raigad forts map",
    "Konkan ferry routes map",
  ],
  openGraph: {
    title: "Interactive Konkan Coastal Map Explorer | Visit Kokan",
    description:
      "Explore the Konkan coastline on an interactive map. Pinpoint beaches, sea forts, waterfalls, ferry crossings and driving distances.",
    url: `${SITE_URL.replace(/\/$/, "")}/map`,
    type: "website",
  },
};

export default function MapPage() {
  return <KonkanMap />;
}

