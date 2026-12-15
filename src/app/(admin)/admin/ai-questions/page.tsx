"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  MessageSquare,
  Search,
  RefreshCw,
  Trash2,
  MapPin,
  Clock,
  Route,
  HelpCircle,
  FileSpreadsheet,
  Copy,
  Film,
  TrendingUp,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { downloadExcelWorkbook } from "@/lib/excelExport";

interface AIChatLog {
  id: string;
  question: string;
  pathname: string;
  pageContext?: string;
  isItinerary: boolean;
  replyPreview?: string;
  createdAt: string;
}

interface TopicStat {
  topic: string;
  count: number;
}

interface PageStat {
  path: string;
  count: number;
}

interface DailyStat {
  date: string;
  count: number;
}

const TOPIC_KEYWORD_MAP: Record<string, string[]> = {
  "Tarkarli & Malvan": ["tarkarli", "malvan", "scuba", "sindhudurg", "devbag"],
  "Ratnagiri & Ganpatipule": ["ratnagiri", "ganpatipule", "aare ware", "velneshwar"],
  "Alibaug & Murud": ["alibaug", "alibag", "murud", "janjira", "kashid", "nagaon"],
  "Dapoli & Guhagar": ["dapoli", "guhagar", "harnai", "ladghar"],
  "Treks & Forts": ["trek", "fort", "raigad", "kalsubai", "torna", "harishchandragad", "vasota", "sahyadri"],
  "Ferry & Ro-Ro": ["ferry", "ro-ro", "roro", "boat", "jetty", "dabhol", "dighi", "jaigad"],
  "Homestays & Stays": ["homestay", "stay", "resort", "hotel", "room", "villa", "wada"],
  "Budget & Transport": ["budget", "cost", "price", "train", "bus", "pune", "mumbai", "reach"],
  "Food & Mangoes": ["food", "malvani", "thali", "mango", "hapus", "kokum", "fish"],
  "Monsoon & Waterfalls": ["monsoon", "rain", "waterfall", "weather", "best time"],
};

