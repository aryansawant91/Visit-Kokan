"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import type {SearchStats} from "@/lib/searchInsights";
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
  Smartphone,
  Monitor,
  Users,
  AlertTriangle,
  Globe,
  Search,
  BarChart3,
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
  bookingsCount: number;
  conversionRate: number;
  lastClickedAt: string;
  sources: Record<string, number>;
}

interface RecentClick {
  id: string;
  eventName: string;
  itemName: string;
  source: string;
  pagePath: string;
  deviceType?: string;
  trafficSource?: string;
  createdAt: string;
}

interface CtaAnalyticsResponse {
  summary: {
    totalClicks: number;
    uniqueSessions: number;
    whatsappTotal: number;
    bannerTotal: number;
    bookTotal: number;
    uniqueItems: number;
    peakHourIst: number;
    peakHourClicks: number;
  };
  leaderboard: LeaderboardItem[];
  opportunityTreks: LeaderboardItem[];
  dailyTrend: { date: string; clicks: number }[];
  byDevice: Record<string, number>;
  bySource: Record<string, number>;
  topPages: { path: string; clicks: number }[];
  topTrafficSources: { source: string; clicks: number }[];
  hourlyDistribution: number[];
  recentClicks: RecentClick[];
}

function formatHourIst(hour24: number): string {
  const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const suffix = hour24 < 12 ? "AM" : "PM";
  return `${h}:00 ${suffix}`;
}

