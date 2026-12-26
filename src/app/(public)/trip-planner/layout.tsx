import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Konkan AI Trip Planner — Custom Coastal Itineraries & Routes",
  description:
    "Plan your Konkan coastal road trip or weekend getaway with day-by-day itineraries, ferry shortcuts, stays, and trek recommendations.",
  alternates: { canonical: "/trip-planner" },
};

export default function TripPlannerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
