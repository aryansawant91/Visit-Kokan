import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { getClientIp, checkMemoryRateLimit } from "@/lib/rateLimit";
import { z } from "zod";

const reviewInput = z.object({
  targetType: z.enum(["destination","trek","listing","product"]).default("destination"),
  targetId: z.string().trim().min(1).max(200),
  targetName: z.string().max(250).optional(),
  userName: z.string().trim().min(1).max(80).default("Traveler"),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(150).optional(),
  comment: z.string().trim().min(1).max(3000),
  tip: z.string().trim().max(240).optional(),
  travelerType: z.enum(["Solo","Couple","Family","Friends Group","Backpacker"]).optional(),
  visitMonth: z.string().max(30).optional(),
});
import { Review } from "@/types/review";
import { computeStats } from "@/lib/reviewStats";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const targetType = searchParams.get("targetType") || "destination";
    const targetId = searchParams.get("targetId");

    if (!targetId) {
      return NextResponse.json({ error: "targetId is required" }, { status: 400 });
    }

    let dbReviews: Review[] = [];

    if (adminDb) {
      try {
        const snap = await adminDb
          .collection("reviews")
          .where("targetId", "==", targetId)
          .where("approved", "==", true)
          .get();

        dbReviews = snap.docs.map(d => {
          const {userId, ...review} = d.data();
          return {...review, id:d.id} as Review;
        }).filter(r => r.targetType === targetType || (!r.targetType && targetType === "destination"));
      } catch {
        return NextResponse.json({error:"Reviews unavailable"}, {status:503});
      }
    }

    // Return only real user-submitted reviews from Firestore
    const allReviews = [...dbReviews];

    // Sort newest first
    allReviews.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const stats = computeStats(allReviews);

    return NextResponse.json({
      reviews: allReviews,
      stats,
    });
  } catch (err: any) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json({ error: err.message || "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!checkMemoryRateLimit("reviews:" + getClientIp(req), 6, 60000).allowed) {
      return NextResponse.json({error:"Please wait a minute and try again."}, {status:429});
    }
    const input = reviewInput.safeParse(await req.json().catch(() => null));
    if (!input.success) return NextResponse.json({error:"Check the review details and try again."}, {status:400});
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    const author = token ? await adminAuth.verifyIdToken(token).catch(() => null) : null;
    if (token && !author) return NextResponse.json({error:"Sign in again to post your review."}, {status:401});
    const {
      targetType,
      targetId,
      targetName,
      tip,
      userName,
      rating,
      title,
      comment,
      travelerType,
      visitMonth,
    } = input.data;

    const now = new Date().toISOString();

    const newReview: Omit<Review, "id"> = {
      targetType: targetType || "destination",
      targetId,
      targetName: targetName || targetId,
      userId: author?.uid || "guest-user",
      userName: userName || "Traveler",
      tip: tip || "",
      rating: Math.max(1, Math.min(5, Number(rating))),
      title: title?.trim() || "",
      comment: comment.trim(),
      travelerType: travelerType || "Family",
      visitMonth: visitMonth || "Current Season",
      verifiedBooking: false,
      helpfulCount: 0,
      createdAt: now,
      approved: true, // Auto-approved or moderation flag
    };

    const {id: savedId} = await adminDb.collection("reviews").add(newReview);

    return NextResponse.json({
      success: true,
      review: {
        id: savedId,
        ...newReview,
      },
    });
  } catch (err: any) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: "Could not save your review. Please try again." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { reviewId, action } = body;

    if (!reviewId || action !== "helpful") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    if (adminDb && !reviewId.startsWith("torna-") && !reviewId.startsWith("tarkarli-")) {
      const docRef = adminDb.collection("reviews").doc(reviewId);
      const snap = await docRef.get();
      if (snap.exists) {
        const cur = snap.data()?.helpfulCount || 0;
        await docRef.update({ helpfulCount: cur + 1 });
      }
    }

    return NextResponse.json({ success: true, message: "Marked helpful" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
