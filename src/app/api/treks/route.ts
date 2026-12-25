import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { adminDb as db } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";
import { clearTrekCache } from "@/lib/trekCache";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  const all  = req.nextUrl.searchParams.get("all");

  try {
    if(req.nextUrl.searchParams.get("map")==="1"){
      const snapshot=await db.collection("treks").where("approved","==",true)
        .select("slug","name","baseVillages","coordinates","baseVillage").limit(250).get();
      const places=snapshot.docs.flatMap(doc=>{
        const t=doc.data();
        if(!/^[a-z0-9-]+$/.test(t.slug) || typeof t.name!=="string")return [];
        const villages=Array.isArray(t.baseVillages) && t.baseVillages.length?t.baseVillages:[{name:t.baseVillage,coordinates:t.coordinates}];
        return villages.flatMap((v:{name?:string;coordinates?:{lat:number;lng:number}},i:number)=>{
          const coords=v?.coordinates;
          if(!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng) ||
             coords.lat<14 || coords.lat>23 || coords.lng<70 || coords.lng>82)return [];
          return [{id:t.slug+(i?"~"+i:""),name:t.name,lat:coords.lat,lng:coords.lng,
            note:v.name?"Base village · "+v.name:"Trail location",trek:true}];
        });
      });
      return NextResponse.json(places,{headers:{"Cache-Control":"public, max-age=300, s-maxage=3600"}});
    }
    if (slug) {
      const snap = await db
        .collection("treks")
        .where("slug", "==", slug)
        .where("approved", "==", true)
        .limit(1)
        .get();

      if (snap.empty) return NextResponse.json(null, { status: 404 });
      const doc = snap.docs[0];
      const data = doc.data();
      return NextResponse.json(
        { id: doc.id, ...data },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800" } }
      );
    }

    const query = all === "true"
      ? db.collection("treks").get()
      : db.collection("treks").where("approved", "==", true).get();

    const snap = await query;
    const treks = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

    const headers = all === "true"
      ? undefined
      : { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800" };

    return NextResponse.json(treks, headers ? { headers } : undefined);
  } catch (err: any) {
    console.error("Treks GET error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const now  = new Date().toISOString();

    const trek = {
      ...body,
      approved: true,
      featured: Boolean(body.featured),
      createdAt: now,
      updatedAt: now,
    };

    const ref = await db.collection("treks").add(trek);
    clearTrekCache(trek.slug);
    revalidatePath("/treks");
    if (trek.slug) revalidatePath(`/treks/${trek.slug}`);
    return NextResponse.json({ id: ref.id, ...trek }, { status: 201 });
  } catch (err: any) {
    console.error("Treks POST error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Missing id" },
        { status: 400 }
      );
    }

    const trekRef = db.collection("treks").doc(id);
    const existingSnap = await trekRef.get();
    const existingData = existingSnap.exists ? existingSnap.data() : null;
    const now = new Date().toISOString();

    const hasWhatsappUpdate = updates.whatsappGroupLink !== undefined;
    const normalizedNewLink =
      typeof updates.whatsappGroupLink === "string" ? updates.whatsappGroupLink.trim() : "";
    const existingLink =
      typeof existingData?.whatsappGroupLink === "string"
        ? existingData.whatsappGroupLink.trim()
        : "";

    await trekRef.update({
      ...updates,
      ...(hasWhatsappUpdate ? { whatsappGroupLink: normalizedNewLink } : {}),
      updatedAt: now,
    });

    // Propagate updated WhatsApp group link to existing trek orders so confirmation pages and admin invites stay in sync
    if (hasWhatsappUpdate && normalizedNewLink !== existingLink) {
      const trekSlug =
        (typeof updates.slug === "string" && updates.slug.trim()) ||
        (typeof existingData?.slug === "string" && existingData.slug.trim()) ||
        "";

      const orderDocsMap = new Map<string, FirebaseFirestore.DocumentReference>();
      const byIdSnap = await db.collection("orders").where("trekId", "==", id).get();
      byIdSnap.docs.forEach((d) => orderDocsMap.set(d.id, d.ref));

      if (trekSlug) {
        const bySlugSnap = await db.collection("orders").where("trekSlug", "==", trekSlug).get();
        bySlugSnap.docs.forEach((d) => orderDocsMap.set(d.id, d.ref));
      }

      const refs = Array.from(orderDocsMap.values());
      for (let i = 0; i < refs.length; i += 450) {
        const batch = db.batch();
        refs.slice(i, i + 450).forEach((ref) => {
          batch.update(ref, {
            whatsappGroupLink: normalizedNewLink || null,
            updatedAt: now,
          });
        });
        await batch.commit();
      }
    }

    const affectedSlug =
      (typeof updates.slug === "string" && updates.slug) ||
      (typeof existingData?.slug === "string" && existingData.slug) ||
      undefined;
    clearTrekCache();
    revalidatePath("/treks");
    if (affectedSlug) revalidatePath(`/treks/${affectedSlug}`);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    const existingSnap = await db.collection("treks").doc(id).get();
    const existingSlug = existingSnap.exists ? existingSnap.data()?.slug : undefined;
    await db.collection("treks").doc(id).delete();
    clearTrekCache();
    revalidatePath("/treks");
    if (existingSlug) revalidatePath(`/treks/${existingSlug}`);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
