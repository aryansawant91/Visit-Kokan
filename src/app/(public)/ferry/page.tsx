import { Metadata } from "next";
import FerryClientView from "./FerryClientView";
import { SITE_URL } from "@/constants/contact";

export const metadata: Metadata = {
  title: "Konkan Ferry & Ro-Ro Timetables — Vehicle Fares, Routes & Schedules",
  description:
    "Official schedules, vehicle fares and guidance for coastal ferries across Maharashtra: Mumbai-Mandwa Ro-Ro, Bagmandla-Bankot (Velas), Dighi-Agardanda, Dabhol-Dhopave, and Jaigad-Tavsal.",
  alternates: { canonical: "/ferry" },
  keywords: [
    "Konkan ferry timings",
    "Mumbai Mandwa Ro-Ro fares",
    "Bagmandla Bankot ferry",
    "Dabhol Dhopave ferry timings",
    "Jaigad Tavsal vehicle ferry",
    "Konkan coastal highway ferry",
    "Velas turtle festival ferry",
    "Harihareshwar to Velas ferry",
  ],
  openGraph: {
    title: "Konkan Coastal Ferry & Ro-Ro Directory | Visit Kokan",
    description:
      "Save hours on your Konkan coastal road trip. Vehicle fares, timings, and jetty locations for cars, bikes & passengers across coastal Maharashtra.",
    url: `${SITE_URL.replace(/\/$/, "")}/ferry`,
    type: "website",
  },
};

export default function FerryPage() {
  return <FerryClientView />;
}

