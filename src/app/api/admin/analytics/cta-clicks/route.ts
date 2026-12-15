import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const daysParam = req.nextUrl.searchParams.get("days") || "30";
    const daysNum = daysParam === "all" ? null : Number(daysParam) || 30;
    const cutoffIso = daysNum
      ? new Date(Date.now() - daysNum * 86_400_000).toISOString()
      : null;

    // Fetch filtered clicks (with fallback if composite index isn't present)
    let clicksSnap;
    try {
      const ref = adminDb.collection("cta_clicks");
      clicksSnap = cutoffIso
        ? await ref.where("createdAt", ">=", cutoffIso).orderBy("createdAt", "desc").limit(1500).get()
        : await ref.orderBy("createdAt", "desc").limit(1500).get();
    } catch {
      clicksSnap = await adminDb.collection("cta_clicks").limit(1500).get();
    }

    const rawClicks: Record<string, any>[] = clicksSnap.docs
      .map((doc): Record<string, any> => ({ id: doc.id, ...doc.data() }))
      .filter((c) => (!cutoffIso ? true : String(c.createdAt || "") >= cutoffIso))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    // Fetch orders in same window to compute click-to-booking conversion per trek
    let ordersSnap;
    try {
      const oRef = adminDb.collection("orders");
      ordersSnap = cutoffIso
        ? await oRef.where("createdAt", ">=", cutoffIso).get()
        : await oRef.limit(1000).get();
    } catch {
      ordersSnap = await adminDb.collection("orders").limit(1000).get();
    }

    const bookingsByTrek: Record<string, number> = {};
    ordersSnap.docs.forEach((doc) => {
      const o = doc.data() as Record<string, any>;
      if (cutoffIso && String(o.createdAt || "") < cutoffIso) return;
      if (o.status === "cancelled") return;
      if (o.orderType === "trek" && o.trekName) {
        const key = String(o.trekName).trim().toLowerCase();
        bookingsByTrek[key] = (bookingsByTrek[key] || 0) + 1;
      }
    });

    const byItemMap: Record<
      string,
      {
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
    > = {};

    const bySource: Record<string, number> = {};
    const byDevice: Record<string, number> = { mobile: 0, tablet: 0, desktop: 0 };
    const byTrafficSource: Record<string, number> = {};
    const byPagePath: Record<string, number> = {};
    const byDay: Record<string, number> = {};
    const byHourIst: number[] = Array(24).fill(0);
    const uniqueSessions = new Set<string>();

    let whatsappTotal = 0;
    let bannerTotal = 0;
    let bookTotal = 0;

    for (const c of rawClicks) {
      const name = String(c.itemName || "General").trim() || "General";
      const event = String(c.eventName || "");
      const src = String(c.source || "website");
      const dev = String(c.deviceType || "desktop");
      const tSrc = String(c.trafficSource || "direct");
      const page = String(c.pagePath || "/");
      const sid = String(c.sessionId || "");
      const created = String(c.createdAt || "");

      if (sid) uniqueSessions.add(sid);
      bySource[src] = (bySource[src] || 0) + 1;
      byDevice[dev] = (byDevice[dev] || 0) + 1;
      byTrafficSource[tSrc] = (byTrafficSource[tSrc] || 0) + 1;
      byPagePath[page] = (byPagePath[page] || 0) + 1;

      if (created) {
        const d = new Date(created);
        if (!Number.isNaN(d.getTime())) {
          // Format day & hour in IST (+05:30)
          const istMs = d.getTime() + 19_800_000;
          const istDate = new Date(istMs);
          const dayKey = istDate.toISOString().slice(0, 10);
          const hour = istDate.getUTCHours();
          byDay[dayKey] = (byDay[dayKey] || 0) + 1;
          byHourIst[hour] = (byHourIst[hour] || 0) + 1;
        }
      }

      if (!byItemMap[name]) {
        const matchedBookings = bookingsByTrek[name.toLowerCase()] || 0;
        byItemMap[name] = {
          itemName: name,
          totalClicks: 0,
          whatsappClicks: 0,
          bannerClicks: 0,
          bookClicks: 0,
          otherClicks: 0,
          bookingsCount: matchedBookings,
          conversionRate: 0,
          lastClickedAt: created,
          sources: {},
        };
      }

      const entry = byItemMap[name];
      entry.totalClicks++;
      entry.sources[src] = (entry.sources[src] || 0) + 1;
      if (created > entry.lastClickedAt) {
        entry.lastClickedAt = created;
      }

      if (event === "whatsapp_enquiry_click") {
        entry.whatsappClicks++;
        whatsappTotal++;
      } else if (event === "banner_cta_click") {
        entry.bannerClicks++;
        bannerTotal++;
      } else if (event === "trek_book_click") {
        entry.bookClicks++;
        bookTotal++;
      } else {
        entry.otherClicks++;
      }
    }

    const leaderboard = Object.values(byItemMap)
      .map((item) => ({
        ...item,
        conversionRate:
          item.totalClicks > 0
            ? Math.round((item.bookingsCount / item.totalClicks) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.totalClicks - a.totalClicks);

    // High-interest treks with low bookings (opportunity alerts)
    const opportunityTreks = leaderboard
      .filter((t) => t.itemName !== "General" && t.totalClicks >= 3 && t.conversionRate < 15)
      .slice(0, 5);

    const dailyTrend = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, clicks]) => ({ date, clicks }));

    const peakHourIdx = byHourIst.reduce(
      (bestIdx, count, idx, arr) => (count > arr[bestIdx] ? idx : bestIdx),
      0
    );

    const topPages = Object.entries(byPagePath)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([path, clicks]) => ({ path, clicks }));

    const topTrafficSources = Object.entries(byTrafficSource)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([source, clicks]) => ({ source, clicks }));

    return NextResponse.json(
      {
        summary: {
          totalClicks: rawClicks.length,
          uniqueSessions: uniqueSessions.size,
          whatsappTotal,
          bannerTotal,
          bookTotal,
          uniqueItems: leaderboard.length,
          peakHourIst: peakHourIdx,
          peakHourClicks: byHourIst[peakHourIdx] || 0,
        },
        leaderboard,
        opportunityTreks,
        dailyTrend,
        byDevice,
        bySource,
        topPages,
        topTrafficSources,
        hourlyDistribution: byHourIst,
        recentClicks: rawClicks.slice(0, 100),
      },
      { headers: { "Cache-Control": "private, max-age=30" } }
    );
  } catch (err: any) {
    console.error("Admin CTA clicks GET error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to load CTA analytics" },
      { status: 500 }
    );
  }
}
