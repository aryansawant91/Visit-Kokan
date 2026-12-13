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

    let snap;
    try {
      snap = await adminDb
        .collection("cta_clicks")
        .orderBy("createdAt", "desc")
        .limit(1000)
        .get();
    } catch {
      snap = await adminDb.collection("cta_clicks").limit(1000).get();
    }

    const rawClicks: Record<string, any>[] = snap.docs
      .map((doc): Record<string, any> => ({ id: doc.id, ...doc.data() }))
      .filter((c) => (!cutoffIso ? true : String(c.createdAt || "") >= cutoffIso))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    const byItemMap: Record<
      string,
      {
        itemName: string;
        totalClicks: number;
        whatsappClicks: number;
        bannerClicks: number;
        bookClicks: number;
        otherClicks: number;
        lastClickedAt: string;
        sources: Record<string, number>;
      }
    > = {};

    const bySource: Record<string, number> = {};
    let whatsappTotal = 0;
    let bannerTotal = 0;
    let bookTotal = 0;

    for (const c of rawClicks) {
      const name = String(c.itemName || "General").trim() || "General";
      const event = String(c.eventName || "");
      const src = String(c.source || "website");

      bySource[src] = (bySource[src] || 0) + 1;

      if (!byItemMap[name]) {
        byItemMap[name] = {
          itemName: name,
          totalClicks: 0,
          whatsappClicks: 0,
          bannerClicks: 0,
          bookClicks: 0,
          otherClicks: 0,
          lastClickedAt: String(c.createdAt || ""),
          sources: {},
        };
      }

      const entry = byItemMap[name];
      entry.totalClicks++;
      entry.sources[src] = (entry.sources[src] || 0) + 1;
      if (String(c.createdAt || "") > entry.lastClickedAt) {
        entry.lastClickedAt = String(c.createdAt || "");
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

    const leaderboard = Object.values(byItemMap).sort(
      (a, b) => b.totalClicks - a.totalClicks
    );

    return NextResponse.json({
      summary: {
        totalClicks: rawClicks.length,
        whatsappTotal,
        bannerTotal,
        bookTotal,
        uniqueItems: leaderboard.length,
      },
      leaderboard,
      bySource,
      recentClicks: rawClicks.slice(0, 60),
    });
  } catch (err: any) {
    console.error("Admin CTA clicks GET error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to load CTA analytics" },
      { status: 500 }
    );
  }
}
