"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus, Pencil, Trash2, Star, StarOff,
  X, Loader2, ChevronDown, ChevronUp, Check, Upload,
  Eye, EyeOff, BookOpen, BookX, Search, RefreshCw,
  ChevronLeft, ChevronRight, AlertCircle, MessageCircle,
} from "lucide-react";
import { SITE_URL } from "@/constants/contact";

import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ItineraryDay {
  day: number;
  title: string;
  description: string;
}

interface Trek {
  id: string;
  name: string;
  slug: string;
  description: string;
  region: string;
  category: string;
  difficulty: "easy" | "moderate" | "hard" | "expert";
  duration: string;
  distance: string;
  price: number;
  advanceAmount: number;
  startPoint: string;
  endPoint: string;
  maxAltitude: string;
  bestSeason: string;
  groupSize: string;
  highlights: string[];
  thingsToBring: string[];
  itinerary: ItineraryDay[];
  images: string[];
  featured: boolean;
  approved: boolean;
  isBookable?: boolean;
  bookingStatus?: "open" | "coming_soon" | "full" | string;
  createdAt: string;
  whatsappGroupLink?: string;
  scheduledDate?: string | null;
}

// ─── Blank trek ───────────────────────────────────────────────────────────────
const blankTrek = (): Omit<Trek, "id" | "approved" | "featured" | "createdAt"> => ({
  name: "",
  slug: "",
  description: "",
  region: "",
  category: "coastal",
  difficulty: "moderate",
  duration: "",
  distance: "",
  price: 0,
  advanceAmount: 0,
  startPoint: "",
  endPoint: "",
  maxAltitude: "",
  bestSeason: "",
  groupSize: "",
  highlights: [""],
  thingsToBring: [""],
  itinerary: [{ day: 1, title: "", description: "" }],
  images: [""],
  whatsappGroupLink: "",
  scheduledDate: "",
});

// ─── Slug generator ───────────────────────────────────────────────────────────
const toSlug = (name: string) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ─── Constants ────────────────────────────────────────────────────────────────
const REGIONS = ["Ratnagiri", "Sindhudurg", "Raigad", "Thane", "Palghar"];
const CATEGORIES = [
  { value: "coastal",   label: "🏖️ Coastal"  },
  { value: "fort",      label: "🏰 Fort"      },
  { value: "waterfall", label: "💧 Waterfall" },
  { value: "forest",    label: "🌲 Forest"    },
  { value: "night",     label: "🌙 Night"     },
];
const DIFFICULTIES = ["easy", "moderate", "hard", "expert"];

