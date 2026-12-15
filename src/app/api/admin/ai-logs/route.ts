import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

const TOPIC_KEYWORDS: { label: string; patterns: string[] }[] = [
  { label: "Tarkarli & Malvan", patterns: ["tarkarli", "malvan", "scuba", "sindhudurg", "devbag"] },
  { label: "Ratnagiri & Ganpatipule", patterns: ["ratnagiri", "ganpatipule", "aare ware", "velneshwar"] },
  { label: "Alibaug & Murud", patterns: ["alibaug", "alibag", "murud", "janjira", "kashid", "nagaon"] },
  { label: "Dapoli & Guhagar", patterns: ["dapoli", "guhagar", "harnai", "ladghar", "murud dapoli"] },
  { label: "Treks & Forts", patterns: ["trek", "fort", "raigad", "kalsubai", "torna", "harishchandragad", "vasota", "sahyadri"] },
  { label: "Ferry & Ro-Ro", patterns: ["ferry", "ro-ro", "roro", "boat", "jetty", "dabhol", "dighi", "jaigad"] },
  { label: "Homestays & Stays", patterns: ["homestay", "stay", "resort", "hotel", "room", "villa", "wada"] },
  { label: "Budget & Transport", patterns: ["budget", "cost", "price", "train", "bus", "pune", "mumbai", "reach"] },
  { label: "Food & Mangoes", patterns: ["food", "malvani", "thali", "mango", "hapus", "kokum", "fish"] },
  { label: "Monsoon & Waterfalls", patterns: ["monsoon", "rain", "waterfall", "weather", "best time"] },
];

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
      const ref = adminDb.collection("ai_chat_logs");
      snap = cutoffIso
        ? await ref.where("createdAt", ">=", cutoffIso).orderBy("createdAt", "desc").limit(500).get()
        : await ref.orderBy("createdAt", "desc").limit(500).get();
    } catch {
      snap = await adminDb.collection("ai_chat_logs").orderBy("createdAt", "desc").limit(500).get();
    }

    const logs: Record<string, any>[] = snap.docs
      .map((doc): Record<string, any> => ({ id: doc.id, ...doc.data() }))
      .filter((l) => (!cutoffIso ? true : String(l.createdAt || "") >= cutoffIso))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    const topicCounts: Record<string, number> = {};
    const pageCounts: Record<string, number> = {};
    const byDay: Record<string, number> = {};

    for (const log of logs) {
      const text = `${log.question || ""} ${log.replyPreview || ""}`.toLowerCase();
      const path = String(log.pathname || "/");
      pageCounts[path] = (pageCounts[path] || 0) + 1;

      for (const topic of TOPIC_KEYWORDS) {
        if (topic.patterns.some((p) => text.includes(p))) {
          topicCounts[topic.label] = (topicCounts[topic.label] || 0) + 1;
        }
      }

      if (log.createdAt) {
        const d = new Date(String(log.createdAt));
        if (!Number.isNaN(d.getTime())) {
          const istDay = new Date(d.getTime() + 19_800_000).toISOString().slice(0, 10);
          byDay[istDay] = (byDay[istDay] || 0) + 1;
        }
      }
    }

    const trendingTopics = Object.entries(topicCounts)
      .sort(([, a], [, b]) => b - a)
      .map(([topic, count]) => ({ topic, count }));

    const topPages = Object.entries(pageCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([path, count]) => ({ path, count }));

    const dailyTrend = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, count]) => ({ date, count }));

    return NextResponse.json(
      { logs, trendingTopics, topPages, dailyTrend },
      { headers: { "Cache-Control": "private, max-age=30" } }
    );
  } catch (err: any) {
    console.error("AI Logs GET error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Log id is required" }, { status: 400 });
    }
    await adminDb.collection("ai_chat_logs").doc(id).delete();
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    console.error("AI Logs DELETE error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
