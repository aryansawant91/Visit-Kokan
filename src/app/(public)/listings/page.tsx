import type { Metadata } from "next";
import { getApprovedListings } from "@/lib/hubData";
import ListingsClientView from "./ListingsClientView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Konkan Homestays, Cottages & Coastal Wadas",
  description:
    "Find verified homestays, beachfront cottages, and authentic Konkani wadas across Sindhudurg, Ratnagiri, and Raigad.",
  alternates: { canonical: "/listings" },
};

export default async function ListingsPage() {
  const initialListings = await getApprovedListings();
  return <ListingsClientView initialListings={initialListings} />;
}