export default function AdminAIQuestionsPage() {
  const [logs, setLogs] = useState<AIChatLog[]>([]);
  const [trendingTopics, setTrendingTopics] = useState<TopicStat[]>([]);
  const [topPages, setTopPages] = useState<PageStat[]>([]);
  const [dailyTrend, setDailyTrend] = useState<DailyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [days, setDays] = useState<"7" | "30" | "all">("30");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "itinerary" | "qa">("all");
  const [filterPage, setFilterPage] = useState("all");
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const fetchLogs = async (range: "7" | "30" | "all" = days, showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/ai-logs?days=${range}`);
      if (!res.ok) throw new Error("Failed to load AI question logs");
      const data = await res.json();
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setTrendingTopics(Array.isArray(data.trendingTopics) ? data.trendingTopics : []);
      setTopPages(Array.isArray(data.topPages) ? data.topPages : []);
      setDailyTrend(Array.isArray(data.dailyTrend) ? data.dailyTrend : []);
      try {
        sessionStorage.setItem(`vk_ai_logs_${range}`, JSON.stringify(data));
      } catch {}
    } catch (err: any) {
      setError(err.message || "Error loading logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let hasCached = false;
    try {
      const cached = sessionStorage.getItem(`vk_ai_logs_${days}`);
      if (cached) {
        const data = JSON.parse(cached);
        if (Array.isArray(data.logs)) {
          setLogs(data.logs);
          setTrendingTopics(data.trendingTopics || []);
          setTopPages(data.topPages || []);
          setDailyTrend(data.dailyTrend || []);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {}
    fetchLogs(days, !hasCached);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/ai-logs?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setLogs((prev) => prev.filter((l) => l.id !== id));
        toast.success("Question log removed");
      }
    } catch {
      toast.error("Failed to delete log");
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterType === "itinerary" && !log.isItinerary) return false;
      if (filterType === "qa" && log.isItinerary) return false;
      if (filterPage !== "all" && (log.pathname || "/") !== filterPage) return false;
      if (selectedTopic) {
        const patterns = TOPIC_KEYWORD_MAP[selectedTopic] || [];
        const hay = `${log.question || ""} ${log.replyPreview || ""}`.toLowerCase();
        if (!patterns.some((p) => hay.includes(p))) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          log.question?.toLowerCase().includes(q) ||
          log.pathname?.toLowerCase().includes(q) ||
          log.replyPreview?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, filterType, filterPage, selectedTopic, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, filterPage, selectedTopic, searchQuery, pageSize, days]);

  const stats = useMemo(() => {
    const itineraryCount = logs.filter((l) => l.isItinerary).length;
    const qaCount = logs.length - itineraryCount;
    const uniquePages = new Set(logs.map((l) => l.pathname || "/")).size;
    return {
      total: logs.length,
      itineraryCount,
      qaCount,
      uniquePages,
    };
  }, [logs]);

  const handleExportExcel = () => {
    if (filteredLogs.length === 0) {
      toast.error("No AI questions to export");
      return;
    }

    const questionRows = [
      ["VISIT KOKAN - KONKAN MITRA AI USER QUESTIONS"],
      ["Timeframe", days === "all" ? "All Time" : `Last ${days} Days`, "Exported", filteredLogs.length],
      [],
      ["#", "Date & Time", "Type", "Page Path", "User Question", "AI Reply Preview"],
      ...filteredLogs.map((l, idx) => [
        idx + 1,
        l.createdAt ? new Date(l.createdAt).toLocaleString("en-IN") : "-",
        l.isItinerary ? "Trip Plan" : "Q&A",
        l.pathname || "/",
        l.question,
        l.replyPreview || "",
      ]),
    ];

    const topicRows = [
      ["TRENDING TOPICS ASKED"],
      [],
      ["Topic", "Questions Count"],
      ...trendingTopics.map((t) => [t.topic, t.count]),
    ];

    const pageRows = [
      ["TOP PAGES WHERE AI WAS USED"],
      [],
      ["Page Path", "Questions Count"],
      ...topPages.map((p) => [p.path, p.count]),
    ];

    downloadExcelWorkbook(
      `KonkanMitra_AI_Questions_${new Date().toISOString().split("T")[0]}.xlsx`,
      [
        { name: "User Questions", rows: questionRows },
        { name: "Trending Topics", rows: topicRows },
        { name: "Top Pages", rows: pageRows },
      ]
    );
    toast.success("Exported AI questions to Excel (.xlsx)");
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const maxDaily = Math.max(1, ...(dailyTrend.map((d) => d.count) || [1]));
  const hasActiveFilters =
    filterType !== "all" ||
    filterPage !== "all" ||
    Boolean(selectedTopic) ||
    Boolean(searchQuery.trim());

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#f7faf6] min-h-screen">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#0f2416] flex items-center gap-2">
            <Sparkles size={22} className="text-emerald-700" />
            <span>Konkan Mitra AI — User Questions Log</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#526b58]">
            Discover what travelers ask most, spot missing info, and turn real questions into Reels
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-white border border-[#cadbc7] rounded-xl p-1 text-xs">
            {(
              [
                { value: "7", label: "7D" },
                { value: "30", label: "30D" },
                { value: "all", label: "All" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                  days === opt.value
                    ? "bg-[#113822] text-white"
                    : "text-[#334637] hover:bg-[#edf3eb]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchLogs(days, true)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#edf3eb] border border-[#cadbc7] text-xs font-bold text-[#142e1b] flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-[#113822] hover:bg-[#1a4d2e] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-[#b8dc26]" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#526b58]">
            Total Questions
          </span>
          <p className="text-2xl font-black text-[#0f2416] mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Trip Plans Requested
          </span>
          <p className="text-2xl font-black text-emerald-900 mt-1">{stats.itineraryCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
            General Q&amp;A
          </span>
          <p className="text-2xl font-black text-sky-900 mt-1">{stats.qaCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Unique Pages
          </span>
          <p className="text-2xl font-black text-amber-900 mt-1">{stats.uniquePages}</p>
        </div>
      </div>

      {/* Insights Row: Trending Topics + Daily Trend */}
      {!loading && logs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#142e1b] flex items-center gap-1.5">
                <TrendingUp size={14} className="text-emerald-700" />
                <span>Most Asked Topics (Tap to Filter)</span>
              </h2>
              {selectedTopic && (
                <button
                  type="button"
                  onClick={() => setSelectedTopic(null)}
                  className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                >
                  Clear Topic
                </button>
              )}
            </div>

            {trendingTopics.length === 0 ? (
              <p className="text-xs text-[#526b58]">No topic clusters matched yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {trendingTopics.map((t) => {
                  const active = selectedTopic === t.topic;
                  return (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() =>
                        setSelectedTopic(active ? null : t.topic)
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? "bg-[#113822] text-[#b8dc26] border-[#113822]"
                          : "bg-[#f4f8f2] text-[#142e1b] border-[#d6e2d4] hover:border-emerald-500"
                      }`}
                    >
                      <span>{t.topic}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                          active ? "bg-white/15 text-white" : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#142e1b] flex items-center gap-1.5">
                <BarChart3 size={14} className="text-emerald-700" />
                <span>Daily Questions (IST)</span>
              </h2>
              <span className="text-[10px] text-[#526b58]">Last 14 active days</span>
            </div>

            {dailyTrend.length === 0 ? (
              <p className="text-xs text-[#526b58]">No daily data yet.</p>
            ) : (
              <div className="h-24 flex items-end gap-1.5 pt-2">
                {dailyTrend.map((d) => {
                  const pct = Math.max(12, Math.round((d.count / maxDaily) * 100));
                  return (
                    <div
                      key={d.date}
                      title={`${d.date}: ${d.count} question(s)`}
                      className="flex-1 flex flex-col items-center gap-1 min-w-0"
                    >
                      <span className="text-[9px] font-mono text-[#526b58]">{d.count}</span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-md bg-emerald-600/85"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[8px] font-mono text-gray-400 truncate max-w-full">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#d6e2d4] shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions, places, or page path (e.g. Raigad, Tarkarli, ferry)..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#cadbc7] text-xs sm:text-sm outline-none focus:border-emerald-700"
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

          <select
            value={filterPage}
            onChange={(e) => setFilterPage(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#cadbc7] text-xs font-semibold text-[#142e1b] bg-white outline-none focus:border-emerald-700"
          >
            <option value="all">All Pages ({logs.length})</option>
            {topPages.map((p) => (
              <option key={p.path} value={p.path}>
                {p.path} ({p.count})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 bg-[#edf3eb] p-1 rounded-xl">
            {(
              [
                { id: "all", label: "All" },
                { id: "itinerary", label: "Trip Plans" },
                { id: "qa", label: "General Q&A" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  filterType === tab.id
                    ? "bg-[#113822] text-white shadow-xs"
                    : "text-[#334637] hover:bg-white/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#edf3eb] text-xs text-[#526b58]">
          <div className="flex items-center gap-2">
            <span>
              Showing{" "}
              <strong className="text-[#0f2416]">
                {filteredLogs.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredLogs.length)}
              </strong>{" "}
              of <strong className="text-[#0f2416]">{filteredLogs.length}</strong> question(s)
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setFilterType("all");
                  setFilterPage("all");
                  setSelectedTopic(null);
                }}
                className="text-red-600 font-bold hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-[#cadbc7] bg-white font-bold text-[#142e1b]"
            >
              <option value={15}>15</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Logs List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white rounded-2xl border border-[#d6e2d4] animate-pulse" />
          ))}
        </div>
      ) : paginatedLogs.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-[#d6e2d4] text-center space-y-2">
          <MessageSquare size={32} className="mx-auto text-emerald-700/40" />
          <p className="text-sm font-black text-[#0f2416]">
            {hasActiveFilters ? "No questions match your filters" : "No AI questions recorded yet"}
          </p>
          <p className="text-xs text-[#526b58]">
            New questions asked to Konkan Mitra AI (chat widget or /trip-planner) will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedLogs.map((log) => (
            <div
              key={log.id}
              className="bg-white rounded-2xl p-4 border border-[#d6e2d4] shadow-2xs hover:border-emerald-400 transition-colors space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                      log.isItinerary
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-sky-100 text-sky-900"
                    }`}
                  >
                    {log.isItinerary ? <Route size={11} /> : <HelpCircle size={11} />}
                    <span>{log.isItinerary ? "Trip Plan" : "Q&A"}</span>
                  </span>

                  <span className="px-2.5 py-0.5 rounded-full bg-[#edf3eb] text-[#2D6A4F] text-[10px] font-bold flex items-center gap-1">
                    <MapPin size={10} />
                    <span>{log.pathname || "/"}</span>
                  </span>

                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Clock size={11} />
                    <span>{formatDateTime(log.createdAt)}</span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(log.question);
                      toast.success("Question copied!");
                    }}
                    title="Copy question"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Copy size={13} />
                  </button>
                  <Link
                    href="/admin/marketing/reel-maker"
                    onClick={() => {
                      navigator.clipboard?.writeText(log.question).catch(() => {});
                    }}
                    title="Turn this question into a Marketing Reel (copies question)"
                    className="px-2 py-1 rounded-lg text-[10px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center gap-1"
                  >
                    <Film size={11} />
                    <span>Make Reel</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(log.id)}
                    title="Delete log"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <p className="text-sm font-bold text-[#0f2416] leading-snug">
                &ldquo;{log.question}&rdquo;
              </p>

              {log.replyPreview && (
                <p className="text-xs text-[#526b58] bg-[#f7faf6] px-3 py-2 rounded-xl border border-[#edf3eb] line-clamp-2">
                  <strong className="text-[#142e1b]">AI Reply:</strong> {log.replyPreview}
                </p>
              )}
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white rounded-2xl border border-[#d6e2d4] px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#526b58]">
                Page <strong className="text-[#0f2416]">{safePage}</strong> of{" "}
                <strong className="text-[#0f2416]">{totalPages}</strong> ({filteredLogs.length} total)
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                  disabled={safePage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-[#cadbc7] text-[#142e1b] hover:bg-[#edf3eb] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                  disabled={safePage === totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#113822] text-white hover:bg-[#1a4d2e] disabled:opacity-40 cursor-pointer"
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
