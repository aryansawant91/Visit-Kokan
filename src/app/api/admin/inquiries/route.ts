import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    let snap;
    try {
      snap = await adminDb.collection("inquiries").orderBy("createdAt", "desc").get();
    } catch {
      snap = await adminDb.collection("inquiries").get();
    }

    const inquiries = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      );

    return NextResponse.json(inquiries);
  } catch (err: any) {
    console.error("Admin inquiries GET error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch inquiries" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const { id, status, adminNote } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Missing inquiry id" }, { status: 400 });
    }

    const updates: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };
    if (status) updates.status = status;
    if (adminNote !== undefined) updates.adminNote = String(adminNote).trim();

    await adminDb.collection("inquiries").doc(id).update(updates);
    return NextResponse.json({ success: true, id, ...updates });
  } catch (err: any) {
    console.error("Admin inquiries PATCH error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update inquiry" },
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
      return NextResponse.json({ error: "Missing inquiry id" }, { status: 400 });
    }

    await adminDb.collection("inquiries").doc(id).delete();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Admin inquiries DELETE error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to delete inquiry" },
      { status: 500 }
    );
  }
}
