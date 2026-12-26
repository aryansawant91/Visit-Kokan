import type { Metadata } from "next";
import { adminDb } from "@/lib/firebaseAdmin";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const slug = decodeURIComponent(params?.slug || "").trim();
  if (!slug) return {};

  try {
    if (adminDb) {
      const snap = await adminDb
        .collection("products")
        .where("slug", "==", slug)
        .limit(1)
        .get();
      if (!snap.empty) {
        const p = snap.docs[0].data() as any;
        const canonical = "/products/" + encodeURIComponent(p.slug || slug);
        return {
          title: `${p.name} — Authentic Konkan Product`,
          description:
            p.description ||
            `Buy authentic ${p.name} from ${p.region || "Konkan"}, Maharashtra on Visit Kokan.`,
          alternates: { canonical },
          openGraph: {
            images: p.images?.[0] ? [p.images[0]] : [],
          },
        };
      }
    }
  } catch {
    // Fallback canonical if DB unavailable at build/render
  }

  return {
    alternates: { canonical: "/products/" + encodeURIComponent(slug) },
  };
}

export default function ProductSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
