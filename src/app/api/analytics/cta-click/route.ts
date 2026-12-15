import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";

const ALLOWED_EVENTS = new Set([
  "whatsapp_enquiry_click",
  "banner_cta_click",
  "trek_book_click",
  "trip_planner_generated",
  "ferry_schedule_view",
  "map_route_calculated",
]);

function cleanStr(val: unknown, maxLen = 200): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const eventName = cleanStr(body?.eventName, 64);

    if (!ALLOWED_EVENTS.has(eventName)) {
      return NextResponse.json({ error: "Invalid event name" }, { status: 400 });
    }

    const params = body?.params && typeof body.params === "object" ? body.params : {};
    const itemName =
      cleanStr(params.item_name) ||
      cleanStr(params.trek_name) ||
      cleanStr(params.destination) ||
      cleanStr(params.route) ||
      "General";

    const rawDevice = cleanStr(body?.deviceType, 16);
    const deviceType =
      rawDevice === "mobile" || rawDevice === "tablet" || rawDevice === "desktop"
        ? rawDevice
        : "desktop";

    const doc = {
      eventName,
      itemName,
      source: cleanStr(params.source, 80) || "website",
      batchKey: cleanStr(params.batch_key, 120),
      ctaLink: cleanStr(params.cta_link, 300),
      pagePath: cleanStr(body?.pagePath, 200) || "/",
      deviceType,
      sessionId: cleanStr(body?.sessionId, 48),
      trafficSource: cleanStr(body?.trafficSource, 60) || "direct",
      createdAt: new Date().toISOString(),
    };

    await adminDb.collection("cta_clicks").add(doc);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("CTA click log error:", err);
    return NextResponse.json({ error: "Failed to log click" }, { status: 500 });
  }
}
