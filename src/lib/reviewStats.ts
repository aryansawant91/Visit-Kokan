import type { Review, ReviewStats } from "@/types/review";

export function computeStats(reviews: Review[]): ReviewStats {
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
