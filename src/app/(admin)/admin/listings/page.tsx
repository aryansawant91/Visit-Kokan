"use client";

import { useEffect, useMemo, useState } from "react";
import { Listing } from "@/types/listing";
import { LISTING_CATEGORIES } from "@/constants/listingConstants";
import { DESTINATION_REGIONS } from "@/constants/destinationConstants";
import {
  Check,
  X,
  Eye,
  Clock,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

type Tab = "all" | "pending" | "approved" | "rejected";

export default function AdminListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState("");

  // Search, Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRegion, setFilterRegion] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const syncCache = (updated: Listing[]) => {
    try {
      sessionStorage.setItem("vk_admin_listings_cache", JSON.stringify(updated));
    } catch {}
  };

  const fetchListings = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/admin/listings");
      if (!res.ok) throw new Error("Failed to load listings");
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setListings(list);
      syncCache(list);
    } catch (err: any) {
      setFetchError(err?.message || "Could not load homestays & listings. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let hasCached = false;
    try {
      const cached = sessionStorage.getItem("vk_admin_listings_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setListings(parsed);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {}
    fetchListings(!hasCached);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setActionLoading(id);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (!res.ok) throw new Error("Failed to update listing status");
      const nextStatus = action === "approve" ? "approved" : "rejected";
      setListings((prev) => {
        const updated = prev.map((l) =>
          l.id === id
            ? { ...l, status: nextStatus as Listing["status"], approved: action === "approve" }
            : l
        );
        syncCache(updated);
        return updated;
      });
    } catch (err: any) {
      setFetchError(err?.message || "Failed to update listing");
    } finally {
      setActionLoading(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: listings.length,
      pending: listings.filter((l) => l.status === "pending").length,
      approved: listings.filter((l) => l.status === "approved").length,
      rejected: listings.filter((l) => l.status === "rejected").length,
    }),
    [listings]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((l) => {
      if (tab !== "all" && l.status !== tab) return false;
      if (
        filterRegion !== "all" &&
        (l.region || "").toLowerCase() !== filterRegion.toLowerCase()
      ) {
        return false;
      }
      if (filterCategory !== "all" && l.category !== filterCategory) {
        return false;
      }
      if (!q) return true;
      return (
        l.name?.toLowerCase().includes(q) ||
        l.region?.toLowerCase().includes(q) ||
        l.vendorName?.toLowerCase().includes(q) ||
        l.description?.toLowerCase().includes(q)
      );
    });
  }, [listings, tab, filterRegion, filterCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedListings = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tab, filterRegion, filterCategory, searchQuery, pageSize]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterRegion !== "all" ||
    filterCategory !== "all" ||
    tab !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setFilterRegion("all");
    setFilterCategory("all");
    setTab("all");
    setCurrentPage(1);
  };

  const TABS: { key: Tab; label: string; color: string }[] = [
    { key: "all", label: "All", color: "text-kokan-green bg-emerald-50 border-emerald-200" },
    { key: "pending", label: "Pending", color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
    { key: "approved", label: "Approved", color: "text-green-600 bg-green-50 border-green-200" },
    { key: "rejected", label: "Rejected", color: "text-red-500 bg-red-50 border-red-200" },
  ];

  return (
    <div className="min-h-screen bg-kokan-cream/30 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-kokan-earth font-playfair">
              Homestays &amp; Listings
            </h1>
            <p className="text-kokan-earth/50 text-sm mt-0.5">
              {listings.length} listing{listings.length !== 1 ? "s" : ""} total
              {hasActiveFilters ? ` · ${filtered.length} matching filters` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchListings(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 border border-kokan-sand/40 bg-white text-kokan-earth rounded-xl font-semibold text-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                tab === t.key
                  ? t.color
                  : "bg-white text-kokan-earth/50 border-kokan-sand/30 hover:text-kokan-earth"
              }`}
            >
              {t.label}
              <span className="ml-2 bg-black/10 px-1.5 py-0.5 rounded-full text-xs">
                {counts[t.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl border border-kokan-sand/30 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-kokan-earth/40"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stay name, host, region..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-kokan-sand/40 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-kokan-earth/40 hover:text-kokan-earth"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="px-3 py-2 rounded-xl border border-kokan-sand/40 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value="all">All Regions</option>
              {DESTINATION_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-kokan-sand/40 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value="all">All Categories</option>
              {LISTING_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-kokan-sand/20">
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-kokan-earth/60">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border border-kokan-sand/40 text-xs bg-white font-semibold text-kokan-earth"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-red-700 font-medium">
              <AlertCircle size={16} className="shrink-0" />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchListings(true)}
              className="px-3 py-1.5 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-kokan-sand/30 space-y-3">
            <Clock className="w-12 h-12 text-kokan-sand mx-auto" />
            <p className="text-kokan-earth/60 font-medium">
              {hasActiveFilters
                ? "No listings match your search or filters"
                : `No ${tab === "all" ? "" : tab} listings`}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 bg-kokan-green text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-semibold text-kokan-earth/60">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}{" "}
                listing{filtered.length !== 1 ? "s" : ""}
              </p>
              {totalPages > 1 && (
                <span className="text-xs font-semibold text-kokan-earth/60">
                  Page {safePage} of {totalPages}
                </span>
              )}
            </div>

            {paginatedListings.map((listing) => {
              const category = LISTING_CATEGORIES.find(
                (c) => c.value === listing.category
              );
              return (
                <div
                  key={listing.id}
                  className="bg-white rounded-2xl p-4 border border-kokan-sand/30 flex items-center gap-4"
                >
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-kokan-sand/20 flex-shrink-0">
                    {listing.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={listing.images[0]}
                        alt={listing.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">
                        {category?.emoji ?? "📍"}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-kokan-earth truncate">
                        {listing.name}
                      </h3>
                      <span className="text-xs bg-kokan-sand/30 text-kokan-earth/60 px-2 py-0.5 rounded-full flex-shrink-0">
                        {category?.emoji} {category?.label}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          listing.status === "approved"
                            ? "bg-green-50 text-green-600 border border-green-200"
                            : listing.status === "rejected"
                            ? "bg-red-50 text-red-500 border border-red-200"
                            : "bg-yellow-50 text-yellow-600 border border-yellow-200"
                        }`}
                      >
                        {listing.status}
                      </span>
                      {listing.addedByAdmin && (
                        <span className="text-xs bg-kokan-green/10 text-kokan-green px-2 py-0.5 rounded-full font-medium">
                          Admin Added
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-kokan-earth/50 mt-0.5 truncate">
                      {listing.description}
                    </p>
                    <div className="flex items-center gap-4 mt-1.5 flex-wrap">
                      {listing.price && (
                        <span className="text-kokan-green font-semibold text-sm">
                          ₹{listing.price.toLocaleString("en-IN")}{" "}
                          <span className="font-normal text-kokan-earth/40">
                            {listing.priceUnit}
                          </span>
                        </span>
                      )}
                      <span className="text-xs text-kokan-earth/40">{listing.region}</span>
                      <span className="text-xs text-kokan-earth/40">
                        by {listing.vendorName ?? "Visit Kokan Team"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link
                      href={`/listings/${listing.slug}`}
                      target="_blank"
                      className="p-2 rounded-xl border border-kokan-sand/40 hover:bg-kokan-sand/10 transition-colors"
                    >
                      <Eye className="w-4 h-4 text-kokan-earth/60" />
                    </Link>

                    {listing.status === "pending" && (
                      <>
                        <button
                          onClick={() => handleAction(listing.id, "reject")}
                          disabled={actionLoading === listing.id}
                          className="p-2 rounded-xl border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <X className="w-4 h-4 text-red-500" />
                        </button>
                        <button
                          onClick={() => handleAction(listing.id, "approve")}
                          disabled={actionLoading === listing.id}
                          className="p-2 rounded-xl border border-green-200 hover:bg-green-50 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {actionLoading === listing.id ? (
                            <div className="w-4 h-4 border-2 border-kokan-green border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Check className="w-4 h-4 text-green-600" />
                          )}
                        </button>
                      </>
                    )}

                    {listing.status === "approved" && (
                      <button
                        onClick={() => handleAction(listing.id, "reject")}
                        disabled={actionLoading === listing.id}
                        className="px-3 py-1.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-500 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Revoke
                      </button>
                    )}

                    {listing.status === "rejected" && (
                      <button
                        onClick={() => handleAction(listing.id, "approve")}
                        disabled={actionLoading === listing.id}
                        className="px-3 py-1.5 rounded-xl border border-green-200 hover:bg-green-50 text-green-600 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="bg-white rounded-2xl border border-kokan-sand/30 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-kokan-earth/60">
                  Page <strong className="text-kokan-earth">{safePage}</strong> of{" "}
                  <strong className="text-kokan-earth">{totalPages}</strong> (
                  {filtered.length} total)
                </p>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                    disabled={safePage === 1}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-kokan-sand/40 text-kokan-earth hover:bg-kokan-cream/40 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                    .filter(
                      (p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1
                    )
                    .map((p, idx, arr) => (
                      <span key={p} className="flex items-center gap-1">
                        {idx > 0 && arr[idx - 1] !== p - 1 && (
                          <span className="px-1 text-xs text-kokan-earth/40">…</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(p)}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            p === safePage
                              ? "bg-kokan-green text-white"
                              : "bg-white border border-kokan-sand/40 text-kokan-earth/70 hover:bg-kokan-cream/40"
                          }`}
                        >
                          {p}
                        </button>
                      </span>
                    ))}

                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                    disabled={safePage === totalPages}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-kokan-green text-white hover:bg-kokan-green/90 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