// ─── Section wrapper ──────────────────────────────────────────────────────────
function Section({
  title, open, onToggle, children,
}: {
  title: string; open: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="font-semibold text-kokan-earth text-sm">{title}</span>
        {open ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>
      {open && <div className="px-4 py-4 space-y-3">{children}</div>}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AdminTreksPage() {
  const [treks, setTreks]         = useState<Trek[]>([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [showForm, setShowForm]   = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm]           = useState(blankTrek());
  const [errors, setErrors]       = useState<string[]>([]);

  const [sections, setSections] = useState({
    basic: true, details: false, lists: false, itinerary: false, images: false,
  });
  const toggleSection = (key: keyof typeof sections) =>
    setSections((s) => ({ ...s, [key]: !s[key] }));

  const [uploadingImages, setUploadingImages] = useState<Record<number, boolean>>({});
  const [fetchError, setFetchError] = useState("");

  // Search, Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRegion, setFilterRegion] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDifficulty, setFilterDifficulty] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "published" | "hidden" | "bookable" | "featured">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchTreks = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/treks?all=true");
      if (!res.ok) throw new Error("Failed to load treks");
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setTreks(list);
      try {
        sessionStorage.setItem("vk_admin_treks_cache", JSON.stringify(list));
      } catch {}
    } catch (err: any) {
      setFetchError(err?.message || "Could not load treks. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let hasCached = false;
    try {
      const cached = sessionStorage.getItem("vk_admin_treks_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTreks(parsed);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {}
    fetchTreks(!hasCached);
  }, []);

  const filteredTreks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return treks.filter((t) => {
      if (filterRegion !== "all" && (t.region || "").toLowerCase() !== filterRegion.toLowerCase()) {
        return false;
      }
      if (filterCategory !== "all" && t.category !== filterCategory) {
        return false;
      }
      if (filterDifficulty !== "all" && t.difficulty !== filterDifficulty) {
        return false;
      }
      if (filterStatus === "published" && !t.approved) return false;
      if (filterStatus === "hidden" && t.approved) return false;
      if (filterStatus === "bookable" && !(t.isBookable && t.bookingStatus === "open")) return false;
      if (filterStatus === "featured" && !t.featured) return false;

      if (!q) return true;
      return (
        t.name?.toLowerCase().includes(q) ||
        t.slug?.toLowerCase().includes(q) ||
        t.region?.toLowerCase().includes(q) ||
        t.startPoint?.toLowerCase().includes(q) ||
        t.endPoint?.toLowerCase().includes(q)
      );
    });
  }, [treks, searchQuery, filterRegion, filterCategory, filterDifficulty, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredTreks.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTreks = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTreks.slice(start, start + pageSize);
  }, [filteredTreks, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterRegion, filterCategory, filterDifficulty, filterStatus, pageSize]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterRegion !== "all" ||
    filterCategory !== "all" ||
    filterDifficulty !== "all" ||
    filterStatus !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setFilterRegion("all");
    setFilterCategory("all");
    setFilterDifficulty("all");
    setFilterStatus("all");
    setCurrentPage(1);
  };

  // ── Open form ──────────────────────────────────────────────────────────────
  const openCreate = () => {
    setForm(blankTrek());
    setEditingId(null);
    setErrors([]);
    setSections({ basic: true, details: false, lists: false, itinerary: false, images: false });
    setShowForm(true);
    setTimeout(() => document.getElementById("trek-form-top")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const openEdit = (trek: Trek) => {
    setForm({
      name:          trek.name,
      slug:          trek.slug,
      description:   trek.description,
      region:        trek.region,
      category:      trek.category,
      difficulty:    trek.difficulty,
      duration:      trek.duration,
      distance:      trek.distance,
      price:         trek.price,
      advanceAmount: trek.advanceAmount ?? 0,
      startPoint:    trek.startPoint,
      endPoint:      trek.endPoint,
      maxAltitude:   trek.maxAltitude ?? "",
      bestSeason:    trek.bestSeason ?? "",
      groupSize:     trek.groupSize ?? "",
      highlights:    trek.highlights?.length ? trek.highlights : [""],
      thingsToBring: trek.thingsToBring?.length ? trek.thingsToBring : [""],
      itinerary:     trek.itinerary?.length ? trek.itinerary : [{ day: 1, title: "", description: "" }],
      images:        trek.images?.length ? trek.images : [""],
      whatsappGroupLink: trek.whatsappGroupLink ?? "",
      scheduledDate: trek.scheduledDate ?? "",
    });
    setEditingId(trek.id);
    setErrors([]);
    setSections({ basic: true, details: true, lists: true, itinerary: true, images: true });
    setShowForm(true);
    setTimeout(() => document.getElementById("trek-form-top")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const closeForm = () => { setShowForm(false); setEditingId(null); };

  // ── Field helpers ──────────────────────────────────────────────────────────
  const setField = (key: keyof typeof form, value: any) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setListItem = (key: "highlights" | "thingsToBring" | "images", idx: number, val: string) =>
    setForm((f) => {
      const arr = [...(f[key] as string[])];
      arr[idx] = val;
      return { ...f, [key]: arr };
    });

  const addListItem = (key: "highlights" | "thingsToBring" | "images") =>
    setForm((f) => ({ ...f, [key]: [...(f[key] as string[]), ""] }));

  const removeListItem = (key: "highlights" | "thingsToBring" | "images", idx: number) =>
    setForm((f) => {
      const arr = (f[key] as string[]).filter((_, i) => i !== idx);
      return { ...f, [key]: arr.length ? arr : [""] };
    });

  const setItineraryField = (idx: number, key: keyof ItineraryDay, val: string | number) =>
    setForm((f) => {
      const arr = f.itinerary.map((d, i) => i === idx ? { ...d, [key]: val } : d);
      return { ...f, itinerary: arr };
    });

  const addDay = () =>
    setForm((f) => ({
      ...f,
      itinerary: [...f.itinerary, { day: f.itinerary.length + 1, title: "", description: "" }],
    }));

  const removeDay = (idx: number) =>
    setForm((f) => {
      const arr = f.itinerary
        .filter((_, i) => i !== idx)
        .map((d, i) => ({ ...d, day: i + 1 }));
      return { ...f, itinerary: arr.length ? arr : [{ day: 1, title: "", description: "" }] };
    });

  const handleImageUpload = async (index: number, file: File) => {
    if (!file) return;
    setUploadingImages((prev) => ({ ...prev, [index]: true }));
    try {
      const path = `trek-images/${form.slug || "untitled"}-${Date.now()}-${file.name}`;
      const r = storageRef(storage, path);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      setListItem("images", index, url);
    } catch (err) {
      console.error(err);
      alert("Image upload failed. Try again.");
    } finally {
      setUploadingImages((prev) => ({ ...prev, [index]: false }));
    }
  };  

  // ── Validate ───────────────────────────────────────────────────────────────
  const validate = () => {
    const errs: string[] = [];
    if (!form.name.trim())        errs.push("Trek name is required");
    if (!form.slug.trim())        errs.push("Slug is required");
    if (!form.description.trim()) errs.push("Description is required");
    if (!form.region)             errs.push("Region is required");
    if (!form.duration.trim())    errs.push("Duration is required");
    if (!form.distance.trim())    errs.push("Distance is required");
    if (form.price <= 0)          errs.push("Price must be greater than 0");
    if (!form.startPoint.trim())  errs.push("Start point is required");
    if (!form.endPoint.trim())    errs.push("End point is required");
    setErrors(errs);
    return errs.length === 0;
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) {
      setSections((s) => ({ ...s, basic: true, details: true }));
      return;
    }
    setSaving(true);

    const payload = {
      ...form,
      highlights:    form.highlights.filter(Boolean),
      thingsToBring: form.thingsToBring.filter(Boolean),
      images:        form.images.filter(Boolean),
      itinerary:     form.itinerary.filter((d) => d.title || d.description),
      price:         Number(form.price),
      advanceAmount: Number(form.advanceAmount) || 0,
      scheduledDate: form.scheduledDate || null,
    };

    try {
      if (editingId) {
        await fetch("/api/treks", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingId, ...payload }),
        });
      } else {
        await fetch("/api/treks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      await fetchTreks();
      closeForm();
    } catch (err) {
      alert("Failed to save. Check console.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // ── Toggle featured ────────────────────────────────────────────────────────
  const toggleFeatured = async (trek: Trek) => {
    try {
      const res = await fetch("/api/treks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: trek.id, featured: !trek.featured }),
      });
      if (!res.ok) throw new Error("Failed to update featured status");
      setTreks((prev) =>
        prev.map((t) => (t.id === trek.id ? { ...t, featured: !t.featured } : t))
      );
    } catch (err: any) {
      setFetchError(err?.message || "Failed to update featured status");
    }
  };

  // ── Toggle approved (publish/unpublish) ────────────────────────────────────
  const toggleApproved = async (trek: Trek) => {
    setActionLoading(trek.id + "-approved");
    try {
      const res = await fetch("/api/treks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: trek.id, approved: !trek.approved }),
      });
      if (!res.ok) throw new Error("Failed to update publish status");
      setTreks((prev) =>
        prev.map((t) => (t.id === trek.id ? { ...t, approved: !t.approved } : t))
      );
    } catch (err: any) {
      setFetchError(err?.message || "Failed to update publish status");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Toggle booking open/closed ─────────────────────────────────────────────
  const toggleBooking = async (trek: Trek) => {
    const isOpen = trek.isBookable && trek.bookingStatus === "open";
    const nextBookable = !isOpen;
    const nextStatus = isOpen ? "coming_soon" : "open";
    setActionLoading(trek.id + "-booking");
    try {
      const res = await fetch("/api/treks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: trek.id,
          isBookable: nextBookable,
          bookingStatus: nextStatus,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update booking status");
      }
      setTreks((prev) => {
        const updated = prev.map((t) =>
          t.id === trek.id
            ? { ...t, isBookable: nextBookable, bookingStatus: nextStatus }
            : t
        );
        try {
          sessionStorage.setItem("vk_admin_treks_cache", JSON.stringify(updated));
        } catch {}
        return updated;
      });
    } catch (err: any) {
      setFetchError(err?.message || "Failed to toggle booking status");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch("/api/treks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Failed to delete trek");
      await fetchTreks(false);
    } catch (err: any) {
      setFetchError(err?.message || "Failed to delete trek");
    }
  };

  // ── Difficulty badge ───────────────────────────────────────────────────────
  const diffColor: Record<string, string> = {
    easy:     "bg-green-100 text-green-700",
    moderate: "bg-yellow-100 text-yellow-700",
    hard:     "bg-orange-100 text-orange-700",
    expert:   "bg-red-100 text-red-700",
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3" id="trek-form-top">
        <div>
          <h1 className="text-2xl font-bold text-kokan-earth">🥾 Treks</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {treks.length} trek{treks.length !== 1 ? "s" : ""} total
            {hasActiveFilters ? ` · ${filteredTreks.length} matching filters` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchTreks(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2.5 border border-gray-200 bg-white text-gray-700 rounded-xl font-semibold text-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          {!showForm && (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2.5 bg-kokan-green text-white rounded-xl font-semibold text-sm hover:bg-kokan-green/90 transition-colors cursor-pointer"
            >
              <Plus size={16} /> Add Trek
            </button>
          )}
        </div>
      </div>

      {/* ── Form ────────────────────────────────────────────────────────────── */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">

          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
            <h2 className="font-bold text-kokan-earth text-base">
              {editingId ? "✏️ Edit Trek" : "➕ New Trek"}
            </h2>
            <button onClick={closeForm}>
              <X size={18} className="text-gray-400 hover:text-gray-600" />
            </button>
          </div>

          <div className="p-5 space-y-4">

            {errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1">
                {errors.map((e, i) => (
                  <p key={i} className="text-xs text-red-600 flex items-center gap-1.5">
                    <span>•</span> {e}
                  </p>
                ))}
              </div>
            )}

            {/* ── BASIC INFO ── */}
            <Section title="Basic Info" open={sections.basic} onToggle={() => toggleSection("basic")}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Trek Name *</label>
                  <input
                    value={form.name}
                    onChange={(e) => {
                      setField("name", e.target.value);
                      if (!editingId) setField("slug", toSlug(e.target.value));
                    }}
                    placeholder="Vijaydurg Fort Trek"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Slug *</label>
                  <input
                    value={form.slug}
                    onChange={(e) => setField("slug", toSlug(e.target.value))}
                    placeholder="vijaydurg-fort-trek"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Description *</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  rows={3}
                  placeholder="A scenic coastal trek through..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Region *</label>
                  <select
                    value={form.region}
                    onChange={(e) => setField("region", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  >
                    <option value="">Select region</option>
                    {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setField("category", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  >
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) => setField("difficulty", e.target.value as Trek["difficulty"])}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </Section>

            {/* ── DETAILS ── */}
            <Section title="Trek Details" open={sections.details} onToggle={() => toggleSection("details")}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Duration *</label>
                  <input
                    value={form.duration}
                    onChange={(e) => setField("duration", e.target.value)}
                    placeholder="2 Days / 1 Night"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Distance *</label>
                  <input
                    value={form.distance}
                    onChange={(e) => setField("distance", e.target.value)}
                    placeholder="14 km"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Price (₹) *</label>
                  <input
                    type="number" min="0"
                    value={form.price || ""}
                    onChange={(e) => setField("price", Number(e.target.value))}
                    placeholder="1499"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Advance Amount (₹)</label>
                  <input
                    type="number" min="0"
                    value={form.advanceAmount || ""}
                    onChange={(e) => setField("advanceAmount", Number(e.target.value))}
                    placeholder="0 = full payment online"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    Amount paid online to confirm. Rest collected in cash at the trek. Leave 0 for full online payment.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Start Point *</label>
                  <input
                    value={form.startPoint}
                    onChange={(e) => setField("startPoint", e.target.value)}
                    placeholder="Vijaydurg Village"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">End Point *</label>
                  <input
                    value={form.endPoint}
                    onChange={(e) => setField("endPoint", e.target.value)}
                    placeholder="Vijaydurg Fort"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Max Altitude</label>
                  <input
                    value={form.maxAltitude}
                    onChange={(e) => setField("maxAltitude", e.target.value)}
                    placeholder="320m"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Best Season</label>
                  <input
                    value={form.bestSeason}
                    onChange={(e) => setField("bestSeason", e.target.value)}
                    placeholder="Oct – Feb"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Group Size</label>
                  <input
                    value={form.groupSize}
                    onChange={(e) => setField("groupSize", e.target.value)}
                    placeholder="5 – 20 people"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                  />
                </div>
              </div>

              {/* WhatsApp Group Link */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  WhatsApp Group Link
                </label>
                <input
                  value={form.whatsappGroupLink}
                  onChange={(e) => setField("whatsappGroupLink", e.target.value)}
                  placeholder="https://chat.whatsapp.com/xxxxxxxxxx"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Shown to trekkers on the confirmation page after successful booking.
                </p>
              </div>

              {/* ── SCHEDULED DATE ── */}
              <div className="border-t border-gray-100 pt-3 mt-3">
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Scheduled Date (leave empty = not bookable yet)
                </label>
                <input
                  type="date"
                  value={form.scheduledDate ?? ""}
                  onChange={(e) => setField("scheduledDate", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  {form.scheduledDate
                    ? "✅ Fixed departure date scheduled."
                    : "📅 No fixed date set — open booking / flexible dates."}
                </p>
                {form.scheduledDate && (
                  <button
                    type="button"
                    onClick={() => setField("scheduledDate", "")}
                    className="text-[11px] text-red-500 font-semibold mt-1.5 hover:underline"
                  >
                    Clear date
                  </button>
                )}
              </div>
            </Section>

            {/* ── LISTS ── */}
            <Section title="Highlights & Packing List" open={sections.lists} onToggle={() => toggleSection("lists")}>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Highlights</label>
                <div className="space-y-2">
                  {form.highlights.map((h, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={h}
                        onChange={(e) => setListItem("highlights", i, e.target.value)}
                        placeholder={`Highlight ${i + 1}`}
                        className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                      />
                      <button type="button" onClick={() => removeListItem("highlights", i)} className="p-2 text-gray-300 hover:text-red-400 transition-colors">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addListItem("highlights")} className="text-xs font-semibold text-kokan-green flex items-center gap-1 hover:underline">
                    <Plus size={12} /> Add highlight
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Things to Bring</label>
                <div className="space-y-2">
                  {form.thingsToBring.map((item, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={item}
                        onChange={(e) => setListItem("thingsToBring", i, e.target.value)}
                        placeholder={`Item ${i + 1}`}
                        className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                      />
                      <button type="button" onClick={() => removeListItem("thingsToBring", i)} className="p-2 text-gray-300 hover:text-red-400 transition-colors">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addListItem("thingsToBring")} className="text-xs font-semibold text-kokan-green flex items-center gap-1 hover:underline">
                    <Plus size={12} /> Add item
                  </button>
                </div>
              </div>
            </Section>

            {/* ── ITINERARY ── */}
            <Section title="Day-by-Day Itinerary" open={sections.itinerary} onToggle={() => toggleSection("itinerary")}>
              <div className="space-y-3">
                {form.itinerary.map((day, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-2 border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-kokan-green">Day {day.day}</span>
                      {form.itinerary.length > 1 && (
                        <button type="button" onClick={() => removeDay(i)} className="p-1 text-gray-300 hover:text-red-400 transition-colors">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                    <input
                      value={day.title}
                      onChange={(e) => setItineraryField(i, "title", e.target.value)}
                      placeholder="Day title e.g. Arrival & Base Camp"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30 bg-white"
                    />
                    <textarea
                      value={day.description}
                      onChange={(e) => setItineraryField(i, "description", e.target.value)}
                      rows={2}
                      placeholder="What happens on this day..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-kokan-green/30 bg-white"
                    />
                  </div>
                ))}
                <button type="button" onClick={addDay} className="text-xs font-semibold text-kokan-green flex items-center gap-1 hover:underline">
                  <Plus size={12} /> Add day
                </button>
              </div>
            </Section>

            {/* ── IMAGES ── */}
            <Section title="Image URLs" open={sections.images} onToggle={() => toggleSection("images")}>
              <p className="text-xs text-gray-400">Paste direct image URLs. First image is the hero.</p>
              <div className="space-y-2 mt-2">
                {form.images.map((url, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      value={url}
                      onChange={(e) => setListItem("images", i, e.target.value)}
                      placeholder={i === 0 ? "Paste image URL, or upload →" : `Image ${i + 1} URL`}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
                    />
                <label className="flex items-center justify-center w-9 h-9 rounded-lg border border-dashed border-gray-300 cursor-pointer hover:border-kokan-green/40 hover:bg-gray-50 transition-colors flex-shrink-0">
                    {uploadingImages[i]
                    ? <Loader2 size={14} className="animate-spin text-kokan-green" />
                    : <Upload size={14} className="text-gray-400" />}
                  <input
                    type="file" accept="image/*" className="hidden"
                    disabled={uploadingImages[i]}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(i, f); }}
                  />
                </label>
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-gray-200" />
                )}
                <button type="button" onClick={() => removeListItem("images", i)} className="p-2 text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                  <X size={14} />
                </button>
              </div>
            ))}
                <button type="button" onClick={() => addListItem("images")} className="text-xs font-semibold text-kokan-green flex items-center gap-1 hover:underline">
                  <Plus size={12} /> Add image
                </button>
              </div>
            </Section>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-kokan-green text-white rounded-xl font-bold text-sm hover:bg-kokan-green/90 disabled:opacity-60 transition-colors"
              >
                {saving
                  ? <><Loader2 size={15} className="animate-spin" /> Saving…</>
                  : <><Check size={15} /> {editingId ? "Save Changes" : "Create Trek"}</>}
              </button>
              <button
                onClick={closeForm}
                disabled={saving}
                className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Search & Filter Bar ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Search Input */}
          <div className="relative sm:col-span-2">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trek name, slug, region, start point..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Region Filter */}
          <select
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value="all">All Regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          {/* Difficulty Filter */}
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value="all">All Difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
            ))}
          </select>
        </div>

        {/* Status Pills & Page Size */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "all", label: "All" },
                { value: "published", label: "Published" },
                { value: "hidden", label: "Hidden" },
                { value: "bookable", label: "Booking Open" },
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
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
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

          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-gray-200 text-xs bg-white font-semibold text-kokan-earth"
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
            onClick={() => fetchTreks(true)}
            className="px-3 py-1.5 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Trek list ────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : treks.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🥾</p>
          <p className="font-medium">No treks yet. Add the first one above.</p>
        </div>
      ) : filteredTreks.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-gray-200 space-y-3">
          <p className="text-3xl">🔍</p>
          <p className="font-semibold text-kokan-earth text-sm">No treks match your search or filters</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 bg-kokan-green text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredTreks.length)} of {filteredTreks.length} Trek{filteredTreks.length !== 1 ? "s" : ""}
            </p>
            {totalPages > 1 && (
              <span className="text-xs font-semibold text-gray-500">
                Page {safePage} of {totalPages}
              </span>
            )}
          </div>
          <div className="divide-y divide-gray-100">
            {paginatedTreks.map((trek) => (
              <div key={trek.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                  {trek.images?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={trek.images[0]} alt={trek.name} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">🥾</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-semibold text-kokan-earth text-sm truncate">{trek.name}</p>
                    {!trek.approved && (
                      <span className="text-[10px] bg-red-50 text-red-500 border border-red-200 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">🔒 Hidden</span>
                    )}
                    {trek.isBookable && trek.bookingStatus === "open" && (
                      <span className="text-[10px] bg-blue-50 text-blue-600 border border-blue-200 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">🎟 Booking Open</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${diffColor[trek.difficulty] ?? "bg-gray-100 text-gray-600"}`}>
                      {trek.difficulty}
                    </span>
                    <span className="text-[11px] text-gray-400">{trek.region}</span>
                    <span className="text-[11px] text-gray-400">{trek.duration}</span>
                    <span className="text-[11px] font-semibold text-kokan-earth">₹{trek.price?.toLocaleString("en-IN")}</span>
                    {trek.scheduledDate ? (
                      <span className="text-[10px] text-kokan-green font-semibold bg-kokan-green/10 px-1.5 py-0.5 rounded-full">
                        📅 {new Date(trek.scheduledDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    ) : (
                      <span className="text-[10px] text-kokan-earth/60 font-semibold bg-kokan-earth/5 px-1.5 py-0.5 rounded-full">
                        📅 Open Dates
                      </span>
                    )}
                    {trek.advanceAmount > 0 && (
                      <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.5 rounded-full">
                        ₹{trek.advanceAmount.toLocaleString("en-IN")} advance
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {/* Share Direct Review Link to WhatsApp */}
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Thanks for joining ${trek.name} with Visit Kokan! Share your review & photos here: ${SITE_URL.replace(/\/$/, "")}/treks/${trek.slug}?review=1`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      const reviewUrl = `${SITE_URL.replace(/\/$/, "")}/treks/${trek.slug}?review=1`;
                      navigator.clipboard?.writeText(reviewUrl).catch(() => {});
                    }}
                    title="Share direct review link to WhatsApp group (also copies link)"
                    className="p-2 rounded-lg text-[#25D366] bg-[#25D366]/10 hover:bg-[#25D366]/20 transition-colors"
                  >
                    <MessageCircle size={16} />
                  </a>
                  {/* Publish toggle */}
                  <button
                    onClick={() => toggleApproved(trek)}
                    disabled={actionLoading === trek.id + "-approved"}
                    title={trek.approved ? "Hide from public" : "Publish to public"}
                    className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                      trek.approved
                        ? "text-green-500 bg-green-50 hover:bg-green-100"
                        : "text-gray-300 hover:text-green-500 hover:bg-green-50"
                    }`}
                  >
                    {trek.approved ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                  {/* Booking toggle */}
                  <button
                    onClick={() => toggleBooking(trek)}
                    disabled={actionLoading === trek.id + "-booking"}
                    title={trek.isBookable && trek.bookingStatus === "open" ? "Close booking" : "Open for booking"}
                    className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                      trek.isBookable && trek.bookingStatus === "open"
                        ? "text-blue-500 bg-blue-50 hover:bg-blue-100"
                        : "text-gray-300 hover:text-blue-500 hover:bg-blue-50"
                    }`}
                  >
                    {trek.isBookable && trek.bookingStatus === "open"
                      ? <BookOpen size={16} />
                      : <BookX size={16} />}
                  </button>
                  <button
                    onClick={() => toggleFeatured(trek)}
                    title={trek.featured ? "Remove from featured" : "Mark as featured"}
                    className={`p-2 rounded-lg transition-colors ${trek.featured ? "text-amber-500 bg-amber-50" : "text-gray-300 hover:text-amber-400"}`}
                  >
                    {trek.featured ? <Star size={16} fill="currentColor" /> : <StarOff size={16} />}
                  </button>
                  <button onClick={() => openEdit(trek)} className="p-2 rounded-lg text-gray-400 hover:text-kokan-green hover:bg-kokan-green/5 transition-colors">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => handleDelete(trek.id, trek.name)} className="p-2 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* ── Pagination Controls ── */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                Page <strong className="text-kokan-earth">{safePage}</strong> of{" "}
                <strong className="text-kokan-earth">{totalPages}</strong> ({filteredTreks.length} total)
              </p>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                  disabled={safePage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-gray-200 text-kokan-earth hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                  <ChevronLeft size={14} /> Prev
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((p, idx, arr) => (
                    <span key={p} className="flex items-center gap-1">
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-1 text-xs text-gray-400">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          p === safePage
                            ? "bg-kokan-green text-white"
                            : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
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
  );
}