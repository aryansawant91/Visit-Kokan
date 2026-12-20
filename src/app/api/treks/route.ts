import { NextRequest, NextResponse } from "next/server";
import { adminDb as db } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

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

    await db.collection("treks").doc(id).update({
      ...updates,
      updatedAt: new Date().toISOString(),
    });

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
    await db.collection("treks").doc(id).delete();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
