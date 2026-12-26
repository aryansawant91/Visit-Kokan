import { adminDb } from "@/lib/firebaseAdmin";
import { SITE_URL } from "@/constants/contact";

export interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq: string;
  priority: string;
}

function toIsoDate(val?: string | {toDate(): Date}): string | undefined {
  if (!val) return undefined;
  const d = typeof val === "string" ? new Date(val) : val.toDate();
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export async function buildDynamicSitemapUrls(): Promise<SitemapUrl[]> {
  const baseUrl = SITE_URL.replace(/\/$/, "");

  const staticPaths: { path: string; changefreq: string; priority: string }[] = [
    { path: "/", changefreq: "daily", priority: "1.0" },
    { path: "/destinations", changefreq: "daily", priority: "0.9" },
    { path: "/treks", changefreq: "daily", priority: "0.9" },
    { path: "/listings", changefreq: "daily", priority: "0.85" },
    { path: "/products", changefreq: "daily", priority: "0.85" },
    { path: "/blogs", changefreq: "weekly", priority: "0.8" },
    { path: "/ferry", changefreq: "weekly", priority: "0.8" },
    { path: "/map", changefreq: "weekly", priority: "0.75" },
    { path: "/trip-planner", changefreq: "weekly", priority: "0.75" },
    { path: "/about", changefreq: "monthly", priority: "0.6" },
    { path: "/contact", changefreq: "monthly", priority: "0.6" },
    { path: "/privacy", changefreq: "yearly", priority: "0.4" },
    { path: "/terms", changefreq: "yearly", priority: "0.4" },
  ];

  const urls: SitemapUrl[] = staticPaths.map((s) => ({
    loc: `${baseUrl}${s.path}`,
    changefreq: s.changefreq,
    priority: s.priority,
  }));

  try {
    const [destSnap, trekSnap, listingSnap, productSnap, blogSnap] = await Promise.all([
      adminDb.collection("destinations").where("approved", "==", true).get().catch(() => ({ docs: [] })),
      adminDb.collection("treks").where("approved", "==", true).get().catch(() => ({ docs: [] })),
      adminDb.collection("listings").where("approved", "==", true).get().catch(() => ({ docs: [] })),
      adminDb.collection("products").where("approved", "==", true).get().catch(() => ({ docs: [] })),
      adminDb.collection("blogs").where("approved", "==", true).get().catch(() => ({ docs: [] })),
    ]);

    destSnap.docs.forEach((doc) => {
      const d = doc.data();
      const slug = d.slug || doc.id;
      urls.push({
        loc: `${baseUrl}/destinations/${slug}`,
        lastmod: toIsoDate(d.updatedAt || d.createdAt),
        changefreq: "weekly",
        priority: "0.8",
      });
    });

    trekSnap.docs.forEach((doc) => {
      const d = doc.data();
      const slug = d.slug || doc.id;
      urls.push({
        loc: `${baseUrl}/treks/${slug}`,
        lastmod: toIsoDate(d.updatedAt || d.createdAt),
        changefreq: "daily",
        priority: "0.9",
      });
    });

    listingSnap.docs.forEach((doc) => {
      const d = doc.data();
      if (d.addedBy === "seed-script") return;
      const slug = d.slug || doc.id;
      urls.push({
        loc: `${baseUrl}/listings/${slug}`,
        lastmod: toIsoDate(d.updatedAt || d.createdAt),
        changefreq: "weekly",
        priority: "0.75",
      });
    });

    productSnap.docs.forEach((doc) => {
      const d = doc.data();
      const slug = d.slug || doc.id;
      urls.push({
        loc: `${baseUrl}/products/${slug}`,
        lastmod: toIsoDate(d.updatedAt || d.createdAt),
        changefreq: "weekly",
        priority: "0.75",
      });
    });

    blogSnap.docs.forEach((doc) => {
      const d = doc.data();
      const slug = d.slug || doc.id;
      urls.push({
        loc: `${baseUrl}/blogs/${slug}`,
        lastmod: toIsoDate(d.updatedAt || d.createdAt),
        changefreq: "monthly",
        priority: "0.7",
      });
    });
  } catch (err) {
    console.error("Sitemap Firestore fetch warning:", err);
  }

  return urls;
}
