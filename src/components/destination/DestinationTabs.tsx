"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import PlaceActions from "@/components/map/PlaceActions";
import GuideTools from "@/components/travel/GuideTools";
import {
  Sparkles,
  MapPin,
  Sun,
  Calendar,
  Clock,
  Navigation,
  Utensils,
  AlertTriangle,
  Bed,
  Ticket,
  Car,
  Train,
  Ship,
  Info,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Waves,
  Castle,
  Footprints,
  Camera,
  TreePine,
  Mountain,
  Tent,
  Fish,
  Wind,
  Umbrella,
  ArrowRight,
} from "lucide-react";
import dynamic from "next/dynamic";
import WeatherWidget from "./WeatherWidget";
import { isSeaFort } from "@/lib/tides/konkanTides";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { useMarathiReader } from "@/hooks/useMarathiReader";
import { getTravelLogistics } from "@/lib/travelLogistics";
import { trackGAEvent } from "@/lib/analytics";
import type { DestinationFaqItem, RelatedDestinationLink } from "@/lib/destinationSeo";

// Code-split tab panels to keep destination initial payload featherweight
const NearbyListings = dynamic(() => import("./NearbyListings"), {
  ssr: false,
  loading: () => <div className="h-32 bg-[#edf3eb] rounded-2xl animate-pulse" />,
});

const TideStatusCard = dynamic(() => import("@/components/travel/TideStatusCard"), {
  ssr: false,
});

const ReviewList = dynamic(() => import("@/components/reviews/ReviewList"), {
  ssr: false,
});

interface DestinationTabsProps {
  dest: any;
  category?: { emoji: string; label: string; value: string } | null;
  season: { short: string; detail: string };
  mapsUrl: string;
  relatedLinks?: RelatedDestinationLink[];
  faqs?: DestinationFaqItem[];
}

function HighlightIcon({ text }: { text: string }) {
  const t = text.toLowerCase();
  if (t.includes("beach") || t.includes("shore") || t.includes("coast") || t.includes("sand"))
    return <Waves size={15} className="text-[#1b4329]" />;
  if (t.includes("fort") || t.includes("castle") || t.includes("histor") || t.includes("temple"))
    return <Castle size={15} className="text-[#1b4329]" />;
  if (t.includes("trek") || t.includes("hike") || t.includes("walk") || t.includes("trail"))
    return <Footprints size={15} className="text-[#1b4329]" />;
  if (t.includes("view") || t.includes("sunset") || t.includes("scenic") || t.includes("photo"))
    return <Camera size={15} className="text-[#1b4329]" />;
  if (t.includes("forest") || t.includes("nature") || t.includes("green") || t.includes("grove"))
    return <TreePine size={15} className="text-[#1b4329]" />;
  if (t.includes("mountain") || t.includes("hill") || t.includes("peak") || t.includes("cliff"))
    return <Mountain size={15} className="text-[#1b4329]" />;
  if (t.includes("boat") || t.includes("ferry") || t.includes("cruise") || t.includes("backwater"))
    return <Ship size={15} className="text-[#1b4329]" />;
  if (t.includes("camp") || t.includes("stay") || t.includes("night") || t.includes("resort"))
    return <Tent size={15} className="text-[#1b4329]" />;
  if (t.includes("fish") || t.includes("seafood") || t.includes("scuba") || t.includes("snorkel") || t.includes("coral"))
    return <Fish size={15} className="text-[#1b4329]" />;
  if (t.includes("wind") || t.includes("breeze") || t.includes("air"))
    return <Wind size={15} className="text-[#1b4329]" />;
  if (t.includes("rain") || t.includes("monsoon") || t.includes("waterfall") || t.includes("water"))
    return <Umbrella size={15} className="text-[#1b4329]" />;
  return <Compass size={15} className="text-[#1b4329]" />;
}

