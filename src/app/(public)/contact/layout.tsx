import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Visit Kokan — Trip Support, Trek Enquiries & Partner Help",
  description:
    "Reach Visit Kokan for trek bookings, custom Konkan itineraries, homestay partnerships, and travel assistance.",
  alternates: { canonical: "/contact" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
