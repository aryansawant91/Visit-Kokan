"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import PlaceActions from "@/components/map/PlaceActions";
import GuideTools from "@/components/travel/GuideTools";
import {
  MapPin, Sun, Navigation, Sparkles,
  ChevronRight, Compass, TreePine, Waves,
  Mountain, Tent, Camera, Footprints,
  Wind, Umbrella, Castle, Calendar, Clock,
  Package, Ruler, Users, Check, Flag,
  ShieldCheck, Bus, Utensils, MessageCircle,
  HelpCircle, AlertCircle, Star, Pencil
} from "lucide-react";
import dynamic from "next/dynamic";
import { Trek } from "@/types/trek";
import WeatherWidget from "@/components/destination/WeatherWidget";
import NearbyListings from "@/components/destination/NearbyListings";
import TrekHeroCarousel from "@/components/trek/TrekHeroCarousel";
import TrekStickyBar from "@/components/trek/TrekStickyBar";
import TrekEnquiryWidget from "@/components/trek/TrekEnquiryWidget";
import DurgTrekGuide from "@/components/trek/DurgTrekGuide";
import { trackGAEvent } from "@/lib/analytics";
import { getTravelLogistics } from "@/lib/travelLogistics";

// Code-split heavy interactive modal & below-the-fold reviews off the mobile initial paint bundle
const TrekBookingWidget = dynamic(
  () => import("@/components/trek/TrekBookingWidget"),
  { ssr: false }
);

const ReviewList = dynamic(
  () => import("@/components/reviews/ReviewList"),
  { ssr: false }
);

interface Props {
  trek: Trek;
  category?: { emoji: string; label: string; value: string } | null;
  difficultyInfo?: { label: string; value: string; color: string } | null;
  allImages: string[];
  mapsUrl: string;
  backHref?: string;
  fromPage?: string;
}

function HighlightIcon({ text }: { text: string }) {
  const t = text.toLowerCase();
  if (t.includes("fort") || t.includes("ruin") || t.includes("castle") || t.includes("histor") || t.includes("temple"))
    return <Castle size={18} className="text-[#173722]" />;
  if (t.includes("view") || t.includes("sunset") || t.includes("sunrise") || t.includes("scenic") || t.includes("photo") || t.includes("point"))
    return <Camera size={18} className="text-[#173722]" />;
  if (t.includes("forest") || t.includes("nature") || t.includes("green") || t.includes("grove") || t.includes("jungle") || t.includes("tree"))
    return <TreePine size={18} className="text-[#173722]" />;
  if (t.includes("mountain") || t.includes("hill") || t.includes("peak") || t.includes("cliff") || t.includes("summit") || t.includes("ridge") || t.includes("climb"))
    return <Mountain size={18} className="text-[#173722]" />;
  if (t.includes("camp") || t.includes("stay") || t.includes("night") || t.includes("star") || t.includes("tent") || t.includes("village"))
    return <Tent size={18} className="text-[#173722]" />;
  if (t.includes("waterfall") || t.includes("stream") || t.includes("river") || t.includes("rain") || t.includes("monsoon") || t.includes("water"))
    return <Umbrella size={18} className="text-[#173722]" />;
  if (t.includes("beach") || t.includes("sea") || t.includes("coast") || t.includes("sand") || t.includes("ocean"))
    return <Waves size={18} className="text-[#173722]" />;
  if (t.includes("wind") || t.includes("breeze") || t.includes("air"))
    return <Wind size={18} className="text-[#173722]" />;
  if (t.includes("walk") || t.includes("trail") || t.includes("hike") || t.includes("step"))
    return <Footprints size={18} className="text-[#173722]" />;
  return <Compass size={18} className="text-[#173722]" />;
}