function ScrollDeferredSection({
  children,
  placeholder,
  rootMargin = "250px",
}: {
  children: React.ReactNode;
  placeholder?: React.ReactNode;
  rootMargin?: string;
}) {
  const [isInView, setIsInView] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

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
  }, [rootMargin]);

  return (
    <div ref={containerRef}>
      {isInView ? (
        children
      ) : (
        placeholder || (
          <div className="bg-white rounded-2xl p-5 border border-[#d6e2d4] shadow-xs animate-pulse space-y-3">
            <div className="h-4 w-36 bg-[#dce7db] rounded" />
            <div className="h-16 bg-[#edf3eb] rounded-xl" />
          </div>
        )
      )}
    </div>
  );
}

export default function DestinationTabs({
  dest,
  category,
  season,
  mapsUrl,
  relatedLinks = [],
  faqs = [],
}: DestinationTabsProps) {
  const [activeTab, setActiveTab] = useState<string>("section-overview");
  const [showAllWarnings, setShowAllWarnings] = useState(false);
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [showAllFood, setShowAllFood] = useState(false);

  // Professional Marathi reader integration
  const howToReachStr = typeof dest.howToReach === "string" ? dest.howToReach : "";
  const byRoadStr = typeof dest.howToReach === "object" ? dest.howToReach?.byRoad : "";
  const byTrainStr = typeof dest.howToReach === "object" ? dest.howToReach?.byTrain : "";
  const byAirStr = typeof dest.howToReach === "object" ? dest.howToReach?.byAir : "";

  const { isMarathi, loading: translating, toggleLanguage, getField } = useMarathiReader(
    {
      description: dest.description,
      howToReach: howToReachStr,
      byRoad: byRoadStr,
      byTrain: byTrainStr,
      byAir: byAirStr,
    },
    `${dest.name} Konkan Destination Guide`
  );

  const isClickingRef = useRef(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabContainerRef = useRef<HTMLDivElement | null>(null);

  // Tab definitions inspired by Flipkart product specs & details navigation
  const tabs = [
    { id: "section-overview", label: "Overview" },
    { id: "section-specs", label: "Specifications" },
    { id: "section-activities", label: "To-Do & Food" },
    { id: "section-transit", label: "How to Reach" },
    ...(dest.warnings && dest.warnings.length > 0
      ? [{ id: "section-advisory", label: "Advisory" }]
      : []),
    { id: "section-stays", label: "Stays & Nearby" },
    { id: "section-reviews", label: "Reviews" },
  ];

  // Auto-scroll active tab into horizontal view so it never gets cut off
  const ensureTabVisible = (tabId: string) => {
    const btn = tabRefs.current[tabId];
    if (btn && tabContainerRef.current) {
      btn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  };

  // ScrollSpy: observe sections as user scrolls vertically
  useEffect(() => {
    const handleScroll = () => {
      if (isClickingRef.current) return;
      const scrollPosition = window.scrollY + 140;

      for (let i = tabs.length - 1; i >= 0; i--) {
        const el = document.getElementById(tabs[i].id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (scrollPosition >= top) {
            if (activeTab !== tabs[i].id) {
              setActiveTab(tabs[i].id);
              ensureTabVisible(tabs[i].id);
            }
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [activeTab, tabs]);

  const scrollToSection = (id: string) => {
    isClickingRef.current = true;
    setActiveTab(id);
    ensureTabVisible(id);

    const element = document.getElementById(id);
    if (element) {
      const stickyBarOffset = 64; // Height of sticky bar + buffer
      const y =
        element.getBoundingClientRect().top +
        window.pageYOffset -
        stickyBarOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }

    setTimeout(() => {
      isClickingRef.current = false;
    }, 600);
  };

  const cleanDistance = (dist?: string) => {
    if (!dist) return "";
    return dist
      .replace(/^approximately\s+/i, "~")
      .replace(/\s*away$/i, "")
      .trim();
  };

  const getPlaceDestinationSlug = (name: string, placeSlug?: string) => {
    if (placeSlug) return placeSlug;
    const n = name.toLowerCase();

    // Direct mappings to site destination pages
    if (n.includes("aare-ware") || n.includes("are ware")) return "aare-ware-beach";
    if (n.includes("jaigad")) return "jaigad-fort";
    if (n.includes("ratnagiri")) return "ratnagiri";
    if (n.includes("bhandarpule")) return "bhandarpule-beach";
    if (n.includes("prachin konkan")) return "prachin-konkan";
    if (n.includes("malgund")) return "malgund";
    if (n.includes("kolaba")) return "kolaba-fort";
    if (n.includes("varsoli")) return "varsoli-beach";
    if (n.includes("akshi")) return "akshi-beach";
    if (n.includes("nagaon")) return "nagaon-beach";
    if (n.includes("kihim")) return "kihim-beach";
    if (n.includes("awas")) return "awas-beach";
    if (n.includes("kashid")) return "kashid";
    if (n.includes("korlai")) return "korlai-fort";
    if (n.includes("revdanda")) return "revdanda-fort-beach";
    if (n.includes("devgad beach")) return "devgad-beach";
    if (n.includes("devgad harbour") || n.includes("devgad harbor") || n.includes("devgad port")) return "devgad-harbour";
    if (n.includes("devgad fort")) return "devgad-fort";
    if (n.includes("devgad")) return "devgad-beach";
    if (n.includes("mithmumbari") || n.includes("mithmumbare")) return "mithmumbari-beach";
    if (n.includes("vijaydurg")) return "vijaydurg-fort";
    if (n.includes("sindhudurg")) return "sindhudurg-fort";
    if (n.includes("devbag")) return "devbag";
    if (n.includes("tarkarli")) return "tarkarli";
    if (n.includes("bhogwe") || n.includes("bhogave")) return "bhogwe-beach";
    if (n.includes("malvan")) return "malvan";
    if (n.includes("harihareshwar")) return "harihareshwar";
    if (n.includes("shrivardhan") || n.includes("srivardhan")) return "shrivardhan";
    if (n.includes("diveagar")) return "diveagar";
    if (n.includes("murud")) return "murud-janjira";
    if (n.includes("velneshwar")) return "velneshwar";
    if (n.includes("guhagar")) return "guhagar";
    if (n.includes("kunkeshwar")) return "kunkeshwar-beach";
    if (n.includes("alibaug") || n.includes("alibag")) return "alibaug-beach";
    if (n.includes("ganpatipule")) return "ganpatipule-beach";
    if (n.includes("velas")) return "velas-beach";
    if (n.includes("bankot")) return "bankot-fort";
    if (n.includes("kelshi")) return "kelshi-beach";
    if (n.includes("anjarle")) return "anjarle";
    if (n.includes("mandangad")) return "mandangad";
    if (n.includes("harnai") || n.includes("suvarnadurg")) return "harnai";
    if (n.includes("dapoli")) return "dapoli";
    if (n.includes("kolad")) return "kolad";
    if (n.includes("sawantwadi")) return "sawantwadi";
    if (n.includes("amboli")) return "amboli";
    if (n.includes("achara") || n.includes("achra")) return "achra";
    if (n.includes("marleshwar")) return "marleshwar";
    if (n.includes("raigad")) return "raigad-fort";
    if (n.includes("parshuram") || n.includes("chiplun")) return "chiplun-parshuram";
    if (n.includes("vengurla")) return "vengurla";

    return n.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  };

  return (
    <div className="space-y-4">
      {/* ── Sticky Pill Tabs Bar with Language Switcher ── */}
      <div className="sticky top-0 z-30 bg-[#edf3eb]/95 lg:bg-white/95 backdrop-blur-md py-2.5 -mx-5 px-5 lg:mx-0 lg:px-3 lg:rounded-2xl border-b lg:border border-[#d6e2d4]/80 shadow-xs flex items-center justify-between gap-2">
        <div
          ref={tabContainerRef}
          className="flex items-center gap-2 overflow-x-auto scrollbar-none scroll-smooth pb-0.5 flex-1 min-w-0"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                onClick={() => scrollToSection(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-[#142607] text-white shadow-sm"
                    : "bg-white text-[#334637] border border-[#d6e2d4] hover:bg-[#edf3eb]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Marathi Reader Switch */}
        <LanguageToggle
          variant="compact"
          isMarathi={isMarathi}
          onToggle={toggleLanguage}
          loading={translating}
          className="shrink-0"
        />
      </div>

      {/* ── 1. SECTION: OVERVIEW (Flipkart "Description" Box) ── */}
      <section id="section-overview" className="scroll-mt-20 space-y-3.5">
        {/* Real-time Tide & Sea Fort accessibility tracker (for coastal/island forts) */}
        {isSeaFort(dest.slug || dest.name) && (
          <TideStatusCard fortSlugOrName={dest.slug || dest.name} />
        )}

        {isMarathi && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-bold">
            <span>🚩</span>
            <span>माहिती शुद्ध मराठीत वाचत आहात (Reading in Marathi)</span>
          </div>
        )}

        {dest.description && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] mb-2 flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#B7895A]" /> {isMarathi ? `${dest.name} बद्दल माहिती` : `About ${dest.name}`}
            </h2>
            <p className="text-[13px] text-[#3d5343] leading-relaxed">
              {getField("description") || dest.description}
            </p>
          </div>
        )}
      </section>

      {/* ── 2. SECTION: SPECIFICATIONS & DETAILS (Flipkart 2-Column Specs Table) ── */}
      <section id="section-specs" className="scroll-mt-20 space-y-3.5">
        <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs">
          <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] mb-3 flex items-center gap-1.5">
            <Info size={13} className="text-[#2D6A4F]" /> Key Details & Specifications
          </h2>
          <div className="divide-y divide-[#edf3eb] text-xs">
            {/* Region */}
            <div className="py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                <MapPin size={13} className="text-[#2D6A4F]" /> Region
              </span>
              <span className="font-semibold text-[#102416] text-right">
                {dest.region}, Konkan (MH)
              </span>
            </div>

            {/* Category */}
            {category && (
              <div className="py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                  <Compass size={13} className="text-[#2D6A4F]" /> Category
                </span>
                <span className="font-semibold text-[#102416] text-right">
                  {category.emoji} {category.label}
                </span>
              </div>
            )}

            {/* Best Season */}
            <div className="py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                <Sun size={13} className="text-[#2D6A4F]" /> Best Season
              </span>
              <div className="text-right">
                <span className="font-semibold text-[#102416] block">{season.short}</span>
                {season.detail && (
                  <span className="text-[11px] text-[#5c7762] block mt-0.5 line-clamp-2">
                    {season.detail}
                  </span>
                )}
              </div>
            </div>

            {/* Ideal Duration */}
            <div className="py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                <Calendar size={13} className="text-[#2D6A4F]" /> Ideal Stay
              </span>
              <span className="font-semibold text-[#102416] text-right">
                2–3 Days Trip
              </span>
            </div>

            {/* Timings */}
            {dest.timings && (
              <div className="py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                  <Clock size={13} className="text-[#2D6A4F]" /> Timings
                </span>
                <span className="font-semibold text-[#102416] text-right">
                  {dest.timings}
                </span>
              </div>
            )}

            {/* Entry / Fee */}
            {dest.entryFee && (
              <div className="py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#68826e] font-medium w-28 shrink-0 flex items-center gap-1.5">
                  <Ticket size={13} className="text-[#2D6A4F]" /> Entry / Fee
                </span>
                <span className="font-semibold text-[#102416] text-right max-w-[200px]">
                  {dest.entryFee}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Top Highlights (Compact cards carousel) */}
        {dest.highlights && dest.highlights.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#4d6b53]">
                Top Highlights
              </span>
              <span className="text-[10px] text-[#69846f]">Scroll →</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {dest.highlights.map((h: string, idx: number) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl p-2.5 flex flex-col justify-between min-w-[130px] h-[78px] border border-[#d6e2d4] shadow-2xs shrink-0 hover:bg-[#f6faf5] transition-colors"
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

        {/* Tags */}
        {dest.tags && dest.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-0.5">
            {dest.tags.map((tag: string, idx: number) => (
              <span
                key={idx}
                className="px-2.5 py-1 bg-white rounded-full text-[11px] font-semibold text-[#2f4a36] border border-[#d6e2d4]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* ── 3. SECTION: TO-DO & FOOD (Compact, Engaging List Blocks) ── */}
      <section id="section-activities" className="scroll-mt-20 space-y-3.5">
        {/* Things to Do */}
        {dest.thingsToDo && dest.thingsToDo.length > 0 && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] mb-3 flex items-center gap-1.5">
              <Compass size={13} className="text-[#2D6A4F]" /> Top Things to Do
            </h2>
            <div className="space-y-2">
              {(showAllActivities
                ? dest.thingsToDo
                : dest.thingsToDo.slice(0, 4)
              ).map((todo: string, idx: number) => (
                <div
                  key={idx}
                  className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0] flex items-start gap-2.5"
                >
                  <div className="w-5 h-5 rounded-full bg-[#dce7da] text-[#142e1b] font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <span className="text-xs text-[#334637] leading-relaxed font-medium">
                    {todo}
                  </span>
                </div>
              ))}
            </div>

            {dest.thingsToDo.length > 4 && (
              <button
                onClick={() => setShowAllActivities(!showAllActivities)}
                className="text-xs font-bold text-[#2D6A4F] hover:underline flex items-center gap-1 mt-2.5 pt-1.5 border-t border-[#edf3eb] w-full justify-center"
              >
                {showAllActivities ? (
                  <>Show less <ChevronUp size={12} /></>
                ) : (
                  <>View all {dest.thingsToDo.length} activities ({dest.thingsToDo.length - 4} more) <ChevronDown size={12} /></>
                )}
              </button>
            )}
          </div>
        )}

        {/* Local Food to Try */}
        {dest.foodToTry && dest.foodToTry.length > 0 && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#B7895A] mb-3 flex items-center gap-1.5">
              <Utensils size={13} className="text-[#B7895A]" /> Authentic Food to Taste
            </h2>
            <div className="space-y-2">
              {(showAllFood
                ? dest.foodToTry
                : dest.foodToTry.slice(0, 4)
              ).map((food: string, idx: number) => (
                <div
                  key={idx}
                  className="p-2.5 bg-[#fcf9f5] rounded-xl border border-[#efe6dc] text-xs text-[#423326] leading-relaxed flex items-start gap-2.5"
                >
                  <span className="text-sm">🍽️</span>
                  <span className="font-medium text-[#2d2116]">{food}</span>
                </div>
              ))}
            </div>

            {dest.foodToTry.length > 4 && (
              <button
                onClick={() => setShowAllFood(!showAllFood)}
                className="text-xs font-bold text-[#B7895A] hover:underline flex items-center gap-1 mt-2.5 pt-1.5 border-t border-[#fcf4ec] w-full justify-center"
              >
                {showAllFood ? (
                  <>Show less <ChevronUp size={12} /></>
                ) : (
                  <>View all {dest.foodToTry.length} specialities ({dest.foodToTry.length - 4} more) <ChevronDown size={12} /></>
                )}
              </button>
            )}
          </div>
        )}
      </section>

      {/* ── 4. SECTION: HOW TO REACH & MAP ── */}
      <section id="section-transit" className="scroll-mt-20 space-y-3.5">
        {dest.howToReach && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs space-y-3">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
              <Navigation size={13} className="text-[#2D6A4F]" /> {isMarathi ? "येथे कसे पोहोचावे" : "How to Reach"}
            </h2>
            {typeof dest.howToReach === "string" ? (
              <p className="text-[13px] text-[#3d5343] leading-relaxed">
                {getField("howToReach") || dest.howToReach}
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {dest.howToReach.byRoad && (
                  <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0] flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-[#dce7da] flex items-center justify-center shrink-0 mt-0.5">
                      <Car size={13} className="text-[#2D6A4F]" />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-[#142e1b] block mb-0.5">{isMarathi ? "रस्त्याने" : "By Road"}</span>
                      <p className="text-[#3d5343] leading-relaxed">{getField("byRoad") || dest.howToReach.byRoad}</p>
                    </div>
                  </div>
                )}
                {dest.howToReach.byTrain && (
                  <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0] flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-[#dce7da] flex items-center justify-center shrink-0 mt-0.5">
                      <Train size={13} className="text-[#2D6A4F]" />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-[#142e1b] block mb-0.5">{isMarathi ? "रेल्वेने" : "By Train"}</span>
                      <p className="text-[#3d5343] leading-relaxed">{getField("byTrain") || dest.howToReach.byTrain}</p>
                    </div>
                  </div>
                )}
                {dest.howToReach.byAir && (
                  <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0] flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-[#dce7da] flex items-center justify-center shrink-0 mt-0.5">
                      <Ship size={13} className="text-[#2D6A4F]" />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-[#142e1b] block mb-0.5">{isMarathi ? "विमानाने" : "By Air"}</span>
                      <p className="text-[#3d5343] leading-relaxed">{getField("byAir") || dest.howToReach.byAir}</p>
                    </div>
                  </div>
                )}
                {dest.howToReach.byFerry && (
                  <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0] flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-[#dce7da] flex items-center justify-center shrink-0 mt-0.5">
                      <Ship size={13} className="text-[#2D6A4F]" />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-[#142e1b] block mb-0.5">By Ferry</span>
                      <p className="text-[#3d5343] leading-relaxed">{dest.howToReach.byFerry}</p>
                    </div>
                  </div>
                )}
                {dest.howToReach.tip && (
                  <div className="p-2.5 bg-[#fefce8] rounded-xl border border-[#fef08a] flex items-start gap-2">
                    <Info size={13} className="text-[#a16207] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-[#713f12] leading-snug">
                      <span className="font-bold">Insider Tip: </span>
                      {dest.howToReach.tip}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mumbai & Pune Distance + Ro-Pax Ferry Shortcut (GEO / Weekend Planner Block) */}
        {(() => {
          const logistics = getTravelLogistics(dest.slug || "", dest.name, dest.region || "");
          return (
            <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
                  <Car size={13} className="text-[#2D6A4F]" /> Mumbai &amp; Pune Distance
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D6A4F] block">
                    From Mumbai
                  </span>
                  <span className="font-bold text-[#142e1b] mt-0.5 block">
                    {logistics.fromMumbai}
                  </span>
                </div>
                <div className="p-2.5 bg-[#f8faf7] rounded-xl border border-[#e2eae0]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D6A4F] block">
                    From Pune
                  </span>
                  <span className="font-bold text-[#142e1b] mt-0.5 block">
                    {logistics.fromPune}
                  </span>
                </div>
              </div>

              {logistics.ferryShortcut && (
                <div className="p-2.5 rounded-xl bg-[#0f766e]/10 border border-[#0f766e]/25 flex items-start justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#0f766e] flex items-center gap-1.5">
                      <Ship size={13} />
                      <span>{logistics.ferryShortcut.title}</span>
                    </p>
                    <p className="text-[11px] text-[#334637] leading-snug">
                      {logistics.ferryShortcut.detail}
                    </p>
                  </div>
                  <Link
                    href={logistics.ferryShortcut.href}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0f766e] text-white text-[10px] font-bold shrink-0 hover:bg-[#0d655e] transition-colors"
                  >
                    Timings
                  </Link>
                </div>
              )}
            </div>
          );
        })()}

        {/* Google Maps Location Card */}
        <PlaceActions slug={dest.slug} google={mapsUrl}/>
        <GuideTools slug={dest.slug} title={dest.name} region={dest.region}
          body={[dest.description,...(dest.warnings||[])].filter(Boolean).join("\n")}/>
      </section>

      {/* ── 5. SECTION: TRAVELER ADVISORY (Compact, High-Impact Safety Alert) ── */}
      {dest.warnings && dest.warnings.length > 0 && (
        <section id="section-advisory" className="scroll-mt-20">
          <div className="bg-[#fffbeb] rounded-xl p-3.5 border border-[#fed7aa] shadow-xs">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wider uppercase text-[#c2410c] flex items-center gap-1.5">
                <AlertTriangle size={13} className="text-[#ea580c]" /> Traveler Safety Advisory
              </h2>
              <span className="text-[10px] font-bold text-[#ea580c] bg-[#fed7aa]/50 px-2 py-0.5 rounded-full">
                Important
              </span>
            </div>

            <div className="space-y-2">
              {(showAllWarnings ? dest.warnings : dest.warnings.slice(0, 3)).map(
                (warning: string, idx: number) => (
                  <div
                    key={idx}
                    className="p-2 bg-white/70 rounded-lg border border-[#fde68a] text-xs text-[#7c2d12] flex items-start gap-2 leading-relaxed"
                  >
                    <span className="text-[#ea580c] font-black text-xs shrink-0 mt-0.5">
                      •
                    </span>
                    <span className="flex-1">{warning}</span>
                  </div>
                )
              )}
            </div>

            {dest.warnings.length > 3 && (
              <button
                onClick={() => setShowAllWarnings(!showAllWarnings)}
                className="text-xs font-bold text-[#c2410c] hover:underline flex items-center gap-1 mt-2.5 pt-1.5 border-t border-[#fed7aa]/60 w-full justify-center transition-colors"
              >
                {showAllWarnings ? (
                  <>Show fewer safety tips <ChevronUp size={12} /></>
                ) : (
                  <>View all {dest.warnings.length} safety points ({dest.warnings.length - 3} more) <ChevronDown size={12} /></>
                )}
              </button>
            )}
          </div>
        </section>
      )}

      {/* ── 6. SECTION: STAYS & NEARBY PLACES ── */}
      <section id="section-stays" className="scroll-mt-20 space-y-3.5">
        {/* Where to Stay — Categorized & Structured */}
        {dest.stayOptions && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs space-y-3">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
              <Bed size={13} className="text-[#2D6A4F]" /> Stay Options & Recommendations
            </h2>

            {/* Quick Category Badges */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 bg-[#f8faf7] rounded-lg border border-[#e2eae0] text-center">
                <span className="text-base block mb-0.5">🏨</span>
                <span className="text-[10px] font-bold text-[#142e1b] block">Beachfront</span>
                <span className="text-[9px] text-[#63806a]">Resorts & MTDC</span>
              </div>
              <div className="p-2 bg-[#f8faf7] rounded-lg border border-[#e2eae0] text-center">
                <span className="text-base block mb-0.5">🏡</span>
                <span className="text-[10px] font-bold text-[#142e1b] block">Homestays</span>
                <span className="text-[9px] text-[#63806a]">Local Meals</span>
              </div>
              <div className="p-2 bg-[#f8faf7] rounded-lg border border-[#e2eae0] text-center">
                <span className="text-base block mb-0.5">🛏️</span>
                <span className="text-[10px] font-bold text-[#142e1b] block">Budget Inns</span>
                <span className="text-[9px] text-[#63806a]">Near Temple</span>
              </div>
            </div>

            <p className="text-xs text-[#3d5343] leading-relaxed pt-1">
              {dest.stayOptions}
            </p>
          </div>
        )}

        {/* Nearby Places to Visit — With Actionable "View" Button! */}
        {dest.nearbyPlaces && dest.nearbyPlaces.length > 0 && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
                <Compass size={13} className="text-[#2D6A4F]" /> Nearby Places to Visit
              </h2>
              <span className="text-[10px] font-semibold text-[#66826c]">
                Tap &lsquo;View&rsquo; to navigate
              </span>
            </div>

            <div className="space-y-2.5">
              {(showAllPlaces
                ? dest.nearbyPlaces
                : dest.nearbyPlaces.slice(0, 4)
              ).map((place: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 bg-[#f8faf7] rounded-xl border border-[#e0e9df] flex items-start justify-between gap-3 hover:border-[#2D6A4F]/40 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="text-xs font-bold text-[#142e1b]">{place.name}</p>
                      {place.distance && (
                        <span className="px-2 py-0.5 bg-white text-[#2D6A4F] font-bold text-[10px] rounded-md border border-[#d6e2d4] shrink-0 shadow-2xs">
                          {cleanDistance(place.distance)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#556e5a] leading-relaxed line-clamp-2">
                      {place.why}
                    </p>
                  </div>

                  {/* Actionable View Button navigating to destination on our site */}
                  <Link
                    href={`/destinations/${getPlaceDestinationSlug(place.name, place.slug)}`}
                    onClick={() =>
                      trackGAEvent("nearby_place_click", {
                        source: dest.slug,
                        item_name: place.name,
                        region: dest.region,
                      })
                    }
                    className="px-3 py-1.5 bg-[#142607] hover:bg-[#2D6A4F] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition-all mt-0.5"
                    aria-label={`View ${place.name} on Visit Kokan`}
                  >
                    <span>View</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              ))}
            </div>

            {dest.nearbyPlaces.length > 4 && (
              <button
                onClick={() => setShowAllPlaces(!showAllPlaces)}
                className="text-xs font-bold text-[#2D6A4F] hover:underline flex items-center gap-1 mt-3 pt-2 border-t border-[#edf3eb] w-full justify-center transition-colors"
              >
                {showAllPlaces ? (
                  <>Show fewer places <ChevronUp size={12} /></>
                ) : (
                  <>View all {dest.nearbyPlaces.length} nearby places ({dest.nearbyPlaces.length - 4} more) <ChevronDown size={12} /></>
                )}
              </button>
            )}
          </div>
        )}

        {/* Weather Widget (Loaded on Scroll) */}
        <ScrollDeferredSection
          placeholder={
            <div className="bg-white rounded-xl p-4 border border-[#d6e2d4] shadow-xs animate-pulse space-y-3">
              <div className="flex justify-between items-center">
                <div className="h-4 w-32 bg-[#dce7db] rounded" />
                <div className="h-6 w-20 bg-[#edf3eb] rounded-full" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-14 bg-[#edf3eb] rounded-xl" />
                <div className="h-14 bg-[#edf3eb] rounded-xl" />
                <div className="h-14 bg-[#edf3eb] rounded-xl" />
              </div>
            </div>
          }
        >
          <WeatherWidget key={dest.slug} region={dest.region} bestSeason={season.short} slug={dest.slug} />
        </ScrollDeferredSection>

        {/* Nearby Stays & Experiences (Loaded on Scroll) */}
        <div className="pt-1">
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#102416]">
              Nearby Stays & Experiences
            </h2>
            <span className="text-[10px] text-[#69846f]">Scroll →</span>
          </div>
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
            <NearbyListings region={dest.region} currentSlug={dest.slug} destinationName={dest.name} />
          </ScrollDeferredSection>
        </div>

        {/* Related Guides, Ferry Shortcuts & Internal Discovery */}
        {relatedLinks.length > 0 && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs space-y-3">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
              <Compass size={13} className="text-[#2D6A4F]" /> Explore Related Guides &amp; Routes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() =>
                    trackGAEvent("destination_card_click", {
                      source: `related_${dest.slug}`,
                      item_name: link.label,
                      region: dest.region,
                    })
                  }
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#e0e9df] bg-[#f8faf7] px-3 py-2.5 hover:border-[#2D6A4F]/50 hover:bg-[#edf3eb]/60 transition-colors group"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D6A4F] block">
                      {link.tag}
                    </span>
                    <span className="text-xs font-bold text-[#142e1b] group-hover:text-[#2D6A4F] truncate block">
                      {link.label}
                    </span>
                  </div>
                  <ChevronRight size={14} className="text-[#2D6A4F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Destination FAQs (Matches FAQPage JSON-LD) */}
        {faqs.length > 0 && (
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#d6e2d4] shadow-xs space-y-3">
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
              <Info size={13} className="text-[#2D6A4F]" /> Frequently Asked Questions
            </h2>
            <div className="space-y-2.5">
              {faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-xl border border-[#e0e9df] bg-[#f8faf7] p-3 space-y-1"
                >
                  <h3 className="text-xs font-bold text-[#142e1b]">
                    {faq.question}
                  </h3>
                  <p className="text-xs text-[#3d5343] leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── 7. REVIEWS & RATINGS SECTION (Loaded on Scroll) ── */}
      <section id="section-reviews" className="scroll-mt-20 space-y-3.5 pt-2">
        <ScrollDeferredSection
          placeholder={
            <div className="bg-white rounded-2xl p-5 border border-[#d6e2d4] shadow-xs animate-pulse space-y-3">
              <div className="h-4 w-36 bg-[#dce7db] rounded" />
              <div className="h-20 bg-[#edf3eb] rounded-xl" />
            </div>
          }
        >
          <ReviewList
            targetType="destination"
            targetId={dest.slug}
            targetName={dest.name}
          />
        </ScrollDeferredSection>
      </section>
    </div>
  );
}