export default function AdminCtaAnalyticsPage() {
  const [days, setDays] = useState<"7" | "30" | "all">("30");
  const [data, setData] = useState<CtaAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [eventFilter, setEventFilter] = useState<
    "all" | "whatsapp_enquiry_click" | "banner_cta_click" | "trek_book_click" | "other"
  >("all");

  const [stats,setStats]=useState<SearchStats|null|undefined>();
  const requestId=useRef(0);
  const fetchAnalytics = async (range: "7" | "30" | "all" = days) => {
    setLoading(true);
    const id=++requestId.current;
    setStats(undefined);
    void fetch("/api/admin/analytics/search?days="+range)
      .then(r=>r.ok?r.json():null).catch(()=>null)
      .then(result=>{if(id===requestId.current)setStats(result)});
    try {
      const res = await fetch(`/api/admin/analytics/cta-clicks?days=${range}`);
      if (!res.ok) throw new Error("Failed to load CTA analytics");
      const json = await res.json();
      if(id===requestId.current)setData(json);
    } catch {
      toast.error("Could not load CTA & User Behavior analytics");
    } finally {
      if(id===requestId.current)setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const filteredLeaderboard = useMemo(() => {
    if (!data?.leaderboard) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.leaderboard;
    return data.leaderboard.filter((item) =>
      item.itemName.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const filteredRecent = useMemo(() => {
    if (!data?.recentClicks) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.recentClicks.filter((c) => {
      if (eventFilter === "other") {
        if (
          c.eventName === "whatsapp_enquiry_click" ||
          c.eventName === "banner_cta_click" ||
          c.eventName === "trek_book_click"
        ) {
          return false;
        }
      } else if (eventFilter !== "all" && c.eventName !== eventFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.itemName?.toLowerCase().includes(q) ||
        c.pagePath?.toLowerCase().includes(q) ||
        c.trafficSource?.toLowerCase().includes(q)
      );
    });
  }, [data, searchQuery, eventFilter]);

  const handleExportExcel = () => {
    if (!data || data.leaderboard.length === 0) {
      toast.error("No CTA click data to export");
      return;
    }

    const leaderboardRows = [
      ["VISIT KOKAN - USER BEHAVIOR & TRENDING TREKS REPORT"],
      [
        "Timeframe",
        days === "all" ? "All Time" : `Last ${days} Days`,
        "Total Clicks",
        data.summary.totalClicks,
        "Unique Sessions",
        data.summary.uniqueSessions,
      ],
      [],
      [
        "Rank",
        "Trek / Item Name",
        "Total Clicks",
        "WhatsApp Enquiries",
        "Banner CTA Clicks",
        "Book Now Clicks",
        "Other Clicks",
        "Bookings",
        "Conversion (%)",
        "Last Clicked",
      ],
      ...data.leaderboard.map((item, idx) => [
        idx + 1,
        item.itemName,
        item.totalClicks,
        item.whatsappClicks,
        item.bannerClicks,
        item.bookClicks,
        item.otherClicks,
        item.bookingsCount,
        `${item.conversionRate}%`,
        item.lastClickedAt ? new Date(item.lastClickedAt).toLocaleString("en-IN") : "-",
      ]),
    ];

    const dailyRows = [
      ["DAILY CTA CLICKS TREND (IST)"],
      [],
      ["Date", "Total Clicks"],
      ...data.dailyTrend.map((d) => [d.date, d.clicks]),
    ];

    const behaviorRows = [
      ["USER BEHAVIOR BREAKDOWN"],
      [],
      ["Device Type", "Clicks"],
      ...Object.entries(data.byDevice || {}).map(([k, v]) => [k, v]),
      [],
      ["Traffic Source", "Clicks"],
      ...data.topTrafficSources.map((s) => [s.source, s.clicks]),
      [],
      ["Top Page Path", "Clicks"],
      ...data.topPages.map((p) => [p.path, p.clicks]),
    ];

    const recentRows = [
      ["RECENT CTA CLICKS FEED"],
      [],
      ["Time", "Event", "Trek / Item", "Device", "Traffic Source", "Page Path"],
      ...data.recentClicks.map((c) => [
        c.createdAt ? new Date(c.createdAt).toLocaleString("en-IN") : "-",
        c.eventName,
        c.itemName,
        c.deviceType || "desktop",
        c.trafficSource || "direct",
        c.pagePath,
      ]),
    ];

    downloadExcelWorkbook(
      `VisitKokan_Behavior_Analytics_${new Date().toISOString().split("T")[0]}.xlsx`,
      [
        { name: "Trending & Conversion", rows: leaderboardRows },
        { name: "Daily Trend", rows: dailyRows },
        { name: "Behavior Breakdown", rows: behaviorRows },
        { name: "Recent Clicks", rows: recentRows },
      ]
    );
    toast.success("Exported full behavior analytics to Excel (.xlsx)");
  };

  const maxClicks = filteredLeaderboard[0]?.totalClicks || 1;
  const maxDaily = Math.max(1, ...(data?.dailyTrend.map((d) => d.clicks) || [1]));
  const maxHourly = Math.max(1, ...(data?.hourlyDistribution || [1]));
  const totalDevices = Math.max(
    1,
    (data?.byDevice?.mobile || 0) +
      (data?.byDevice?.desktop || 0) +
      (data?.byDevice?.tablet || 0)
  );
  const mobilePct = Math.round(((data?.byDevice?.mobile || 0) / totalDevices) * 100);
  const desktopPct = Math.round(((data?.byDevice?.desktop || 0) / totalDevices) * 100);

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2ecc71]">
            User Behavior &amp; Conversion Intelligence
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Flame className="text-amber-400" size={22} />
            <span>Trending Treks &amp; User Behavior</span>
          </h1>
          <p className="text-white/50 text-xs mt-1">
            Track WhatsApp enquiries, Home Banner CTAs, Book clicks, conversion rates, peak hours &amp; traffic sources.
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

      <section className="bg-white/5 rounded-2xl border border-white/10 p-4 text-white">
        <h2 className="font-semibold">Site searches</h2>
        {!stats?<p className="text-xs text-white/70 mt-2">{stats===null?"Search data unavailable":"Loading…"}</p>:<>
          <p className="text-xs text-white/70 my-2">{stats.total} searches · {stats.empty} without results {stats.limited && " · Latest 1,500 daily term totals"}</p>
          <div className="grid sm:grid-cols-2 gap-5">
          {(["top","misses"] as const).map(key=><div key={key}>
            <h3 className="font-medium text-sm text-[#64d69a]">{key==="top"?"Popular searches":"No matching results"}</h3>
            {stats[key].length===0 && <p className="text-white/60 text-xs mt-2">No searches here yet</p>}
            {stats[key].map(([term,count])=><div key={term} className="flex justify-between gap-2 border-t border-white/10 mt-2 pt-1 text-sm"><span className="break-all">{term}</span><b>{count}</b></div>)}
          </div>)}
          </div></>}
      </section>
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: "Total CTA Clicks",
            value: loading ? "—" : (data?.summary.totalClicks ?? 0).toLocaleString("en-IN"),
            icon: MousePointerClick,
            color: "text-white",
            bg: "bg-white/10",
          },
          {
            label: "Interested Sessions",
            value: loading ? "—" : (data?.summary.uniqueSessions ?? 0).toLocaleString("en-IN"),
            icon: Users,
            color: "text-sky-300",
            bg: "bg-sky-500/15",
          },
          {
            label: "WhatsApp Enquiries",
            value: loading ? "—" : (data?.summary.whatsappTotal ?? 0).toLocaleString("en-IN"),
            icon: MessageCircle,
            color: "text-[#25D366]",
            bg: "bg-[#25D366]/15",
          },
          {
            label: "Home Banner CTAs",
            value: loading ? "—" : (data?.summary.bannerTotal ?? 0).toLocaleString("en-IN"),
            icon: Megaphone,
            color: "text-[#b8dc26]",
            bg: "bg-[#b8dc26]/15",
          },
          {
            label: "Trek Book Clicks",
            value: loading ? "—" : (data?.summary.bookTotal ?? 0).toLocaleString("en-IN"),
            icon: Ticket,
            color: "text-amber-400",
            bg: "bg-amber-500/15",
          },
          {
            label: "Peak Hour (IST)",
            value: loading
              ? "—"
              : data?.summary.peakHourClicks
              ? formatHourIst(data.summary.peakHourIst)
              : "N/A",
            icon: Clock,
            color: "text-purple-300",
            bg: "bg-purple-500/15",
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div
            key={label}
            className="bg-[#141414] border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-white/45 font-medium truncate">{label}</p>
              <p className="text-xl font-black text-white mt-1 truncate">{value}</p>
            </div>
            <div className={`w-9 h-9 rounded-xl ${bg} ${color} flex items-center justify-center shrink-0`}>
              <Icon size={16} />
            </div>
          </div>
        ))}
      </div>

      {/* Drop-Off Opportunity Alert */}
      {!loading && data && data.opportunityTreks.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
            <AlertTriangle size={15} />
            <span>High Interest, Low Booking Opportunity</span>
          </div>
          <p className="text-[11px] text-white/70">
            These treks are getting strong CTA clicks but under 15% booking conversion — consider updating departure dates, pricing, or pushing a batch offer:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {data.opportunityTreks.map((t) => (
              <span
                key={t.itemName}
                className="px-3 py-1 rounded-full bg-black/40 border border-amber-500/30 text-[11px] text-amber-200 font-semibold"
              >
                {t.itemName}: {t.totalClicks} clicks → {t.bookingsCount} bookings ({t.conversionRate}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Behavior Charts Row: 14-Day Trend + Device & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily Clicks Trend */}
        <div className="lg:col-span-2 bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 size={16} className="text-[#2ecc71]" />
              <span>Daily CTA Activity Trend</span>
            </h2>
            <span className="text-[11px] text-white/40">Last 14 active days (IST)</span>
          </div>

          {!data || data.dailyTrend.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-white/35">
              Not enough daily activity data yet.
            </div>
          ) : (
            <div className="h-40 flex items-end gap-2 pt-4">
              {data.dailyTrend.map((d) => {
                const heightPct = Math.max(8, Math.round((d.clicks / maxDaily) * 100));
                return (
                  <div
                    key={d.date}
                    className="flex-1 flex flex-col items-center gap-1.5 group min-w-0"
                    title={`${d.date}: ${d.clicks} clicks`}
                  >
                    <span className="text-[10px] font-mono text-white/50 group-hover:text-[#b8dc26]">
                      {d.clicks}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#2ecc71]/70 to-[#b8dc26] group-hover:brightness-110 transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-white/40 font-mono truncate max-w-full">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Device Split + Hourly Peak */}
        <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-5">
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone size={15} className="text-[#b8dc26]" />
              <span>Device Split</span>
            </h2>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden flex">
              <div
                className="bg-[#2ecc71] h-full"
                style={{ width: `${mobilePct}%` }}
                title={`Mobile: ${mobilePct}%`}
              />
              <div
                className="bg-sky-400 h-full"
                style={{ width: `${desktopPct}%` }}
                title={`Desktop: ${desktopPct}%`}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-white/70">
              <span className="flex items-center gap-1">
                <Smartphone size={12} className="text-[#2ecc71]" /> Mobile {mobilePct}% ({data?.byDevice?.mobile || 0})
              </span>
              <span className="flex items-center gap-1">
                <Monitor size={12} className="text-sky-400" /> Desktop {desktopPct}% ({data?.byDevice?.desktop || 0})
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Clock size={13} className="text-purple-300" />
                <span>24h Activity (IST)</span>
              </span>
              <span className="text-[10px] text-white/40">Best time to post</span>
            </div>
            <div className="h-14 flex items-end gap-0.5">
              {(data?.hourlyDistribution || Array(24).fill(0)).map((cnt, hr) => {
                const hPct = cnt > 0 ? Math.max(12, Math.round((cnt / maxHourly) * 100)) : 4;
                return (
                  <div
                    key={hr}
                    title={`${formatHourIst(hr)}: ${cnt} click(s)`}
                    className={`flex-1 rounded-t-xs ${
                      cnt > 0 ? "bg-purple-400/80" : "bg-white/10"
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] font-mono text-white/35">
              <span>12 AM</span>
              <span>12 PM</span>
              <span>11 PM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Traffic Sources & Top Pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Globe size={15} className="text-sky-400" />
            <span>Top Traffic Sources</span>
          </h2>
          {!data || data.topTrafficSources.length === 0 ? (
            <p className="text-xs text-white/40">No traffic source data yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {data.topTrafficSources.map((s) => (
                <div
                  key={s.source}
                  className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs"
                >
                  <span className="text-white/80 font-medium capitalize truncate">
                    {s.source}
                  </span>
                  <span className="font-mono font-bold text-[#2ecc71]">{s.clicks}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp size={15} className="text-[#b8dc26]" />
            <span>Top Converting Pages</span>
          </h2>
          {!data || data.topPages.length === 0 ? (
            <p className="text-xs text-white/40">No page path data yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {data.topPages.map((p) => (
                <div
                  key={p.path}
                  className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs gap-2"
                >
                  <span className="text-white/75 font-mono truncate text-[11px]">
                    {p.path}
                  </span>
                  <span className="font-mono font-bold text-[#b8dc26] shrink-0">
                    {p.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content: Leaderboard + Recent Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Trending Treks / Items Leaderboard with Conversion */}
        <div className="lg:col-span-2 bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-[#2ecc71]" />
              <span>Most Clicked Treks &amp; Conversion Rate</span>
            </h2>

            <div className="relative w-full sm:w-56">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter trek or page..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#2ecc71]/40"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-white/40">Loading leaderboard...</div>
          ) : filteredLeaderboard.length === 0 ? (
            <div className="py-10 text-center text-xs text-white/40 space-y-1">
              <p className="text-white/60 font-semibold">No CTA clicks recorded yet</p>
              <p>Clicks on WhatsApp enquiry, Home Banner CTAs, and Trek Book buttons will appear here live.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLeaderboard.map((item, idx) => {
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
                      <div className="flex items-center gap-2 shrink-0">
                        {item.bookingsCount > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {item.bookingsCount} booked ({item.conversionRate}%)
                          </span>
                        )}
                        <span className="text-xs font-mono font-bold text-[#2ecc71]">
                          {item.totalClicks} clicks
                        </span>
                      </div>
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

        {/* Filterable Recent Live Click Feed */}
        <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock size={15} className="text-[#2ecc71]" />
              <span>Recent Live Clicks</span>
            </h2>
            <span className="text-[10px] text-white/40">{filteredRecent.length} shown</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { value: "all", label: "All" },
                { value: "whatsapp_enquiry_click", label: "WhatsApp" },
                { value: "banner_cta_click", label: "Banner" },
                { value: "trek_book_click", label: "Book" },
                { value: "other", label: "Other" },
              ] as const
            ).map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setEventFilter(f.value)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                  eventFilter === f.value
                    ? "bg-[#2ecc71]/20 text-[#2ecc71]"
                    : "bg-white/5 text-white/50 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-white/40">Loading feed...</div>
          ) : filteredRecent.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/40">No matching clicks yet.</div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredRecent.map((c) => (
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
                  <div className="flex items-center justify-between text-[10px] text-white/45 gap-2">
                    <span className="truncate">
                      {c.deviceType === "mobile" ? "📱" : "💻"} {c.trafficSource || "direct"} · {c.pagePath}
                    </span>
                    <span className="shrink-0">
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
