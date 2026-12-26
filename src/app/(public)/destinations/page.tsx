import type { Metadata } from "next";
import { getApprovedDestinations } from "@/lib/hubData";
import DestinationsClientView from "./DestinationsClientView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Konkan Destinations — Beaches, Forts, Temples & Waterfalls",
  description:
    "Explore top tourist destinations across Raigad, Ratnagiri, and Sindhudurg — beaches, sea forts, coastal temples, waterfalls, and travel routes on Visit Kokan.",
  alternates: { canonical: "/destinations" },
};

export default async function DestinationsPage() {
  const initialDestinations = await getApprovedDestinations();
  return <DestinationsClientView initialDestinations={initialDestinations} />;
}