function ScrollDeferredSection({
  children,
  placeholder,
  rootMargin = "250px",
  forceRender = false,
}: {
  children: React.ReactNode;
  placeholder?: React.ReactNode;
  rootMargin?: string;
  forceRender?: boolean;
}) {
  const [isInView, setIsInView] = useState(forceRender);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceRender) {
      setIsInView(true);
    }
  }, [forceRender]);

  useEffect(() => {
    if (forceRender || typeof window === "undefined") return;

    if (!("IntersectionObserver" in window)) {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [rootMargin, forceRender]);

  return (
    <div ref={containerRef}>
      {isInView ? (
        children
      ) : (
        placeholder || (
          <div className="bg-white rounded-3xl p-6 border border-[#cadbc7] shadow-sm animate-pulse space-y-3">
            <div className="h-4 w-40 bg-[#dce7da] rounded" />
            <div className="h-16 bg-[#edf3eb] rounded-2xl" />
          </div>
        )
      )}
    </div>
  );
}

export default function TrekDetailClientView({
  trek,
  category,
  difficultyInfo,
  allImages,
  mapsUrl,
  backHref = "/treks",
  fromPage,
}: Props) {
  const isBookable = trek.slug === "torna-fort-trek" || Boolean(trek.isBookable) || trek.bookingStatus === "open";

  // Listen to open-trek-booking custom event from Sticky Bar
  useEffect(() => {
    const handleOpenBooking = () => {
      const el = document.getElementById("booking-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    };

    window.addEventListener("open-trek-booking", handleOpenBooking);
    return () => window.removeEventListener("open-trek-booking", handleOpenBooking);
  }, []);

  const whatsappInquiryUrl = `https://wa.me/918432587706?text=${encodeURIComponent(
    `Hello Visit Kokan! I have questions regarding the "${trek.name}" trek expedition (₹1,499).`
  )}`;

  const [villageIndex, setVillageIndex] = useState(0);
  const village = trek.baseVillages?.[villageIndex];
  const point = village ? village.coordinates : trek.coordinates;
  const directions = point
    ? "https://www.google.com/maps/dir/?api=1&destination=" + point.lat + "," + point.lng
    : village ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(village.name + " " + trek.name + " Maharashtra") : mapsUrl;
  const [reviewsForceRender, setReviewsForceRender] = useState(false);
  const [writeReviewTrigger, setWriteReviewTrigger] = useState(0);

  const jumpToReviews = (openWriteForm = false) => {
    setReviewsForceRender(true);
    if (openWriteForm) {
      setWriteReviewTrigger((n) => n + 1);
    }
    setTimeout(() => {
      const el = document.getElementById("trek-reviews-anchor");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const hash = window.location.hash;
    const wantsReview =
      sp.get("review") === "1" ||
      sp.get("writeReview") === "1" ||
      hash === "#write-review" ||
      hash === "#trek-reviews-anchor" ||
      hash === "#reviews-section";

    if (wantsReview) {
      const openForm = sp.get("review") === "1" || sp.get("writeReview") === "1" || hash === "#write-review";
      jumpToReviews(openForm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shareReviewOnWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    `We loved trekking ${trek.name} with you! Share your experience & rating here: ${
      typeof window !== "undefined" ? window.location.origin : "https://visitkokan.in"
    }/treks/${trek.slug}?review=1`
  )}`;

  return (
    <div className="w-full max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 py-0 sm:py-6 pb-32">
      
      {/* ── RESPONSIVE DUAL-COLUMN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN (7-8 cols on lg): COMPREHENSIVE FORT & TRAIL GUIDE
            "For those who want information get it"
           ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          
          {/* 1. Hero Carousel: Placed at the very top (full bleed on mobile, rounded on desktop) */}
          <div className="sm:rounded-[36px] overflow-hidden shadow-lg border-0 sm:border sm:border-[#cadbc7]/70 bg-white">
            <TrekHeroCarousel
              images={allImages}
              name={trek.name}
              backHref={backHref}
              fromPage={fromPage}
              category={category}
              difficulty={trek.difficulty}
              region={trek.region}
              slug={trek.slug}
              isBookable={isBookable}
            />
          </div>

          {/* 2. MAIN CONTENT (Comprehensive Durg Fort Guide & Routes) */}
          <div className="space-y-5 px-4 sm:px-0">
            
            {/* Quick Specs & Highlights Card (Clean, non-repetitive) */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#cadbc7] shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                <div className="flex items-center gap-1.5 text-[#1f422b] text-[11px] font-extrabold tracking-[0.2em] uppercase">
                  <Mountain size={14} className="text-[#2D6A4F]" />
                  <span>
                    {trek.region} {category ? `· ${category.label}` : ""} {trek.difficulty ? `· ${trek.difficulty.toUpperCase()}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => jumpToReviews(false)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200 transition-colors cursor-pointer"
                  >
                    <Star size={11} className="fill-amber-400 text-amber-500" />
                    <span>Reviews</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToReviews(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <Pencil size={11} />
                    <span>Write Review</span>
                  </button>
                  <a
                    href={shareReviewOnWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share direct review link to WhatsApp group"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803d] bg-[#25D366]/10 hover:bg-[#25D366]/20 px-2.5 py-1 rounded-full border border-[#25D366]/30 transition-colors"
                  >
                    <MessageCircle size={11} />
                    <span>Share Review Link</span>
                  </a>
                </div>
              </div>

              {/* Quick Specs Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#edf3eb] rounded-full text-xs font-bold text-[#142e1b] border border-[#d6e2d4] shrink-0">
                  <MapPin size={13} className="text-[#2D6A4F]" /> {trek.region}, MH
                </span>
                {trek.duration && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#edf3eb] rounded-full text-xs font-bold text-[#142e1b] border border-[#d6e2d4] shrink-0">
                    <Clock size={13} className="text-[#2D6A4F]" /> {trek.duration}
                  </span>
                )}
                {trek.distance && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#edf3eb] rounded-full text-xs font-bold text-[#142e1b] border border-[#d6e2d4] shrink-0">
                    <Ruler size={13} className="text-[#2D6A4F]" /> {trek.distance}
                  </span>
                )}
                {trek.maxAltitude && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#edf3eb] rounded-full text-xs font-bold text-[#142e1b] border border-[#d6e2d4] shrink-0">
                    <Mountain size={13} className="text-[#2D6A4F]" /> {trek.maxAltitude}
                  </span>
                )}
              </div>

              {/* Trail Highlights horizontal cards */}
              {trek.highlights && trek.highlights.length > 0 && (
                <div className="mt-4 pt-4 border-t border-[#edf3eb]">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D6A4F] mb-2.5">
                    Trail Highlights
                  </p>
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                    {trek.highlights.map((h: string, idx: number) => (
                      <div
                        key={idx}
                        className="bg-[#dce7da] rounded-2xl p-3 flex flex-col justify-between min-w-[125px] max-w-[180px] h-[86px] border border-[#cadbc7] shadow-2xs shrink-0"
                      >
                        <HighlightIcon text={h} />
                        <span className="text-[11px] font-bold text-[#142e1b] line-clamp-2 leading-tight">
                          {h}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── DURG APP STYLE GUIDE (Multiple Base Villages, History, How to Reach, Attractions) ── */}
            <DurgTrekGuide trek={trek} selectedVillageIndex={villageIndex} setSelectedVillageIndex={setVillageIndex} navUrl={directions} />

            {/* Mumbai & Pune Weekend Reach Card (GEO + AI Structured Logistics) */}
            {(() => {
              const logistics = getTravelLogistics(trek.slug || "", trek.name, trek.region || "");
              return (
                <div className="bg-white rounded-3xl p-5 border border-[#cadbc7] shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
                      <Navigation size={14} className="text-[#2D6A4F]" /> Mumbai &amp; Pune Weekend Reach
                    </h3>
                    <Link
                      href={"/map?places="+encodeURIComponent(trek.slug + (villageIndex ? '~' + villageIndex : ''))} prefetch={false}
                      className="text-[11px] font-bold text-[#2D6A4F] hover:underline flex items-center gap-0.5"
                    >
                      <span>Open Route Map</span>
                      <ChevronRight size={13} />
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 bg-[#f8faf7] rounded-2xl border border-[#e2eae0]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D6A4F] block">
                        From Mumbai
                      </span>
                      <span className="font-bold text-[#0f2416] mt-0.5 block">
                        {logistics.fromMumbai}
                      </span>
                    </div>
                    <div className="p-3 bg-[#f8faf7] rounded-2xl border border-[#e2eae0]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D6A4F] block">
                        From Pune
                      </span>
                      <span className="font-bold text-[#0f2416] mt-0.5 block">
                        {logistics.fromPune}
                      </span>
                    </div>
                  </div>
                  {logistics.ferryShortcut && (
                    <div className="p-3 rounded-2xl bg-[#0f766e]/10 border border-[#0f766e]/25 flex items-center justify-between gap-3">
                      <p className="text-[11px] text-[#142e1b] font-medium leading-snug">
                        <span className="font-bold text-[#0f766e]">{logistics.ferryShortcut.title}: </span>
                        {logistics.ferryShortcut.detail}
                      </p>
                      <Link
                        href={logistics.ferryShortcut.href}
                        className="px-3 py-1.5 rounded-xl bg-[#0f766e] text-white text-[11px] font-bold shrink-0 hover:bg-[#0d655e] transition-colors"
                      >
                        Ferry Info
                      </Link>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Day-by-Day Expedition Itinerary */}
            {trek.itinerary && trek.itinerary.length > 0 && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#cadbc7] shadow-sm">
                <h3 className="text-xs font-extrabold tracking-wider uppercase text-[#2D6A4F] mb-4 flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#2D6A4F]" /> Full Expedition Schedule
                </h3>
                <div className="space-y-4">
                  {trek.itinerary.map((day, i) => (
                    <div key={i} className="flex gap-3.5">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#1b3d26] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm">
                          {day.day}
                        </div>
                        {i < trek.itinerary.length - 1 && (
                          <div className="w-0.5 bg-[#d6e2d4] flex-1 mt-1.5" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <h4 className="text-sm font-bold text-[#102416]">{day.title}</h4>
                        <p className="text-[13px] text-[#3d5343] mt-1 leading-relaxed whitespace-pre-line">{day.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* What to Bring Checklist */}
            {trek.thingsToBring && trek.thingsToBring.length > 0 && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#cadbc7] shadow-sm">
                <h3 className="text-xs font-extrabold tracking-wider uppercase text-[#2D6A4F] mb-3 flex items-center gap-1.5">
                  <Package size={14} className="text-[#2D6A4F]" /> Packing &amp; Gear Checklist
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {trek.thingsToBring.map((item: string, i: number) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-3 bg-[#edf3eb] rounded-xl text-xs font-semibold text-[#142e1b] border border-[#dce7da]"
                    >
                      <Check size={14} className="text-[#2D6A4F] shrink-0 stroke-[2.5]" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Google Maps Location Card */}
            <div className="bg-white p-4 rounded-2xl border border-[#cadbc7] space-y-3">
              <p className="text-sm font-semibold text-kokan-earth flex items-center gap-2"><MapPin size={16}/>{village?.name || trek.baseVillage || trek.name}</p>
              <PlaceActions slug={trek.slug} village={villageIndex || undefined} google={directions}/>
              <GuideTools key={villageIndex} slug={trek.slug} title={trek.name} region={trek.region}
                base={village?.name || trek.baseVillage} point={point} packing={trek.thingsToBring || []}
                body={[trek.difficulty,trek.duration,trek.description,village?.routeDescription,
                  ...Object.values(trek.howToReach || {}),...(trek.thingsToBring||[])].filter(Boolean).join("\n")}/>
            </div>

            {/* Regional Weather Widget (Loaded on Scroll) */}
            <ScrollDeferredSection
              placeholder={
                <div className="bg-white rounded-3xl p-5 border border-[#cadbc7] shadow-sm animate-pulse space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="h-4 w-36 bg-[#dce7da] rounded" />
                    <div className="h-6 w-20 bg-[#edf3eb] rounded-full" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-16 bg-[#edf3eb] rounded-2xl" />
                    <div className="h-16 bg-[#edf3eb] rounded-2xl" />
                    <div className="h-16 bg-[#edf3eb] rounded-2xl" />
                  </div>
                </div>
              }
            >
              <WeatherWidget key={trek.slug + villageIndex} region={trek.region} bestSeason={trek.bestSeason}
                point={point} label={village?.name || trek.baseVillage || trek.name} />
            </ScrollDeferredSection>

            {/* Nearby Stays in Region (Loaded on Scroll) */}
            <div className="pt-2">
              <h3 className="text-sm font-bold text-[#102416] mb-3">
                Nearby Stays &amp; Homestays in {trek.region}
              </h3>
              <ScrollDeferredSection
                placeholder={
                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="w-[142px] h-[190px] bg-white rounded-xl border border-[#d6e2d4] p-2 space-y-2 shrink-0 animate-pulse"
                      >
                        <div className="w-full h-[105px] bg-[#edf3eb] rounded-lg" />
                        <div className="h-3 w-3/4 bg-[#edf3eb] rounded" />
                        <div className="h-3 w-1/2 bg-[#edf3eb] rounded" />
                      </div>
                    ))}
                  </div>
                }
              >
                <NearbyListings region={trek.region} currentSlug={trek.slug} />
              </ScrollDeferredSection>
            </div>

            {/* Traveler Reviews & Ratings (Loaded on Scroll or Top Jump) */}
            <div id="trek-reviews-anchor" className="pt-3 scroll-mt-20">
              <ScrollDeferredSection
                forceRender={reviewsForceRender}
                placeholder={
                  <div className="bg-white rounded-3xl p-6 border border-[#cadbc7] shadow-sm animate-pulse space-y-3">
                    <div className="h-5 w-44 bg-[#dce7da] rounded" />
                    <div className="h-20 bg-[#edf3eb] rounded-2xl" />
                  </div>
                }
              >
                <ReviewList
                  targetType="trek"
                  targetId={trek.slug}
                  targetName={`${trek.name} Expedition`}
                  openFormTrigger={writeReviewTrigger}
                />
              </ScrollDeferredSection>
            </div>

            {/* Mobile Dedicated Booking Section right after guide */}
            <div id="booking-section-mobile" className="lg:hidden">
              <div className="bg-white rounded-3xl border-2 border-[#2D6A4F]/25 shadow-xl overflow-hidden">
                {/* Top Emerald Header */}
                <div className="bg-gradient-to-br from-[#122c1b] via-[#1a442a] to-[#245838] p-5 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider border border-emerald-400/30">
                      Weekend 1D 1N Trek
                    </span>
                    <span className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-300" /> Kokan Verified
                    </span>
                  </div>

                  <h2 className="text-xl font-black tracking-tight leading-tight">
                    {trek.name} Expedition
                  </h2>

                  <p className="text-xs text-emerald-100/80 mt-1 flex items-center gap-1.5">
                    <Clock size={12} className="text-emerald-300" />
                    <span>Departs Mumbai at <strong>10:00 PM Every Saturday</strong></span>
                  </p>

                  {/* Price Banner */}
                  <div className="mt-4 p-3.5 bg-black/25 backdrop-blur-sm rounded-2xl border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-white/70 block">
                        Expedition Fare
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-[#b8dc26]">
                          ₹{trek.price?.toLocaleString("en-IN") ?? "1,499"}
                        </span>
                        <span className="text-xs text-white/70 font-medium">/person</span>
                      </div>
                    </div>

                    <div className="text-right border-l border-white/15 pl-4">
                      <span className="text-[10px] uppercase font-bold text-emerald-300 block">
                        Advance to Reserve
                      </span>
                      <span className="text-base font-black text-white mt-0.5 block">
                        ₹{trek.advanceAmount?.toLocaleString("en-IN") ?? "750"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pickups & Inclusions */}
                <div className="p-4 bg-[#f8faf7] border-b border-[#e2ede0] space-y-3">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#2D6A4F] mb-1.5 flex items-center gap-1.5">
                      <Bus size={13} /> Mumbai 10:00 PM Pickups
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#2c4031] font-semibold">
                      <span className="truncate">📍 Borivali: 10:00 PM</span>
                      <span className="truncate">📍 Andheri: 10:25 PM</span>
                      <span className="truncate">📍 Sion Circle: 10:50 PM</span>
                      <span className="truncate">📍 Chembur: 11:10 PM</span>
                      <span className="truncate">📍 Vashi Toll: 11:35 PM</span>
                      <span className="truncate">📍 Panvel: 11:55 PM</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#cadbc7]/60">
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#2D6A4F] mb-1.5 flex items-center gap-1.5">
                      <Utensils size={13} /> Inclusions
                    </p>
                    <div className="space-y-1 text-[11px] text-[#3d5343] font-medium">
                      <div className="flex items-center gap-1.5">
                        <Check size={12} className="text-[#2D6A4F] shrink-0" />
                        <span>Private AC Bus (Mumbai ➔ Base ➔ Mumbai)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check size={12} className="text-[#2D6A4F] shrink-0" />
                        <span>Breakfast, Hot Tea &amp; Traditional Village Feast Lunch</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check size={12} className="text-[#2D6A4F] shrink-0" />
                        <span>Certified Trek Leaders &amp; Emergency First Aid</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check size={12} className="text-[#2D6A4F] shrink-0" />
                        <span>Forest Department &amp; Fort Entry Passes</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form */}
                <div className="p-4 sm:p-5">
                  <TrekEnquiryWidget
                    trekId={trek.id}
                    trekName={trek.name}
                    trekSlug={trek.slug}
                    pricePerPerson={trek.price ?? 1499}
                    advanceAmount={trek.advanceAmount ?? 750}
                    whatsappGroupLink={trek.whatsappGroupLink}
                    isBookable={isBookable}
                  />
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RIGHT COLUMN (4-5 cols on lg, sticky): DEDICATED EXPEDITION BOOKING PANEL
            "Make booking panel completely different with earlier content and this new content at side"
           ══════════════════════════════════════════════════════════════════════ */}
        <div
          id="booking-card-panel"
          className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4"
        >
          {/* Main Booking Card */}
          <div className="bg-white rounded-3xl border-2 border-[#2D6A4F]/25 shadow-xl overflow-hidden">
            
            {/* Top Emerald Header Banner */}
            <div className="bg-gradient-to-br from-[#122c1b] via-[#1a442a] to-[#245838] p-5 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider border border-emerald-400/30">
                  Weekend 1D 1N Trek
                </span>
                <span className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                  <ShieldCheck size={13} className="text-emerald-300" /> Kokan Verified
                </span>
              </div>

              <h2 className="text-xl font-black tracking-tight leading-tight">
                {trek.name} Expedition
              </h2>

              <p className="text-xs text-emerald-100/80 mt-1 flex items-center gap-1.5">
                <Clock size={12} className="text-emerald-300" />
                <span>Departs Mumbai at <strong>10:00 PM Every Saturday</strong></span>
              </p>

              {/* Price Banner */}
              <div className="mt-4 p-3 bg-black/25 backdrop-blur-sm rounded-2xl border border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-white/70 block">
                    Expedition Fare
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-[#b8dc26]">
                      ₹{trek.price?.toLocaleString("en-IN") ?? "1,499"}
                    </span>
                    <span className="text-xs text-white/70 font-medium">/person</span>
                  </div>
                </div>

                <div className="text-right border-l border-white/15 pl-4">
                  <span className="text-[10px] uppercase font-bold text-emerald-300 block">
                    Advance to Reserve
                  </span>
                  <span className="text-base font-black text-white mt-0.5 block">
                    ₹{trek.advanceAmount?.toLocaleString("en-IN") ?? "750"}
                  </span>
                </div>
              </div>
            </div>

            {/* Inclusions & Pickup Summary */}
            <div className="p-4 bg-[#f8faf7] border-b border-[#e2ede0] space-y-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-[#2D6A4F] mb-1.5 flex items-center gap-1.5">
                  <Bus size={13} /> Mumbai 10:00 PM Pickups
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#2c4031] font-semibold">
                  <span className="truncate">📍 Borivali (NP): 10:00 PM</span>
                  <span className="truncate">📍 Andheri: 10:25 PM</span>
                  <span className="truncate">📍 Sion Circle: 10:50 PM</span>
                  <span className="truncate">📍 Chembur: 11:10 PM</span>
                  <span className="truncate">📍 Vashi Toll: 11:35 PM</span>
                  <span className="truncate">📍 Panvel Circle: 11:55 PM</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#cadbc7]/60">
                <p className="text-[11px] font-black uppercase tracking-wider text-[#2D6A4F] mb-1.5 flex items-center gap-1.5">
                  <Utensils size={13} /> Expedition Inclusions
                </p>
                <div className="space-y-1 text-[11px] text-[#3d5343] font-medium">
                  <div className="flex items-center gap-1.5">
                    <Check size={12} className="text-[#2D6A4F] shrink-0" />
                    <span>Private AC Bus (Mumbai ➔ Base ➔ Mumbai)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check size={12} className="text-[#2D6A4F] shrink-0" />
                    <span>Morning Breakfast &amp; Hot Masala Chai</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check size={12} className="text-[#2D6A4F] shrink-0" />
                    <span>Traditional Maharashtrian Village Feast Lunch</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check size={12} className="text-[#2D6A4F] shrink-0" />
                    <span>Certified Trek Leaders &amp; Emergency First Aid</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check size={12} className="text-[#2D6A4F] shrink-0" />
                    <span>Forest Dept &amp; Fort Entry Permits</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Expedition Dates & Priority Enquiry Section */}
            <div className="p-4 sm:p-5">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#102416] mb-3 flex items-center justify-between">
                <span>{isBookable ? "Online Slot Reservation" : "Expedition Status & Enquiry"}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isBookable ? "text-emerald-800 bg-emerald-100" : "text-amber-800 bg-amber-100"
                }`}>
                  {isBookable ? "🟢 Bookings Open" : "Batch Schedule"}
                </span>
              </h3>

              <TrekEnquiryWidget
                trekId={trek.id}
                trekName={trek.name}
                trekSlug={trek.slug}
                pricePerPerson={trek.price ?? 1499}
                advanceAmount={trek.advanceAmount ?? 750}
                whatsappGroupLink={trek.whatsappGroupLink}
                isBookable={isBookable}
              />
            </div>
          </div>

          {/* Quick Help & WhatsApp Lead Connect Card */}
          <div className="bg-white rounded-2xl p-4 border border-[#cadbc7] shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#0f2416]">Have Questions?</p>
              <p className="text-[11px] text-[#526b58]">Chat directly with our trek lead</p>
            </div>
            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackGAEvent("whatsapp_enquiry_click", {
                  source: "trek",
                  item_name: trek.name,
                  region: trek.region,
                })
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1f4e38] text-xs font-bold border border-emerald-200 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <MessageCircle size={14} className="text-emerald-600" />
              <span>WhatsApp Lead</span>
            </a>
          </div>

        </div>

      </div>

      {/* ── STICKY BOTTOM ACTION BAR (Smooth trigger for booking on mobile & desktop) ── */}
      <TrekStickyBar
        price={trek.price ?? 1499}
        scheduledDate={trek.scheduledDate}
        whatsappGroupLink={trek.whatsappGroupLink}
        trekName={trek.name}
        isBookable={isBookable}
      />

      {/* ── Trek Booking Modal / Drawer ── */}
      <TrekBookingWidget
        trekId={trek.id}
        trekName={trek.name}
        trekSlug={trek.slug}
        pricePerPerson={trek.price ?? 1499}
        maxCapacity={20}
        advanceAmount={trek.advanceAmount ?? 750}
        whatsappGroupLink={trek.whatsappGroupLink}
        scheduledDate={trek.scheduledDate ?? undefined}
        hideStickyBar={true}
        modalOnly={true}
      />
    </div>
  );
}
