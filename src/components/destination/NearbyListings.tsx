"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, ArrowRight } from "lucide-react";
import DestinationStayEnquiryBox from "./DestinationStayEnquiryBox";
import { isUnoptimizedUrl } from "@/lib/imageUtils";
import { trackGAEvent } from "@/lib/analytics";

interface Props {
  region: string;
  currentSlug: string;
  destinationName?: string;
}

const CATEGORY_EMOJI: Record<string, string> = {
  homestay: "🏡",
  hotel: "🏨",
  restaurant: "🍽️",
  activity: "🚣",
  transport: "🚗",
  shop: "🛍️",
  other: "📍",
};

export default function NearbyListings({ region, currentSlug, destinationName }: Props) {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/listings?region=${encodeURIComponent(region)}&limit=6`)
      .then((r) => r.json())
      .then((data) => {
        setListings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [region]);

  if (loading) {
    return (
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="w-[140px] h-[190px] bg-white/70 rounded-xl animate-pulse border border-[#d6e2d4] shrink-0"
          />
        ))}
      </div>
    );
  }

  // When no verified listings exist yet for this destination, show the direct "Arrange or Find Homestay" box!
  if (listings.length === 0) {
    return (
      <DestinationStayEnquiryBox
        destinationName={destinationName || region}
        region={region}
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Horizontal Cards Row */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none -mx-1 px-1">
        {listings.map((listing) => (
          <Link
            key={listing.id}
            href={`/listings/${listing.slug}`}
            onClick={() =>
              trackGAEvent("accommodation_click", {
                source: `nearby_${currentSlug}`,
                item_name: listing.name,
                region,
              })
            }
            className="w-[142px] bg-white rounded-xl border border-[#d6e2d4] overflow-hidden shrink-0 shadow-2xs hover:shadow-sm hover:border-[#2D6A4F]/50 transition-all flex flex-col group"
          >
            {/* Image + Rating Tag */}
            <div className="relative w-full h-[105px] bg-[#f0f4ef] overflow-hidden">
              {listing.images?.[0] ? (
                <Image
                  src={listing.images[0]}
                  alt={listing.name}
                  fill
                  unoptimized={isUnoptimizedUrl(listing.images[0])}
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl">
                  {CATEGORY_EMOJI[listing.category] ?? "📍"}
                </div>
              )}

              {/* Rating Badge */}
              <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#1b4329]/90 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-0.5 shadow-sm">
                <span>{listing.rating ? listing.rating.toFixed(1) : "4.2"}</span>
                <Star size={9} className="fill-current text-[#facc15]" />
              </div>
            </div>

            {/* Content Details */}
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-[#698470]">
                  {CATEGORY_EMOJI[listing.category]} {listing.category}
                </p>
                <p className="font-bold text-[#142607] text-xs line-clamp-2 leading-tight mt-0.5 group-hover:text-[#2D6A4F] transition-colors">
                  {listing.name}
                </p>
              </div>

              <div className="mt-2 pt-1 border-t border-[#f0f4ef]">
                {listing.price ? (
                  <p className="text-xs font-black text-[#142607]">
                    ₹{listing.price.toLocaleString("en-IN")}{" "}
                    <span className="text-[10px] text-[#698470] font-normal">
                      /{listing.priceUnit || "night"}
                    </span>
                  </p>
                ) : (
                  <span className="text-[11px] font-bold text-[#2D6A4F] flex items-center gap-0.5">
                    View details <ArrowRight size={10} />
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Direct Arrange Homestay Option for this Destination */}
      <DestinationStayEnquiryBox
        destinationName={destinationName || region}
        region={region}
        variant="compact"
      />
    </div>
  );
}
