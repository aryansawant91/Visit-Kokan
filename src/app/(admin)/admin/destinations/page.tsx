"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Destination } from "@/types/destination";
import {
  DESTINATION_CATEGORIES,
  DESTINATION_REGIONS,
} from "@/constants/destinationConstants";
import {
  Star,
  Trash2,
  MapPin,
  Clock,
  Eye,
  EyeOff,
  Search,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Plus,
} from "lucide-react";

export default function AdminDestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState("");

  // Search, Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRegion, setFilterRegion] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "published" | "hidden" | "featured"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchDestinations = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/destinations?all=true");
      if (!res.ok) throw new Error("Failed to load destinations");
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setDestinations(list);
      try {
        sessionStorage.setItem("vk_admin_destinations_cache", JSON.stringify(list));
      } catch {}
    } catch (err: any) {
      setFetchError(err?.message || "Could not load destinations. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let hasCached = false;
    try {
      const cached = sessionStorage.getItem("vk_admin_destinations_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDestinations(parsed);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {}
    fetchDestinations(!hasCached);
  }, []);

  const syncCache = (updated: Destination[]) => {
    try {
      sessionStorage.setItem("vk_admin_destinations_cache", JSON.stringify(updated));
    } catch {}
  };

  const toggleFeatured = async (id: string, featured: boolean) => {
    setActionLoading(id);
    try {
      const res = await fetch("/api/destinations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, featured: !featured }),
      });
      if (!res.ok) throw new Error("Failed to update featured status");
      setDestinations((prev) => {
        const updated = prev.map((d) =>
          d.id === id ? { ...d, featured: !featured } : d
        );
        syncCache(updated);
        return updated;
      });
    } catch (err: any) {
      setFetchError(err?.message || "Failed to update featured status");
    } finally {
      setActionLoading(null);
    }
  };

  const toggleApproved = async (id: string, approved: boolean) => {
    setActionLoading(id + "-approved");
    try {
      const res = await fetch("/api/destinations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, approved: !approved }),
      });
      if (!res.ok) throw new Error("Failed to update visibility");
      setDestinations((prev) => {
        const updated = prev.map((d) =>
          d.id === id ? { ...d, approved: !approved } : d
        );
        syncCache(updated);
        return updated;
      });
    } catch (err: any) {
      setFetchError(err?.message || "Failed to update visibility");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this destination? This cannot be undone.")) return;
    setActionLoading(id);
    try {
      const res = await fetch("/api/destinations", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Failed to delete destination");
      setDestinations((prev) => {
        const updated = prev.filter((d) => d.id !== id);
        syncCache(updated);
        return updated;
      });
    } catch (err: any) {
      setFetchError(err?.message || "Failed to delete destination");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return destinations.filter((d) => {
      if (
        filterRegion !== "all" &&
        (d.region || "").toLowerCase() !== filterRegion.toLowerCase()
      ) {
        return false;
      }
      if (filterCategory !== "all" && d.category !== filterCategory) {
        return false;
      }
      if (filterStatus === "published" && !d.approved) return false;
      if (filterStatus === "hidden" && d.approved) return false;
      if (filterStatus === "featured" && !d.featured) return false;

      if (!q) return true;
      return (
        d.name?.toLowerCase().includes(q) ||
        d.slug?.toLowerCase().includes(q) ||
        d.region?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q)
      );
    });
  }, [destinations, searchQuery, filterRegion, filterCategory, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredDestinations.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedDestinations = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredDestinations.slice(start, start + pageSize);
  }, [filteredDestinations, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterRegion, filterCategory, filterStatus, pageSize]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterRegion !== "all" ||
    filterCategory !== "all" ||
    filterStatus !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setFilterRegion("all");
    setFilterCategory("all");
    setFilterStatus("all");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-kokan-cream/30 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-kokan-earth font-playfair">
              Destinations
            </h1>
            <p className="text-kokan-earth/50 text-sm mt-0.5">
              {destinations.length} destination{destinations.length !== 1 ? "s" : ""} total
              {hasActiveFilters
                ? ` · ${filteredDestinations.length} matching filters`
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchDestinations(true)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-2 border border-kokan-sand/40 bg-white text-kokan-earth rounded-xl font-semibold text-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            <Link
              href="/admin/destinations/new"
              className="flex items-center gap-1.5 px-4 py-2 bg-kokan-green text-white rounded-xl font-semibold text-xs sm:text-sm hover:bg-kokan-green/90 transition-colors"
            >
              <Plus size={16} />
              <span>Add Destination</span>
            </Link>
          </div>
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
                placeholder="Search destination name, slug, region..."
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
              {DESTINATION_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-kokan-sand/20">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "published", label: "Published" },
                  { value: "hidden", label: "Hidden" },
                  { value: "featured", label: "Featured" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFilterStatus(tab.value)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    filterStatus === tab.value
                      ? "bg-kokan-green text-white"
                      : "bg-kokan-sand/20 text-kokan-earth/70 hover:bg-kokan-sand/30"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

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
              onClick={() => fetchDestinations(true)}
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
        ) : destinations.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-kokan-sand/30">
            <Clock className="w-12 h-12 text-kokan-sand mx-auto mb-3" />
            <p className="text-kokan-earth/50">No destinations yet</p>
            <p className="text-kokan-earth/30 text-sm mt-1">
              Use the Add Destination button to add your first one
            </p>
          </div>
        ) : filteredDestinations.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-kokan-sand/30 space-y-3">
            <p className="text-3xl">🔍</p>
            <p className="font-semibold text-kokan-earth text-sm">
              No destinations match your search or filters
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 bg-kokan-green text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-semibold text-kokan-earth/60">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredDestinations.length)} of{" "}
                {filteredDestinations.length} destination
                {filteredDestinations.length !== 1 ? "s" : ""}
              </p>
              {totalPages > 1 && (
                <span className="text-xs font-semibold text-kokan-earth/60">
                  Page {safePage} of {totalPages}
                </span>
              )}
            </div>

            {paginatedDestinations.map((dest) => {
              const category = DESTINATION_CATEGORIES.find(
                (c) => c.value === dest.category
              );
              return (
                <div
                  key={dest.id}
                  className="bg-white rounded-2xl p-4 border border-kokan-sand/30 flex items-center gap-4"
                >
                  {/* Image */}
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-kokan-sand/20 flex-shrink-0">
                    {dest.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={dest.images[0]}
                        alt={dest.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">
                        {category?.emoji ?? "📍"}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-kokan-earth truncate">
                        {dest.name}
                      </h3>
                      <span className="text-xs bg-kokan-sand/30 text-kokan-earth/60 px-2 py-0.5 rounded-full flex-shrink-0">
                        {category?.emoji} {category?.label}
                      </span>
                      {dest.featured && (
                        <span className="text-xs bg-yellow-50 text-yellow-600 border border-yellow-200 px-2 py-0.5 rounded-full flex-shrink-0 font-medium">
                          ⭐ Featured
                        </span>
                      )}
                      {!dest.approved && (
                        <span className="text-xs bg-red-50 text-red-500 border border-red-200 px-2 py-0.5 rounded-full flex-shrink-0 font-medium">
                          🔒 Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-kokan-earth/50 mt-0.5 truncate">
                      {dest.description}
                    </p>
                    <div className="flex items-center gap-4 mt-1.5">
                      <span className="flex items-center gap-1 text-xs text-kokan-earth/40">
                        <MapPin className="w-3 h-3" /> {dest.region}
                      </span>
                      <span className="text-xs text-kokan-earth/40">
                        Best: {dest.bestSeason}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleApproved(dest.id, dest.approved)}
                      disabled={actionLoading === dest.id + "-approved"}
                      title={dest.approved ? "Hide from public" : "Make visible to public"}
                      className={`p-2 rounded-xl border transition-colors disabled:opacity-50 cursor-pointer ${
                        dest.approved
                          ? "border-green-200 bg-green-50 text-green-500"
                          : "border-gray-200 hover:bg-green-50 hover:border-green-200 text-gray-400"
                      }`}
                    >
                      {dest.approved ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => toggleFeatured(dest.id, dest.featured)}
                      disabled={actionLoading === dest.id}
                      title={dest.featured ? "Unfeature" : "Feature"}
                      className={`p-2 rounded-xl border transition-colors disabled:opacity-50 cursor-pointer ${
                        dest.featured
                          ? "border-yellow-200 bg-yellow-50 text-yellow-500"
                          : "border-kokan-sand/40 hover:bg-yellow-50 hover:border-yellow-200 text-kokan-earth/40"
                      }`}
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(dest.id)}
                      disabled={actionLoading === dest.id}
                      title="Delete"
                      className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
                  {filteredDestinations.length} total)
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
