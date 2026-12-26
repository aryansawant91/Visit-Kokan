import type { Metadata } from "next";
import { getApprovedTreks } from "@/lib/hubData";
import TreksClientView from "./TreksClientView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Sahyadri & Konkan Treks — Fort Expeditions, Batches & Booking",
  description:
    "Book verified Sahyadri and Konkan treks with experienced trek leaders, pickup options, and batch schedules across Maharashtra.",
  alternates: { canonical: "/treks" },
};

export default async function TreksPage() {
  const initialTreks = await getApprovedTreks();
  return <TreksClientView initialTreks={initialTreks} />;
}
