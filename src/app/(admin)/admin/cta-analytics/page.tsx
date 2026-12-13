"use client";

import { useEffect, useState } from "react";
import {
  Flame,
  MessageCircle,
  Megaphone,
  MousePointerClick,
  RefreshCw,
  FileSpreadsheet,
  Ticket,
  Clock,
  TrendingUp,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { downloadExcelWorkbook } from "@/lib/excelExport";

interface LeaderboardItem {
  itemName: string;
  totalClicks: number;
  whatsappClicks: number;
  bannerClicks: number;
  bookClicks: number;
  otherClicks: number;
  lastClickedAt: string;
  sources: Record<string, number>;
}

interface RecentClick {
  id: string;
  eventName: string;
  itemName: string;
  source: string;
  pagePath: string;
  createdAt: string;
}

interface CtaAnalyticsResponse {
  summary: {
    totalClicks: number;
    whatsappTotal: number;
    bannerTotal: number;
    bookTotal: number;
    uniqueItems: number;
  };
  leaderboard: LeaderboardItem[];
  bySource: Record<string, number>;
  recentClicks: RecentClick[];
}

export default function AdminCtaAnalyticsPage() {
  const [days, setDays] = useState<"7" | "30" | "all">("30");
  const [data, setData] = useState<CtaAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async (range: "7" | "30" | "all" = days) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics/cta-clicks?days=${range}`);
      if (!res.ok) throw new Error("Failed to load CTA analytics");
      const json = await res.json();
      setData(json);
    } catch {
      toast.error("Could not load CTA & Trending Trek clicks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const handleExportExcel = () => {
    if (!data || data.leaderboard.length === 0) {
      toast.error("No CTA click data to export");
      return;
    }
    const leaderboardRows = [
      ["VISIT KOKAN - TRENDING TREKS & CTA CLICKS REPORT"],
      ["Timeframe", days === "all" ? "All Time" : `Last ${days} Days`, "Total Clicks", data.summary.totalClicks],
      [],
      ["Rank", "Trek / Item Name", "Total Clicks", "WhatsApp Enquiries", "Banner CTA Clicks", "Book Now Clicks", "Other Clicks", "Last Clicked"],
      ...data.leaderboard.map((item, idx) => [
        idx + 1,
        item.itemName,
        item.totalClicks,
        item.whatsappClicks,
        item.bannerClicks,
        item.bookClicks,
        item.otherClicks,
        item.lastClickedAt ? new Date(item.lastClickedAt).toLocaleString("en-IN") : "-",
      ]),
    ];

    const recentRows = [
      ["RECENT CTA CLICKS FEED"],
      [],
      ["Time", "Event", "Trek / Item", "Source", "Page Path"],
      ...data.recentClicks.map((c) => [
        c.createdAt ? new Date(c.createdAt).toLocaleString("en-IN") : "-",
        c.eventName,
        c.itemName,
        c.source,
        c.pagePath,
      ]),
    ];

    downloadExcelWorkbook(
      `VisitKokan_Trending_CTA_Clicks_${new Date().toISOString().split("T")[0]}.xlsx`,
      [
        { name: "Trending Leaderboard", rows: leaderboardRows },
        { name: "Recent Clicks", rows: recentRows },
      ]
    );
    toast.success("Exported CTA analytics to Excel (.xlsx)");
  };

  const maxClicks = data?.leaderboard?.[0]?.totalClicks || 1;

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2ecc71]">
            Demand &amp; Conversion Signals
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Flame className="text-amber-400" size={22} />
            <span>Trending Treks &amp; CTA Clicks</span>
          </h1>
          <p className="text-white/50 text-xs mt-1">
            Live tracking of WhatsApp enquiries, Home Banner CTAs, and Book Now clicks across the website.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 text-xs">
            {(
              [
                { value: "7", label: "7 Days" },
                { value: "30", label: "30 Days" },
                { value: "all", label: "All Time" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  days === opt.value
                    ? "bg-[#2ecc71]/20 text-[#2ecc71]"
                    : "text-white/50 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchAnalytics(days)}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-[#2ecc71]/15 hover:bg-[#2ecc71]/25 text-[#2ecc71] border border-[#2ecc71]/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={13} />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total CTA Clicks",
            value: data?.summary.totalClicks ?? 0,
            icon: MousePointerClick,
            color: "text-white",
            bg: "bg-white/10",
          },
          {
            label: "WhatsApp Enquiries",
            value: data?.summary.whatsappTotal ?? 0,
            icon: MessageCircle,
            color: "text-[#25D366]",
            bg: "bg-[#25D366]/15",
          },
          {
            label: "Home Banner CTAs",
            value: data?.summary.bannerTotal ?? 0,
            icon: Megaphone,
            color: "text-[#b8dc26]",
            bg: "bg-[#b8dc26]/15",
          },
          {
            label: "Trek Book Clicks",
            value: data?.summary.bookTotal ?? 0,
            icon: Ticket,
            color: "text-amber-400",
            bg: "bg-amber-500/15",
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div
            key={label}
            className="bg-[#141414] border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-[11px] text-white/45 font-medium">{label}</p>
              <p className="text-2xl font-black text-white mt-1">
                {loading ? "—" : value.toLocaleString("en-IN")}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-xl ${bg} ${color} flex items-center justify-center`}>
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content: Leaderboard + Recent Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Trending Treks / Items Leaderboard */}
        <div className="lg:col-span-2 bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-[#2ecc71]" />
              <span>Most Clicked Treks &amp; Trips</span>
            </h2>
            <span className="text-[11px] text-white/40">
              {data?.leaderboard.length || 0} tracked item(s)
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-white/40">Loading leaderboard...</div>
          ) : !data || data.leaderboard.length === 0 ? (
            <div className="py-10 text-center text-xs text-white/40 space-y-1">
              <p className="text-white/60 font-semibold">No CTA clicks recorded yet</p>
              <p>Clicks on WhatsApp enquiry, Home Banner CTAs, and Trek Book buttons will appear here live.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.leaderboard.map((item, idx) => {
                const pct = Math.max(8, Math.round((item.totalClicks / maxClicks) * 100));
                return (
                  <div
                    key={item.itemName}
                    className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : idx === 1
                              ? "bg-white/15 text-white"
                              : "bg-white/5 text-white/50"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="text-sm font-bold text-white truncate">
                          {item.itemName}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#2ecc71] shrink-0">
                        {item.totalClicks} clicks
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2ecc71] to-[#b8dc26]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-white/50 flex-wrap">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[#25D366]">WhatsApp: {item.whatsappClicks}</span>
                        <span className="text-[#b8dc26]">Banner: {item.bannerClicks}</span>
                        <span className="text-amber-300">Book: {item.bookClicks}</span>
                      </div>
                      <span className="text-[10px] font-mono text-white/35">
                        Last: {item.lastClickedAt ? new Date(item.lastClickedAt).toLocaleDateString("en-IN") : "-"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Live Click Feed */}
        <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock size={15} className="text-[#2ecc71]" />
            <span>Recent Live Clicks</span>
          </h2>

          {loading ? (
            <div className="py-8 text-center text-xs text-white/40">Loading feed...</div>
          ) : !data || data.recentClicks.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/40">No recent clicks yet.</div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {data.recentClicks.map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white truncate">{c.itemName}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-white/60 shrink-0">
                      {c.eventName.replace(/_click|_generated|_view|_calculated/g, "")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-white/40">
                    <span className="truncate">{c.source} · {c.pagePath}</span>
                    <span className="shrink-0 ml-2">
                      {c.createdAt ? new Date(c.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
