import { Trek } from "@/types/trek";

export const TREK_CACHE_TTL_MS = 60_000 * 15; // 15 mins

export const trekMemoryCache = new Map<string, { data: Trek | null; time: number }>();

let allApprovedTreksCache: { data: Trek[]; time: number } | null = null;

export function getAllApprovedTreksCache() {
  return allApprovedTreksCache;
}

export function setAllApprovedTreksCache(data: Trek[]) {
  allApprovedTreksCache = { data, time: Date.now() };
}

export function clearTrekCache(slug?: string) {
  allApprovedTreksCache = null;
  if (slug) {
    trekMemoryCache.delete(slug.trim().toLowerCase());
  } else {
    trekMemoryCache.clear();
  }
}
