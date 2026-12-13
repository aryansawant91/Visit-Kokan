import { sendGAEvent } from "@next/third-parties/google";

export type GAKeyEventName =
  | "whatsapp_enquiry_click"
  | "map_route_calculated"
  | "trip_planner_generated"
  | "ferry_schedule_view"
  | "banner_cta_click"
  | "trek_book_click";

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
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never block user interaction if analytics is unavailable or blocked
  }
}
