"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Blog } from "@/types/blog";
import BlogCard from "@/components/blog/BlogCard";
import { BLOG_CATEGORIES } from "@/constants/blogCategories";
import {
  Search,
  PenSquare,
  BookOpen,
  X,
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  Compass,
  Mountain,
  Home,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { isUnoptimizedUrl } from "@/lib/imageUtils";

type SortMode = "latest" | "popular" | "quick";
const ITEMS_PER_PAGE = 9;

export default function BlogsClientView({
  initialBlogs = [],
}: {
  initialBlogs?: Blog[];
}) {
  const { user } = useAuth();
  const [blogs, setBlogs] = useState<Blog[]>(initialBlogs);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("latest");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(initialBlogs.length === 0);

  useEffect(() => {
    fetch("/api/blogs")
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setBlogs(list);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = blogs.filter((b) => {
      if (category && b.category !== category) return false;
      if (q) {
        const match =
          b.title?.toLowerCase().includes(q) ||
          b.excerpt?.toLowerCase().includes(q) ||
          b.authorName?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "popular") return Number(b.views ?? 0) - Number(a.views ?? 0);
      if (sortBy === "quick") return Number(a.readTime ?? 0) - Number(b.readTime ?? 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [blogs, category, search, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [category, search, sortBy]);

  const showFeatured =
    currentPage === 1 && !category && !search.trim() && sortBy === "latest" && filtered.length > 1;
  const featuredBlog = showFeatured ? filtered[0] : null;
  const remaining = showFeatured ? filtered.slice(1) : filtered;
  const totalPages = Math.max(1, Math.ceil(remaining.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const gridBlogs = remaining.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const featuredCat = featuredBlog
    ? BLOG_CATEGORIES.find((c) => c.value === featuredBlog.category)
    : null;

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      {/* Editorial Hero (2-col on desktop, compact on mobile) */}
      <header className="bg-gradient-to-b from-[#edf3eb] via-[#f4f7f1] to-[#faf8f5] border-b border-kokan-sand/30 pt-4 pb-7 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-kokan-earth/75 hover:text-kokan-green bg-white border border-kokan-sand/50 rounded-full px-3.5 py-1.5 shadow-2xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Link>

            <Link
              href={user ? "/dashboard/blogs/new" : "/login"}
              className="inline-flex items-center gap-1.5 bg-kokan-green text-white px-4 py-2 rounded-full text-xs sm:text-sm font-semibold hover:bg-kokan-green/90 transition-colors shadow-xs"
            >
              <PenSquare className="w-3.5 h-3.5" /> Write a Blog
            </Link>
          </div>

          {/* Hero Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end">
            <div className="lg:col-span-7 space-y-2.5 text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 bg-white border border-kokan-green/20 text-kokan-green px-3 py-1 rounded-full text-xs font-semibold shadow-2xs">
                <BookOpen className="w-3.5 h-3.5" /> Kokan Stories
              </div>
              <h1 className="font-playfair text-3xl sm:text-4xl lg:text-5xl font-bold text-kokan-earth tracking-tight">
                Explore the Konkan Coast
              </h1>
              <p className="text-kokan-earth/65 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0">
                Travel guides, coastal food stories, Sahyadri trek diaries, and local life — written by travellers, hosts, and explorers.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative max-w-lg mx-auto lg:max-w-none">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-kokan-earth/40" />
                <input
                  type="text"
                  placeholder="Search beaches, forts, food stories, authors..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-11 pr-10 py-3 rounded-2xl border border-kokan-sand/60 bg-white shadow-xs focus:outline-none focus:ring-2 focus:ring-kokan-green/30 text-sm text-kokan-earth"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-kokan-earth/40 hover:text-kokan-earth"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Category Pills + Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                category === ""
                  ? "bg-kokan-green text-white shadow-2xs"
                  : "bg-white border border-kokan-sand/40 text-kokan-earth/65 hover:border-kokan-green/40"
              }`}
            >
              All ({blogs.length})
            </button>
            {BLOG_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(category === c.value ? "" : c.value)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === c.value
                    ? "bg-kokan-green text-white shadow-2xs"
                    : "bg-white border border-kokan-sand/40 text-kokan-earth/65 hover:border-kokan-green/40"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
            <span className="text-xs font-semibold text-kokan-earth/50 md:hidden">
              {filtered.length} {filtered.length === 1 ? "story" : "stories"}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Sort stories"
              className="w-40 sm:w-44 px-3 py-2 rounded-xl border border-kokan-sand/50 bg-white text-xs sm:text-sm font-medium text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value="latest">Latest Stories</option>
              <option value="popular">Most Read</option>
              <option value="quick">Quick Reads</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl h-72 animate-pulse border border-kokan-sand/20"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-kokan-sand/30 text-center py-14 px-4">
            <div className="text-5xl mb-3">📝</div>
            <p className="text-kokan-earth font-semibold">No matching stories found</p>
            <p className="text-xs text-kokan-earth/50 mt-1">
              Try another keyword or clear your filters.
            </p>
            {(search || category) && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-kokan-green text-white text-xs font-semibold hover:bg-kokan-green/90"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Featured Lead Story */}
            {featuredBlog && (
              <Link href={`/blogs/${featuredBlog.slug}`} className="block group">
                <article className="bg-white rounded-3xl overflow-hidden border border-kokan-sand/35 shadow-sm hover:shadow-xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-12">
                  <div className="relative h-52 sm:h-72 lg:h-full lg:min-h-[320px] lg:col-span-6 bg-[#edf3eb] overflow-hidden">
                    {featuredBlog.coverImage ? (
                      <Image
                        src={featuredBlog.coverImage}
                        alt={featuredBlog.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        unoptimized={isUnoptimizedUrl(featuredBlog.coverImage)}
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-6xl">
                        {featuredCat?.emoji ?? "📝"}
                      </div>
                    )}
                    <span className="absolute top-3.5 left-3.5 bg-kokan-green text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                      Featured Story
                    </span>
                  </div>

                  <div className="p-5 sm:p-8 lg:col-span-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5 sm:space-y-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-kokan-green bg-kokan-green/10 px-3 py-1 rounded-full">
                        {featuredCat?.emoji} {featuredCat?.label || featuredBlog.category}
                      </span>
                      <h2 className="font-playfair text-xl sm:text-3xl font-bold text-kokan-earth leading-snug group-hover:text-kokan-green transition-colors">
                        {featuredBlog.title}
                      </h2>
                      <p className="text-kokan-earth/65 text-sm sm:text-base leading-relaxed line-clamp-3">
                        {featuredBlog.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-kokan-sand/30 flex flex-wrap items-center justify-between gap-3 text-xs text-kokan-earth/55">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-kokan-earth">
                          By {featuredBlog.authorName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-kokan-green" /> {featuredBlog.readTime} min
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {featuredBlog.views ?? 0}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-bold text-kokan-green group-hover:translate-x-1 transition-transform">
                        Read Story <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </article>
              </Link>
            )}

            {/* Stories Grid */}
            <div>
              <p className="hidden md:block text-xs font-semibold uppercase tracking-wider text-kokan-earth/45 mb-4">
                Showing {filtered.length} {filtered.length === 1 ? "Story" : "Stories"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {gridBlogs.map((blog) => (
                  <BlogCard key={blog.id} blog={blog} />
                ))}
              </div>
            </div>

            {/* Pagination (when > 1 page) */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 bg-white border border-kokan-sand/35 rounded-2xl px-4 py-3 text-xs text-kokan-earth/70">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/50 hover:bg-kokan-cream/40 disabled:opacity-40 font-semibold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/50 hover:bg-kokan-cream/40 disabled:opacity-40 font-semibold"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Explore Konkan Cross-Links */}
        <section className="bg-white rounded-3xl border border-kokan-sand/35 p-5 sm:p-8 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-playfair text-lg sm:text-xl font-bold text-kokan-earth">
                Turn Stories into Your Next Trip
              </h2>
              <p className="text-xs text-kokan-earth/55 mt-0.5">
                Explore destinations, book Sahyadri treks, or find coastal homestays
              </p>
            </div>
            <Link
              href="/trip-planner"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-kokan-green text-white text-xs font-bold hover:bg-kokan-green/90 shrink-0 w-full sm:w-fit"
            >
              <Sparkles className="w-3.5 h-3.5" /> Plan My Trip
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href="/destinations"
              className="flex items-center justify-between rounded-2xl border border-kokan-sand/35 bg-[#faf8f5] px-4 py-3 hover:border-kokan-green/40 transition-colors"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-kokan-earth">
                <Compass className="w-4 h-4 text-kokan-green" /> Destinations
              </span>
              <ArrowRight className="w-4 h-4 text-kokan-green" />
            </Link>
            <Link
              href="/treks"
              className="flex items-center justify-between rounded-2xl border border-kokan-sand/35 bg-[#faf8f5] px-4 py-3 hover:border-kokan-green/40 transition-colors"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-kokan-earth">
                <Mountain className="w-4 h-4 text-kokan-green" /> Treks &amp; Batches
              </span>
              <ArrowRight className="w-4 h-4 text-kokan-green" />
            </Link>
            <Link
              href="/listings"
              className="flex items-center justify-between rounded-2xl border border-kokan-sand/35 bg-[#faf8f5] px-4 py-3 hover:border-kokan-green/40 transition-colors"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-kokan-earth">
                <Home className="w-4 h-4 text-kokan-green" /> Coastal Homestays
              </span>
              <ArrowRight className="w-4 h-4 text-kokan-green" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
