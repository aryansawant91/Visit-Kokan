"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  ArrowRight,
  Sparkles,
  Home,
  ShoppingBag,
  Compass,
  MapPin,
  ShieldCheck,
  Mail,
  MessageCircle,
} from "lucide-react";

interface PlatformContext {
  regions: string[];
  guidesCount: number;
  sampleListings: Array<{
    id: string;
    slug?: string;
    title: string;
    region?: string;
    pricePerNight?: number;
  }>;
}

export default function VendorRegisterPage() {
  const { user, profile, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [platform, setPlatform] = useState<PlatformContext>({
    regions: ["Sindhudurg", "Ratnagiri", "Raigad"],
    guidesCount: 0,
    sampleListings: [],
  });

  useEffect(() => {
    if (profile?.role === "vendor") {
      if (profile.vendorStatus === "approved") {
        router.replace("/vendor/dashboard");
      } else {
        router.replace("/vendor/pending");
      }
    }
    if (profile?.role === "admin") router.replace("/admin/dashboard");
  }, [profile, router]);

  useEffect(() => {
    let active = true;
    async function loadPlatformContext() {
      try {
        const [listingsRes, destinationsRes, treksRes] =
          await Promise.allSettled([
            fetch("/api/listings").then((r) => (r.ok ? r.json() : [])),
            fetch("/api/destinations").then((r) => (r.ok ? r.json() : [])),
            fetch("/api/treks").then((r) => (r.ok ? r.json() : [])),
          ]);

        const listings =
          listingsRes.status === "fulfilled" && Array.isArray(listingsRes.value)
            ? listingsRes.value
            : [];
        const destinations =
          destinationsRes.status === "fulfilled" &&
          Array.isArray(destinationsRes.value)
            ? destinationsRes.value
            : [];
        const treks =
          treksRes.status === "fulfilled" && Array.isArray(treksRes.value)
            ? treksRes.value
            : [];

        const regionSet = new Set<string>();
        [...listings, ...destinations].forEach((item: any) => {
          if (typeof item?.region === "string" && item.region.trim()) {
            regionSet.add(item.region.trim());
          }
        });

        const totalGuides = destinations.length + treks.length;

        if (active) {
          setPlatform({
            regions:
              regionSet.size > 0
                ? Array.from(regionSet).slice(0, 4)
                : ["Sindhudurg", "Ratnagiri", "Raigad"],
            guidesCount: totalGuides,
            // Only show live stays preview when there are enough listings to look established
            sampleListings:
              listings.length >= 2
                ? listings.slice(0, 3).map((l: any) => ({
                    id: l.id,
                    slug: l.slug,
                    title: l.title || l.name || "Verified Stay",
                    region: l.region,
                    pricePerNight: l.pricePerNight ?? l.price,
                  }))
                : [],
          });
        }
      } catch {
        // Keep clean defaults
      }
    }
    loadPlatformContext();
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);
    try {
      await signInWithGoogle({ asVendor: true });
    } catch (err: any) {
      console.error("Google vendor sign in error:", err);
      setError("Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-6 sm:py-12">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-100/70 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 text-2xl sm:text-3xl shadow-xs">
            🏡
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-kokan-green/10 text-kokan-green font-bold text-[11px] sm:text-xs rounded-full mb-2.5 sm:mb-3 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Official Host &amp; Vendor
            Partner Network
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-kokan-earth mb-2">
            Host Your Homestay &amp; Business on Visit Kokan
          </h1>
          <p className="text-kokan-earth/65 text-xs sm:text-base">
            Join Konkan&apos;s dedicated travel &amp; local commerce platform
            connecting travellers across {platform.regions.join(", ")} with
            authentic stays and regional products.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl px-4 py-3 text-sm flex items-center gap-2 max-w-2xl mx-auto">
            <span>⚠</span> {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Action Panel: First on mobile (above the fold), Right column on desktop */}
          <div className="order-1 lg:order-2 lg:col-span-5 space-y-4 lg:sticky lg:top-6">
            {user ? (
              <div className="bg-white rounded-3xl p-6 border border-kokan-sand/30 text-center space-y-4 shadow-xs">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-kokan-green bg-kokan-green/10 px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" /> Signed in
                </div>
                <p className="text-sm text-kokan-earth/70">
                  Signed in as{" "}
                  <span className="font-bold text-kokan-earth">
                    {profile?.email || user.email}
                  </span>
                </p>
                {profile?.role === "vendor" ? (
                  <Link
                    href={
                      profile.vendorStatus === "approved"
                        ? "/vendor/dashboard"
                        : "/vendor/pending"
                    }
                    className="flex items-center justify-center gap-2 w-full py-3.5 bg-kokan-green text-white rounded-full font-bold text-sm hover:bg-emerald-800 transition-all shadow-xs"
                  >
                    {profile.vendorStatus === "approved" ? (
                      <>
                        Go to Host Dashboard <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        View Application Status{" "}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Link>
                ) : (
                  <>
                    <p className="text-xs text-kokan-earth/55">
                      You are signed in as a traveler. Upgrade to a Host /
                      Vendor account below to list your property or products.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={googleLoading}
                      className="w-full flex items-center justify-center gap-3 py-3.5 bg-white border-2 border-kokan-sand/80 rounded-full font-bold text-sm text-kokan-earth hover:bg-gray-50 hover:border-kokan-earth/40 transition-all shadow-2xs active:scale-95 disabled:opacity-60"
                    >
                      {googleLoading ? (
                        <div className="w-5 h-5 border-2 border-kokan-green border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <svg width="18" height="18" viewBox="0 0 18 18">
                            <path
                              fill="#4285F4"
                              d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
                            />
                            <path
                              fill="#34A853"
                              d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"
                            />
                            <path
                              fill="#EA4335"
                              d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58z"
                            />
                          </svg>
                          <span>Upgrade to Vendor with Google</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 border border-kokan-sand/30 shadow-xs space-y-3">
                <h2 className="font-display font-bold text-lg text-kokan-earth text-center">
                  Start Hosting or Selling
                </h2>
                <p className="text-xs text-kokan-earth/60 text-center pb-1">
                  Quick registration — takes under 2 minutes
                </p>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading}
                  className="w-full flex items-center justify-center gap-3 py-3.5 bg-white border-2 border-kokan-sand/80 rounded-full font-bold text-sm text-kokan-earth hover:bg-gray-50 hover:border-kokan-earth/40 transition-all shadow-2xs active:scale-95 disabled:opacity-60"
                >
                  {googleLoading ? (
                    <div className="w-5 h-5 border-2 border-kokan-green border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 18 18">
                        <path
                          fill="#4285F4"
                          d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
                        />
                        <path
                          fill="#34A853"
                          d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"
                        />
                        <path
                          fill="#EA4335"
                          d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58z"
                        />
                      </svg>
                      <span>Sign in with Google (Host / Vendor)</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-kokan-sand/50" />
                  <span className="text-xs text-kokan-earth/40 font-medium">
                    or register with email
                  </span>
                  <div className="flex-1 h-px bg-kokan-sand/50" />
                </div>

                <Link
                  href="/register?tab=vendor"
                  className="flex items-center justify-center gap-2 w-full py-3.5 bg-kokan-green text-white rounded-full font-bold text-sm hover:bg-emerald-800 transition-all shadow-xs active:scale-95 text-center"
                >
                  <span>Register as Host with Email</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/login?redirect=/vendor/dashboard"
                  className="flex items-center justify-center py-3 bg-white border border-kokan-sand/60 rounded-full text-xs sm:text-sm font-bold text-kokan-earth hover:bg-gray-50 transition-all text-center"
                >
                  Already a Host? Sign in to Dashboard
                </Link>
              </div>
            )}

            <div className="hidden lg:block bg-white rounded-2xl p-4 border border-kokan-sand/30 text-center text-xs text-kokan-earth/60 space-y-2">
              <p className="font-semibold text-kokan-earth">
                Need help listing your property?
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  href="https://wa.me/918432587706?text=Hi%20Visit%20Kokan%20Team!%20I%20want%20to%20list%20my%20homestay%20or%20business%20on%20Visit%20Kokan."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-white font-semibold hover:bg-[#1ebe5d] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Team
                </a>
                <a
                  href="mailto:konkanvisit@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-kokan-sand/60 text-kokan-green font-semibold hover:bg-kokan-green/5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              </div>
            </div>
          </div>

          {/* Details Column: Second on mobile, Left column on desktop */}
          <div className="order-2 lg:order-1 lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Strategic Platform Highlights */}
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  icon: Home,
                  title: "Stays & Wadas",
                  subtitle: "Homestays, cottages & beach villas",
                  href: "/listings",
                },
                {
                  icon: ShoppingBag,
                  title: "Local Products",
                  subtitle: "Mangoes, spices, cashews & crafts",
                  href: "/products",
                },
                {
                  icon: Compass,
                  title:
                    platform.guidesCount >= 20
                      ? `${Math.floor(platform.guidesCount / 10) * 10}+ Guides & Treks`
                      : "Guides & Treks",
                  subtitle: "Built-in discovery for travellers",
                  href: "/destinations",
                },
                {
                  icon: MapPin,
                  title: "Zero Listing Fee",
                  subtitle: "Free onboarding & quick review",
                  href: "/register?tab=vendor",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="bg-white rounded-2xl p-3.5 sm:p-4 border border-kokan-sand/30 hover:border-kokan-green/40 transition-all shadow-2xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-kokan-green/10 flex items-center justify-center mb-2">
                      <Icon className="w-4 h-4 text-kokan-green" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-kokan-earth">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-kokan-earth/60 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </Link>
                );
              })}
            </div>

            {/* Benefits Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-7 border border-kokan-sand/30 shadow-xs space-y-4">
              <h2 className="font-display font-bold text-base sm:text-lg text-kokan-earth">
                Why Host or Sell with Visit Kokan?
              </h2>
              <div className="space-y-3.5">
                {[
                  {
                    title: "Early Partner Advantage & Zero Listing Fee",
                    desc: "Get featured prominently across Konkan destination guides and search results with zero upfront listing charges.",
                  },
                  {
                    title: "Built-In Discovery Across Guides, Treks & AI",
                    desc: "Travellers planning trips with Konkan Mitra AI and exploring beaches, forts, and treks discover your stays and products directly.",
                  },
                  {
                    title: "Dedicated Host & Vendor Dashboard",
                    desc: "Update room availability, photo galleries, nightly pricing, product stock, and booking requests anytime.",
                  },
                  {
                    title: "Verified Accounts & Local Support",
                    desc: "Travellers sign in with verified accounts, and our team helps you set up an attractive profile.",
                  },
                ].map((benefit) => (
                  <div key={benefit.title} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-kokan-green flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-kokan-earth">
                        {benefit.title}
                      </h3>
                      <p className="text-xs text-kokan-earth/60 leading-relaxed">
                        {benefit.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3-Step Process */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-kokan-sand/30 shadow-xs">
              <h2 className="font-display font-bold text-base text-kokan-earth mb-4">
                How Partner Onboarding Works
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    step: "1",
                    title: "Register",
                    desc: "Sign in with Google or register with your email.",
                  },
                  {
                    step: "2",
                    title: "Add Details",
                    desc: "Submit your homestay, business, or product photos & rates.",
                  },
                  {
                    step: "3",
                    title: "Go Live",
                    desc: "Quick review and start receiving traveller bookings.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl bg-[#faf8f5] border border-kokan-sand/30 p-3.5"
                  >
                    <span className="inline-flex w-6 h-6 rounded-full bg-kokan-green text-white text-xs font-bold items-center justify-center mb-2">
                      {item.step}
                    </span>
                    <h3 className="text-sm font-bold text-kokan-earth">
                      {item.title}
                    </h3>
                    <p className="text-xs text-kokan-earth/60 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Stays Preview (only rendered when >= 2 real stays exist) */}
            {platform.sampleListings.length >= 2 && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-kokan-sand/30 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-kokan-earth">
                    Featured Stays on Visit Kokan
                  </h2>
                  <Link
                    href="/listings"
                    className="text-xs font-semibold text-kokan-green hover:underline"
                  >
                    View all stays →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {platform.sampleListings.map((item) => (
                    <Link
                      key={item.id}
                      href={item.slug ? `/listings/${item.slug}` : "/listings"}
                      className="rounded-2xl border border-kokan-sand/30 bg-[#faf8f5] p-3 hover:border-kokan-green/40 transition-colors"
                    >
                      <p className="text-xs font-bold text-kokan-earth truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-kokan-earth/55 mt-0.5 truncate">
                        {item.region || "Konkan"}
                      </p>
                      {item.pricePerNight ? (
                        <p className="text-xs font-bold text-kokan-green mt-1.5">
                          ₹{Number(item.pricePerNight).toLocaleString("en-IN")}
                          /night
                        </p>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Mobile Support Card */}
            <div className="lg:hidden bg-white rounded-2xl p-4 border border-kokan-sand/30 text-center text-xs text-kokan-earth/60 space-y-2">
              <p className="font-semibold text-kokan-earth">
                Need help listing your property?
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  href="https://wa.me/918432587706?text=Hi%20Visit%20Kokan%20Team!%20I%20want%20to%20list%20my%20homestay%20or%20business%20on%20Visit%20Kokan."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-white font-semibold hover:bg-[#1ebe5d] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Team
                </a>
                <a
                  href="mailto:konkanvisit@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-kokan-sand/60 text-kokan-green font-semibold hover:bg-kokan-green/5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="text-xs text-kokan-earth/50 hover:text-kokan-green transition-colors"
          >
            ← Return to Visit Kokan Home
          </Link>
        </div>
      </div>
    </div>
  );
}
