import { adminDb } from "@/lib/firebaseAdmin";
import type { Destination } from "@/types/destination";
import type { Trek } from "@/types/trek";
import type { Listing } from "@/types/listing";
import type { Product } from "@/types/product";
import type { Blog } from "@/types/blog";

function serializeDoc<T>(id: string, data: Record<string, any>): T {
  return JSON.parse(
    JSON.stringify({ id, ...data }, (_k, v) => {
      if (v && typeof v === "object" && typeof v.toDate === "function") {
        return v.toDate().toISOString();
      }
      if (v && typeof v === "object" && typeof v._seconds === "number") {
        return new Date(v._seconds * 1000).toISOString();
      }
      return v;
    })
  ) as T;
}

export async function getApprovedDestinations(): Promise<Destination[]> {
  try {
    if (!adminDb) return [];
    const snap = await adminDb
      .collection("destinations")
      .where("approved", "==", true)
      .get();
    return snap.docs
      .map((doc) => serializeDoc<Destination>(doc.id, doc.data()))
      .sort((a: any, b: any) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });
  } catch {
    return [];
  }
}

export async function getApprovedTreks(): Promise<Trek[]> {
  try {
    if (!adminDb) return [];
    const snap = await adminDb
      .collection("treks")
      .where("approved", "==", true)
      .get();
    return snap.docs
      .map((doc) => serializeDoc<Trek>(doc.id, doc.data()))
      .sort((a: any, b: any) => {
        const aOpen = Boolean(a.isBookable && a.bookingStatus === "open");
        const bOpen = Boolean(b.isBookable && b.bookingStatus === "open");
        if (aOpen && !bOpen) return -1;
        if (!aOpen && bOpen) return 1;
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });
  } catch {
    return [];
  }
}

export async function getApprovedListings(): Promise<Listing[]> {
  try {
    if (!adminDb) return [];
    const snap = await adminDb
      .collection("listings")
      .where("approved", "==", true)
      .get();
    return snap.docs
      .map((doc) => serializeDoc<Listing & { addedBy?: string }>(doc.id, doc.data()))
      .filter((item) => item.addedBy !== "seed-script")
      .sort((a: any, b: any) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });
  } catch {
    return [];
  }
}

export async function getApprovedProducts(): Promise<Product[]> {
  try {
    if (!adminDb) return [];
    const snap = await adminDb
      .collection("products")
      .where("approved", "==", true)
      .get();
    return snap.docs
      .map((doc) => serializeDoc<Product>(doc.id, doc.data()))
      .filter((p: any) => p.isActive !== false)
      .sort((a: any, b: any) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });
  } catch {
    return [];
  }
}

export async function getApprovedBlogs(): Promise<Blog[]> {
  try {
    if (!adminDb) return [];
    const snap = await adminDb
      .collection("blogs")
      .where("approved", "==", true)
      .get();
    return snap.docs
      .map((doc) => serializeDoc<Blog>(doc.id, doc.data()))
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
  } catch {
    return [];
  }
}
