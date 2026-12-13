import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { Review, ReviewStats } from "@/types/review";

function computeStats(reviews: Review[]): ReviewStats {
  if (reviews.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      breakdown: [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, percent: 0 })),
    };
  }

  const total = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
  const avg = Math.round((sum / total) * 10) / 10;

  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(r.rating) === star).length;
    return {
      star,
      count,
      percent: Math.round((count / total) * 100),
    };
  });

  return {
    averageRating: avg,
    totalReviews: total,
    breakdown,
  };
}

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

        dbReviews = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as any),
        })) as Review[];
      } catch (e) {
        console.warn("Firestore reviews query fallback:", e);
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
    const body = await req.json();
    const {
      targetType,
      targetId,
      targetName,
      userId,
      userName,
      userAvatar,
      rating,
      title,
      comment,
      travelerType,
      visitMonth,
    } = body;

    if (!targetId || !comment || !rating) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const now = new Date().toISOString();

    const newReview: Omit<Review, "id"> = {
      targetType: targetType || "destination",
      targetId,
      targetName: targetName || targetId,
      userId: userId || "guest-user",
      userName: userName || "Traveler",
      userAvatar: userAvatar || "",
      rating: Math.max(1, Math.min(5, Number(rating))),
      title: title?.trim() || "",
      comment: comment.trim(),
      travelerType: travelerType || "Family",
      visitMonth: visitMonth || "Current Season",
      verifiedBooking: Boolean(userId),
      helpfulCount: 0,
      createdAt: now,
      approved: true, // Auto-approved or moderation flag
    };

    let savedId = `rev-${Date.now()}`;

    if (adminDb) {
      const docRef = await adminDb.collection("reviews").add(newReview);
      savedId = docRef.id;
    }

    return NextResponse.json({
      success: true,
      review: {
        id: savedId,
        ...newReview,
      },
    });
  } catch (err: any) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: err.message || "Failed to create review" }, { status: 500 });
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
