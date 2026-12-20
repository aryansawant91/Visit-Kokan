"use client";

import React, { useState, useEffect } from "react";
import { Review } from "@/types/review";
import { computeStats } from "@/lib/reviewStats";
import RatingSummary from "./RatingSummary";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import { Filter, Star, Loader2, Sparkles, CheckCircle2 } from "lucide-react";

interface Props {
  targetType: "destination" | "trek" | "listing" | "product";
  targetId: string;
  targetName?: string;
  openFormTrigger?: number;
}

type FilterOption = "tips" | "all" | "5star" | "family" | "couple";

export default function ReviewList({ targetType, targetId, targetName, openFormTrigger }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const stats = React.useMemo(() => computeStats(reviews), [reviews]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption>("all");
  const [successToast, setSuccessToast] = useState(false);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setLoading(true);
    setReviews([]);
    setActiveFilter("all");
    const params = new URLSearchParams({targetType, targetId});
    fetch("/api/reviews?" + params, {signal: controller.signal})
      .then(async response => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) setReviews(data.reviews);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [targetType, targetId, retry]);

  useEffect(() => {
    if (openFormTrigger && openFormTrigger > 0) {
      setShowForm(true);
    }
  }, [openFormTrigger]);

  const handleReviewSuccess = (newReview: Review) => {
    setReviews((prev) => [newReview, ...prev]);
    setFailed(false);
    setActiveFilter("all");
    setShowForm(false);
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 4000);
  };

  const filteredReviews = reviews.filter((r) => {
    if (activeFilter === "tips") return Boolean(r.tip);
    if (activeFilter === "5star") return r.rating === 5;
    if (activeFilter === "family") return r.travelerType?.toLowerCase().includes("family");
    if (activeFilter === "couple") return r.travelerType?.toLowerCase().includes("couple");
    return true;
  });

  return (
    <div className="space-y-5" id="reviews-section">
      {/* Success Notification */}
      {successToast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-300">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>Thank you! Your traveler review has been posted and is now live.</span>
        </div>
      )}

      {/* 1. Rating Summary Banner */}
      <RatingSummary
        stats={stats}
        onWriteReview={() => setShowForm(!showForm)}
        title={targetName ? `Reviews for ${targetName}` : "Traveler Reviews"}
      />

      {/* 2. Review Form (Collapsible or Triggered) */}
      {showForm && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <ReviewForm
            targetType={targetType}
            targetId={targetId}
            targetName={targetName}
            onSuccess={handleReviewSuccess}
            onClose={() => setShowForm(false)}
          />
        </div>
      )}

      {/* 3. Review Filter Chips */}
      {reviews.length > 0 && <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Filter size={12} /> Filter:
        </span>
        <button
          onClick={() => setActiveFilter("all")}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shrink-0 ${
            activeFilter === "all"
              ? "bg-[#1b4329] text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          All Reviews ({reviews.length})
        </button>
        {reviews.some(r => r.tip) && <button type="button" onClick={() => setActiveFilter("tips")}
          aria-pressed={activeFilter === "tips"}
          className="shrink-0 px-3 py-2 rounded-full text-xs font-semibold border border-[#cadbc7] text-[#204e3a] aria-pressed:bg-[#1b4329] aria-pressed:text-white">
          Traveller tips ({reviews.filter(r => r.tip).length})
        </button>}
        <button
          onClick={() => setActiveFilter("5star")}
          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shrink-0 ${
            activeFilter === "5star"
              ? "bg-[#1b4329] text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <Star size={11} className="fill-amber-400 text-amber-500" />
          5-Star Experiences
        </button>
        <button
          onClick={() => setActiveFilter("family")}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shrink-0 ${
            activeFilter === "family"
              ? "bg-[#1b4329] text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          Families
        </button>
        <button
          onClick={() => setActiveFilter("couple")}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shrink-0 ${
            activeFilter === "couple"
              ? "bg-[#1b4329] text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          Couples
        </button>
      </div>}

      {/* 4. List of Reviews */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-[#cadbc7] shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#dce7da]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 bg-[#edf3eb] rounded" />
                    <div className="h-2.5 w-16 bg-[#edf3eb] rounded" />
                  </div>
                </div>
                <div className="h-4 w-16 bg-amber-100/70 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3 w-full bg-[#edf3eb] rounded" />
                <div className="h-3 w-4/5 bg-[#edf3eb] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : failed ? (
        <button type="button" onClick={() => setRetry(n => n + 1)} className="text-sm underline p-2">Reviews unavailable · Retry</button>
      ) : !reviews.length ? null : filteredReviews.length > 0 ? (
        <div className="space-y-3">
          {filteredReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-white rounded-3xl border border-[#e2ede0] p-6">
          <div className="text-2xl mb-1">✍️</div>
          <p className="text-xs font-bold text-[#102416]">No reviews match this filter</p>
          <p className="text-[11px] text-[#526b58] mt-0.5">
            Switch back to &quot;All Reviews&quot; to read other traveler experiences.
          </p>
        </div>
      )}
    </div>
  );
}

