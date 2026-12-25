"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types/product";
import {
  Check,
  X,
  Trash2,
  Pencil,
  Loader2,
  PauseCircle,
  PlayCircle,
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import Image from "next/image";
import { PRODUCT_CATEGORIES } from "@/constants/productCategories";

type Tab = "pending" | "approved" | "rejected";
type SortOption =
  | "newest"
  | "name_asc"
  | "price_asc"
  | "price_desc"
  | "stock_asc";
type AvailabilityFilter = "all" | "live" | "paused" | "coming_soon" | "out_of_stock";

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterAvailability, setFilterAvailability] =
    useState<AvailabilityFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [rejectReason, setRejectReason] = useState<{ [id: string]: string }>({});
  const [showRejectInput, setShowRejectInput] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/products/admin")
      .then((r) => r.json())
      .then((data) => {
        setProducts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setProducts([]);
        setLoading(false);
      });
  }, []);

  const counts = useMemo(
    () => ({
      pending: products.filter((p) => p.status === "pending").length,
      approved: products.filter((p) => p.status === "approved").length,
      rejected: products.filter((p) => p.status === "rejected").length,
    }),
    [products]
  );

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (tab === "pending" && p.status !== "pending") return false;
      if (tab === "approved" && p.status !== "approved") return false;
      if (tab === "rejected" && p.status !== "rejected") return false;

      if (filterCategory !== "all" && p.category !== filterCategory) {
        return false;
      }

      if (filterAvailability === "live") {
        if (p.isActive === false || p.isComingSoon) return false;
      } else if (filterAvailability === "paused") {
        if (p.isActive !== false) return false;
      } else if (filterAvailability === "coming_soon") {
        if (!p.isComingSoon) return false;
      } else if (filterAvailability === "out_of_stock") {
        if (Number(p.stock ?? 0) > 0) return false;
      }

      if (q) {
        const matchName = p.name?.toLowerCase().includes(q);
        const matchVendor = p.vendorName?.toLowerCase().includes(q);
        const matchRegion = p.region?.toLowerCase().includes(q);
        const matchCat = p.category?.toLowerCase().includes(q);
        if (!matchName && !matchVendor && !matchRegion && !matchCat) {
          return false;
        }
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "name_asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "price_asc") {
        return Number(a.price ?? 0) - Number(b.price ?? 0);
      }
      if (sortBy === "price_desc") {
        return Number(b.price ?? 0) - Number(a.price ?? 0);
      }
      if (sortBy === "stock_asc") {
        return Number(a.stock ?? 0) - Number(b.stock ?? 0);
      }
      // newest
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });

    return list;
  }, [products, tab, filterCategory, filterAvailability, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tab, searchQuery, filterCategory, filterAvailability, sortBy, pageSize]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterCategory !== "all" ||
    filterAvailability !== "all" ||
    sortBy !== "newest";

  const clearFilters = () => {
    setSearchQuery("");
    setFilterCategory("all");
    setFilterAvailability("all");
    setSortBy("newest");
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    setActionLoading(id);
    try {
      await fetch(`/api/products/admin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
      );
    } finally {
      setActionLoading(null);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Delete this product permanently?")) return;
    setActionLoading(id);
    try {
      await fetch(`/api/products/admin`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setActionLoading(null);
    }
  };

  const handleApprove = (id: string) =>
    updateProduct(id, { status: "approved", approved: true, isActive: true });

  const handleReject = (id: string) => {
    updateProduct(id, { status: "rejected", approved: false });
    setShowRejectInput(null);
    setRejectReason((prev) => ({ ...prev, [id]: "" }));
  };

  const handleToggleActive = (product: Product) => {
    const next = product.isActive === false ? true : false;
    updateProduct(product.id, { isActive: next });
  };

  const handleToggleComingSoon = (product: Product) => {
    const next = !product.isComingSoon;
    updateProduct(product.id, { isComingSoon: next });
  };

  const handleToggleHidePrice = (product: Product) => {
    updateProduct(product.id, { hidePrice: !product.hidePrice });
  };

  const category = (val: string) =>
    PRODUCT_CATEGORIES.find((c) => c.value === val);

  return (
    <div className="min-h-screen bg-kokan-cream/30 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-kokan-earth font-playfair">
              Shop / Products Catalog
            </h1>
            <p className="text-xs text-kokan-earth/55 mt-0.5">
              {products.length} total products · {counts.approved} approved ·{" "}
              {counts.pending} pending review
            </p>
          </div>
          <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full font-medium text-sm">
            {counts.pending} pending
          </span>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-1 bg-white border border-kokan-sand/30 rounded-xl p-1 w-fit">
            {(["pending", "approved", "rejected"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                  tab === t
                    ? "bg-kokan-green text-white"
                    : "text-kokan-earth/60 hover:text-kokan-earth"
                }`}
              >
                {t} ({counts[t]})
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-kokan-green hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset search &amp; filters
            </button>
          )}
        </div>

        {/* Search, Filter, Sort & Page Size Toolbar */}
        <div className="bg-white border border-kokan-sand/30 rounded-2xl p-3.5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-kokan-earth/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, vendor, region..."
              className="w-full pl-9 pr-8 py-2 text-sm border border-kokan-sand/40 rounded-xl bg-kokan-cream/20 focus:outline-none focus:ring-2 focus:ring-kokan-green/30 focus:border-kokan-green"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-kokan-earth/40 hover:text-kokan-earth"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter by category"
            className="w-full px-3 py-2 text-sm border border-kokan-sand/40 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value="all">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>

          {/* Availability Filter */}
          <select
            value={filterAvailability}
            onChange={(e) =>
              setFilterAvailability(e.target.value as AvailabilityFilter)
            }
            aria-label="Filter by availability"
            className="w-full px-3 py-2 text-sm border border-kokan-sand/40 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value="all">All Statuses</option>
            <option value="live">Live on Site</option>
            <option value="paused">Selling Paused</option>
            <option value="coming_soon">Coming Soon</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>

          {/* Sort + Page Size */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-kokan-earth/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="w-full pl-8 pr-2 py-2 text-sm border border-kokan-sand/40 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
              >
                <option value="newest">Newest</option>
                <option value="name_asc">Name (A–Z)</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="stock_asc">Stock: Low → High</option>
              </select>
            </div>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              aria-label="Items per page"
              className="w-20 px-2 py-2 text-sm border border-kokan-sand/40 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value={10}>10 / pg</option>
              <option value={20}>20 / pg</option>
              <option value={50}>50 / pg</option>
            </select>
          </div>
        </div>

        {/* Product List */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-kokan-green" />
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="bg-white rounded-2xl border border-kokan-sand/30 text-center py-20 px-4 text-kokan-earth/50">
            <p className="font-medium">No matching {tab} products found.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 px-4 py-2 rounded-xl bg-kokan-green text-white text-xs font-semibold hover:bg-kokan-green/90"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {paginatedProducts.map((product) => {
                const cat = category(product.category);
                const isLoading = actionLoading === product.id;
                const isPaused = product.isActive === false;

                return (
                  <div
                    key={product.id}
                    className={`bg-white rounded-2xl border p-5 transition-all ${
                      isPaused
                        ? "border-orange-200 bg-orange-50/30"
                        : "border-kokan-sand/30"
                    }`}
                  >
                    <div className="flex gap-4">
                      {/* Thumbnail */}
                      <div
                        className={`relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 ${
                          isPaused
                            ? "bg-kokan-sand/30 opacity-60"
                            : "bg-kokan-sand/20"
                        }`}
                      >
                        {product.images?.[0] ? (
                          <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl">
                            {cat?.emoji ?? "📦"}
                          </div>
                        )}
                        {isPaused && (
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-xl">
                            <PauseCircle className="w-8 h-8 text-white" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                className={`font-semibold ${
                                  isPaused
                                    ? "text-kokan-earth/50"
                                    : "text-kokan-earth"
                                }`}
                              >
                                {product.name}
                              </h3>
                              {isPaused && (
                                <span className="text-[10px] bg-orange-100 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full font-semibold">
                                  Selling Paused
                                </span>
                              )}
                              {product.isComingSoon && (
                                <span className="text-[10px] bg-amber-100 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" /> Coming Soon
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-kokan-earth/50 mt-0.5">
                              {cat?.emoji} {cat?.label} · {product.region}
                            </p>
                            <p className="text-xs text-kokan-earth/40 mt-0.5">
                              By{" "}
                              <span className="font-medium text-kokan-earth/60">
                                {product.vendorName}
                              </span>
                              {" · "}Vendor ID:{" "}
                              <span className="font-mono">
                                {product.vendorId?.slice(0, 8)}...
                              </span>
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-kokan-green font-bold">
                              ₹{product.price.toLocaleString("en-IN")}
                            </p>
                            <p className="text-xs text-kokan-earth/40">
                              {product.unit}
                            </p>
                            <p
                              className={`text-xs mt-1 ${
                                Number(product.stock ?? 0) <= 0
                                  ? "text-red-500 font-semibold"
                                  : "text-kokan-earth/40"
                              }`}
                            >
                              Stock: {product.stock}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-kokan-earth/60 mt-2 line-clamp-2">
                          {product.description}
                        </p>

                        {/* Reject reason input */}
                        {showRejectInput === product.id && (
                          <div className="mt-3 flex gap-2">
                            <input
                              type="text"
                              value={rejectReason[product.id] ?? ""}
                              onChange={(e) =>
                                setRejectReason((prev) => ({
                                  ...prev,
                                  [product.id]: e.target.value,
                                }))
                              }
                              placeholder="Reason for rejection (optional)"
                              className="flex-1 border border-red-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                            />
                            <button
                              onClick={() => handleReject(product.id)}
                              className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600"
                            >
                              Confirm
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-kokan-sand/30 flex-wrap">
                      {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-kokan-green" />
                      ) : (
                        <>
                          {tab === "pending" && (
                            <>
                              <button
                                onClick={() => handleApprove(product.id)}
                                className="flex items-center gap-1.5 px-4 py-2 bg-kokan-green text-white rounded-xl text-sm font-medium hover:bg-kokan-green/90 transition-colors"
                              >
                                <Check className="w-4 h-4" /> Approve
                              </button>
                              <button
                                onClick={() =>
                                  setShowRejectInput(
                                    showRejectInput === product.id
                                      ? null
                                      : product.id
                                  )
                                }
                                className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-500 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors"
                              >
                                <X className="w-4 h-4" /> Reject
                              </button>
                            </>
                          )}

                          {tab === "approved" && (
                            <>
                              <button
                                onClick={() => handleToggleActive(product)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                                  isPaused
                                    ? "bg-kokan-green/10 text-kokan-green hover:bg-kokan-green/20"
                                    : "bg-orange-50 text-orange-500 hover:bg-orange-100"
                                }`}
                              >
                                {isPaused ? (
                                  <>
                                    <PlayCircle className="w-4 h-4" /> Resume
                                    Selling
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="w-4 h-4" /> Pause
                                    Selling
                                  </>
                                )}
                              </button>

                              <button
                                onClick={() => handleToggleComingSoon(product)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                                  product.isComingSoon
                                    ? "bg-kokan-green/10 text-kokan-green hover:bg-kokan-green/20"
                                    : "bg-amber-50 text-amber-600 hover:bg-amber-100"
                                }`}
                              >
                                <Clock className="w-4 h-4" />
                                {product.isComingSoon
                                  ? "Make Live"
                                  : "Mark Coming Soon"}
                              </button>

                              <button
                                onClick={() => handleToggleHidePrice(product)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                                  product.hidePrice
                                    ? "bg-kokan-green/10 text-kokan-green hover:bg-kokan-green/20"
                                    : "bg-kokan-sand/20 text-kokan-earth/60 hover:bg-kokan-sand/30"
                                }`}
                              >
                                {product.hidePrice
                                  ? "Show Price"
                                  : "Hide Price"}
                              </button>

                              {!isPaused && !product.isComingSoon && (
                                <span className="text-xs bg-green-50 text-green-600 px-3 py-1.5 rounded-full font-medium">
                                  ✓ Live on site
                                </span>
                              )}
                            </>
                          )}

                          {tab === "rejected" && (
                            <button
                              onClick={() => handleApprove(product.id)}
                              className="flex items-center gap-1.5 px-4 py-2 bg-kokan-green/10 text-kokan-green rounded-xl text-sm font-medium hover:bg-kokan-green/20 transition-colors"
                            >
                              <Check className="w-4 h-4" /> Re-approve
                            </button>
                          )}

                          {/* Edit — navigates to dedicated edit page */}
                          <button
                            onClick={() =>
                              router.push(`/admin/products/${product.id}`)
                            }
                            className="flex items-center gap-1.5 px-4 py-2 border border-kokan-sand rounded-xl text-sm text-kokan-earth/70 hover:bg-kokan-sand/20 transition-colors"
                          >
                            <Pencil className="w-4 h-4" /> Edit
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="flex items-center gap-1.5 px-4 py-2 border border-red-200 text-red-400 rounded-xl text-sm hover:bg-red-50 transition-colors ml-auto"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 bg-white border border-kokan-sand/30 rounded-2xl px-4 py-3 text-xs text-kokan-earth/70">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredAndSorted.length)} of{" "}
                {filteredAndSorted.length} products
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/40 bg-white hover:bg-kokan-cream/40 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>

                <span className="px-2.5 font-semibold text-kokan-earth">
                  Page {safePage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/40 bg-white hover:bg-kokan-cream/40 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
