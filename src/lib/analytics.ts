import { sendGAEvent } from "@next/third-parties/google";

export type GAKeyEventName =
  | "whatsapp_enquiry_click"
  | "map_route_calculated"
  | "trip_planner_generated"
  | "ferry_schedule_view"
  | "banner_cta_click"
  | "trek_book_click"
  | "destination_card_click"
  | "nearby_place_click"
  | "accommodation_click"
  | "ferry_search"
  | "map_marker_click"
  | "outbound_directions_click";

function getAnonymousSessionId(): string {
  try {
    const key = "vk_anon_sid";
    let sid = sessionStorage.getItem(key);
    if (!sid) {
      sid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    return "";
  }
}

function getDeviceType(): "mobile" | "tablet" | "desktop" {
  try {
    const w = window.innerWidth;
    if (w < 640) return "mobile";
    if (w < 1024) return "tablet";
    return "desktop";
  } catch {
    return "desktop";
  }
}

function getTrafficSource(): string {
  try {
    const sp = new URLSearchParams(window.location.search);
    const utmSource = sp.get("utm_source");
    if (utmSource) return utmSource.toLowerCase().slice(0, 40);

    const ref = document.referrer;
    if (!ref) return "direct";
    const host = new URL(ref).hostname.toLowerCase();
    if (host.includes("google")) return "google";
    if (host.includes("instagram") || host.includes("l.instagram")) return "instagram";
    if (host.includes("facebook") || host.includes("fb.")) return "facebook";
    if (host.includes("whatsapp") || host.includes("wa.me")) return "whatsapp";
    if (host.includes("youtube")) return "youtube";
    if (host.includes("visitkokan")) return "internal";
    return host.slice(0, 50);
  } catch {
    return "direct";
  }
}

export function trackGAEvent(
  eventName: GAKeyEventName,
  params?: Record<string, string | number | boolean | undefined>
) {
  if (typeof window === "undefined") return;
  try {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) cleanParams[k] = v;
      }
    }
    sendGAEvent("event", eventName, cleanParams);
    fetch("/api/analytics/cta-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName,
        params: cleanParams,
        pagePath: window.location.pathname,
        deviceType: getDeviceType(),
        sessionId: getAnonymousSessionId(),
        trafficSource: getTrafficSource(),
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never block user interaction if analytics is unavailable or blocked
  }
}
