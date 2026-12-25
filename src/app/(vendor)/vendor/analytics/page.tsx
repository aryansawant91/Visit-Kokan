"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  MapPin,
  Package,
  Compass,
  RefreshCw,
  Plus,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function VendorAnalyticsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [listingsRes, productsRes] = await Promise.all([
        fetch(`/api/listings?vendorId=${user.uid}`).then((r) =>
          r.ok ? r.json() : []
        ),
        fetch(`/api/products?vendorId=${user.uid}`).then((r) =>
          r.ok ? r.json() : []
        ),
      ]);
      setListings(Array.isArray(listingsRes) ? listingsRes : []);
      setProducts(Array.isArray(productsRes) ? productsRes : []);
    } catch (err) {
      console.error("Failed to load vendor analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.uid) {
      loadAnalytics();
    }
  }, [user?.uid]);

  const liveListings = listings.filter((l) => l.approved || l.status === "approved");
  const liveProducts = products.filter((p) => p.approved || p.status === "approved");
  const regions = Array.from(
    new Set(
      [...listings, ...products]
        .map((item) => item?.region)
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
    )
  );

  return (
    <div className="space-y-6 pb-12 max-w-5xl">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="text-[#2ecc71]" size={24} />
            <span>Host Performance &amp; Catalog Summary</span>
          </h1>
          <p className="text-xs text-white/50 mt-1">
            Live overview of your approved properties, products, and regional presence on Visit Kokan
          </p>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white/80 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* ── Real Summary Stats ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#141414] rounded-2xl p-5 border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-white/50 text-xs">
            <span>Listed Stays &amp; Properties</span>
            <MapPin size={16} className="text-[#2ecc71]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {loading ? "…" : listings.length}
          </div>
          <p className="text-[11px] text-[#2ecc71] font-semibold">
            {liveListings.length} live on site
          </p>
        </div>

        <div className="bg-[#141414] rounded-2xl p-5 border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-white/50 text-xs">
            <span>Regional Products</span>
            <Package size={16} className="text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {loading ? "…" : products.length}
          </div>
          <p className="text-[11px] text-white/45">
            {liveProducts.length} approved &amp; active
          </p>
        </div>

        <div className="bg-[#141414] rounded-2xl p-5 border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-white/50 text-xs">
            <span>Regions Covered</span>
            <Compass size={16} className="text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {loading ? "…" : regions.length}
          </div>
          <p className="text-[11px] text-white/45 truncate">
            {regions.length > 0 ? regions.join(", ") : "No regions listed yet"}
          </p>
        </div>
      </div>

      {/* ── Live Catalog Breakdown ── */}
      <div className="bg-[#141414] rounded-3xl p-6 border border-white/5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Your Active &amp; Pending Items
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/vendor/listings/new"
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#2ecc71] text-black hover:bg-[#27ae60]"
            >
              <Plus size={14} /> Add Stay
            </Link>
            <Link
              href="/vendor/products/new"
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 text-white hover:bg-white/15"
            >
              <Plus size={14} /> Add Product
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-white/40 py-8 text-center">
            Loading your catalog data…
          </p>
        ) : listings.length === 0 && products.length === 0 ? (
          <div className="text-center py-10 rounded-2xl border border-dashed border-white/10 text-xs text-white/45">
            No stays or products added yet. Add your first listing or product to see live status here.
          </div>
        ) : (
          <div className="space-y-2.5">
            {listings.map((l) => {
              const live = l.approved || l.status === "approved";
              return (
                <div
                  key={`l-${l.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      🏡 {l.name || l.title}
                    </p>
                    <p className="text-xs text-white/45">
                      {l.region || "Konkan"} ·{" "}
                      {l.price
                        ? `₹${Number(l.price).toLocaleString("en-IN")}/${l.priceUnit || "night"}`
                        : "Price on request"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      live
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {live ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {live ? "Live" : "In Review"}
                  </span>
                </div>
              );
            })}

            {products.map((p) => {
              const live = p.approved || p.status === "approved";
              return (
                <div
                  key={`p-${p.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      📦 {p.name}
                    </p>
                    <p className="text-xs text-white/45">
                      {p.region || "Konkan"} · ₹
                      {Number(p.price ?? 0).toLocaleString("en-IN")} · Stock:{" "}
                      {p.stock ?? 0}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      live
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {live ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {live ? "Live" : "In Review"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
