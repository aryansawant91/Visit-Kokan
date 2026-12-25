"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Blog } from "@/types/blog";
import {
  Check,
  X,
  Eye,
  Trash2,
  Clock,
  Search,
  RefreshCw,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import { BLOG_CATEGORIES } from "@/constants/blogCategories";

type Tab = "pending" | "approved" | "rejected" | "all";
type SortOption = "newest" | "oldest" | "title_asc" | "read_desc";

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [previewBlog, setPreviewBlog] = useState<Blog | null>(null);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blogs");
      const data = await res.json();
      setBlogs(Array.isArray(data) ? data : []);
    } catch {
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setActionLoading(id);
    try {
      await fetch("/api/admin/blogs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      await fetchBlogs();
      if (previewBlog?.id === id) {
        setPreviewBlog((prev) =>
          prev
            ? {
                ...prev,
                status: action === "approve" ? "approved" : "rejected",
                approved: action === "approve",
              }
            : null
        );
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this blog permanently?")) return;
    setActionLoading(id);
    try {
      await fetch("/api/admin/blogs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (previewBlog?.id === id) setPreviewBlog(null);
      await fetchBlogs();
    } finally {
      setActionLoading(null);
    }
  };

  const counts = useMemo(
    () => ({
      pending: blogs.filter((b) => b.status === "pending").length,
      approved: blogs.filter((b) => b.status === "approved").length,
      rejected: blogs.filter((b) => b.status === "rejected").length,
      all: blogs.length,
    }),
    [blogs]
  );

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = blogs.filter((b) => {
      if (tab !== "all" && b.status !== tab) return false;
      if (filterCategory !== "all" && b.category !== filterCategory) return false;

      if (q) {
        const match =
          b.title?.toLowerCase().includes(q) ||
          b.excerpt?.toLowerCase().includes(q) ||
          b.authorName?.toLowerCase().includes(q) ||
          b.category?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "oldest") {
        return (
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime()
        );
      }
      if (sortBy === "title_asc") {
        return (a.title || "").localeCompare(b.title || "");
      }
      if (sortBy === "read_desc") {
        return Number(b.readTime ?? 0) - Number(a.readTime ?? 0);
      }
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });

    return list;
  }, [blogs, tab, filterCategory, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedBlogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tab, searchQuery, filterCategory, sortBy, pageSize]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterCategory !== "all" ||
    sortBy !== "newest";

  const clearFilters = () => {
    setSearchQuery("");
    setFilterCategory("all");
    setSortBy("newest");
  };

  const TABS: { key: Tab; label: string; color: string }[] = [
    {
      key: "pending",
      label: "Pending",
      color: "text-amber-300 bg-amber-500/15 border-amber-500/30",
    },
    {
      key: "approved",
      label: "Approved",
      color: "text-[#2ecc71] bg-[#2ecc71]/15 border-[#2ecc71]/30",
    },
    {
      key: "rejected",
      label: "Rejected",
      color: "text-red-400 bg-red-500/15 border-red-500/30",
    },
    {
      key: "all",
      label: "All",
      color: "text-white bg-white/15 border-white/30",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-white text-xl font-semibold">Blog Approvals</h1>
          <p className="text-white/40 text-sm mt-0.5">
            Review, preview, and publish user blog submissions
          </p>
        </div>
        <button
          type="button"
          onClick={fetchBlogs}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Tabs + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                tab === t.key
                  ? t.color
                  : "bg-white/5 text-white/45 border-white/10 hover:bg-white/10"
              }`}
            >
              {t.label}
              <span className="ml-2 bg-black/25 px-1.5 py-0.5 rounded-full text-xs">
                {counts[t.key]}
              </span>
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[#2ecc71] hover:underline inline-flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Reset filters
          </button>
        )}
      </div>

      {/* Search, Filter, Sort & Page Size Toolbar */}
      <div className="bg-[#141414] border border-white/10 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, excerpt, author..."
            className="w-full pl-9 pr-8 py-2 text-sm rounded-xl bg-black/30 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-[#2ecc71]/50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/35 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          aria-label="Filter by category"
          className="w-full px-3 py-2 text-sm rounded-xl bg-black/30 border border-white/10 text-white focus:outline-none focus:border-[#2ecc71]/50"
        >
          <option value="all" className="bg-[#141414]">
            All Categories
          </option>
          {BLOG_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value} className="bg-[#141414]">
              {c.emoji} {c.label}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-white/35 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort blogs"
              className="w-full pl-8 pr-2 py-2 text-sm rounded-xl bg-black/30 border border-white/10 text-white focus:outline-none focus:border-[#2ecc71]/50"
            >
              <option value="newest" className="bg-[#141414]">
                Newest
              </option>
              <option value="oldest" className="bg-[#141414]">
                Oldest
              </option>
              <option value="title_asc" className="bg-[#141414]">
                Title (A–Z)
              </option>
              <option value="read_desc" className="bg-[#141414]">
                Longest Read
              </option>
            </select>
          </div>

          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            aria-label="Blogs per page"
            className="w-20 px-2 py-2 text-sm rounded-xl bg-black/30 border border-white/10 text-white focus:outline-none focus:border-[#2ecc71]/50"
          >
            <option value={10} className="bg-[#141414]">
              10 / pg
            </option>
            <option value={20} className="bg-[#141414]">
              20 / pg
            </option>
            <option value={50} className="bg-[#141414]">
              50 / pg
            </option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="bg-[#141414] border border-white/5 rounded-xl h-24 animate-pulse"
            />
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="bg-[#141414] border border-white/5 rounded-xl p-12 text-center">
          <Clock className="w-10 h-10 text-white/10 mx-auto mb-3" />
          <p className="text-white/40 text-sm">
            {hasActiveFilters
              ? "No blogs match your search or filters."
              : `No ${tab === "all" ? "" : tab + " "}blogs`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 px-4 py-2 rounded-xl bg-[#2ecc71]/20 text-[#2ecc71] border border-[#2ecc71]/30 text-xs font-semibold hover:bg-[#2ecc71]/30"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paginatedBlogs.map((blog) => {
              const category = BLOG_CATEGORIES.find(
                (c) => c.value === blog.category
              );
              const isBusy = actionLoading === blog.id;
              return (
                <div
                  key={blog.id}
                  className="bg-[#141414] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-white/20 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-white/90 font-medium truncate">
                        {blog.title}
                      </h3>
                      {tab === "all" && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full capitalize font-semibold ${
                            blog.status === "approved"
                              ? "bg-[#2ecc71]/15 text-[#2ecc71]"
                              : blog.status === "rejected"
                              ? "bg-red-500/15 text-red-400"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {blog.status}
                        </span>
                      )}
                    </div>
                    <p className="text-white/40 text-xs mt-0.5 line-clamp-2">
                      {blog.excerpt}
                    </p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="text-white/35 text-xs">
                        {category?.emoji} {category?.label || blog.category}
                      </span>
                      <span className="text-white/35 text-xs">
                        {blog.readTime} min read
                      </span>
                      <span className="text-white/35 text-xs">
                        by {blog.authorName}
                      </span>
                      <span className="text-[11px] capitalize bg-white/5 text-white/45 px-2 py-0.5 rounded-full">
                        {blog.authorRole}
                      </span>
                      {blog.createdAt && (
                        <span className="text-white/25 text-xs">
                          {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setPreviewBlog(blog)}
                      title="Preview blog content"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl border border-white/10 text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Preview
                    </button>

                    {blog.approved && (
                      <Link
                        href={`/blogs/${blog.slug}`}
                        target="_blank"
                        title="Open live blog"
                        className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors"
                      >
                        <Eye className="w-4 h-4 text-white/50" />
                      </Link>
                    )}

                    {blog.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAction(blog.id, "reject")}
                          disabled={isBusy}
                          title="Reject"
                          className="p-2 rounded-xl border border-red-500/25 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                        >
                          <X className="w-4 h-4 text-red-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(blog.id, "approve")}
                          disabled={isBusy}
                          title="Approve & publish"
                          className="p-2 rounded-xl border border-[#2ecc71]/30 hover:bg-[#2ecc71]/15 transition-colors disabled:opacity-50"
                        >
                          {isBusy ? (
                            <div className="w-4 h-4 border-2 border-[#2ecc71] border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Check className="w-4 h-4 text-[#2ecc71]" />
                          )}
                        </button>
                      </>
                    )}

                    {blog.status === "approved" && (
                      <button
                        type="button"
                        onClick={() => handleAction(blog.id, "reject")}
                        disabled={isBusy}
                        className="px-3 py-1.5 text-xs border border-red-500/25 hover:bg-red-500/10 text-red-400 rounded-xl transition-colors disabled:opacity-50"
                      >
                        Unpublish
                      </button>
                    )}

                    {blog.status === "rejected" && (
                      <button
                        type="button"
                        onClick={() => handleAction(blog.id, "approve")}
                        disabled={isBusy}
                        className="px-3 py-1.5 text-xs border border-[#2ecc71]/30 hover:bg-[#2ecc71]/15 text-[#2ecc71] rounded-xl transition-colors disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(blog.id)}
                      disabled={isBusy}
                      title="Delete permanently"
                      className="p-2 rounded-xl border border-white/10 hover:bg-red-500/10 hover:border-red-500/20 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4 text-white/35 hover:text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-xs text-white/55">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{" "}
              {filteredAndSorted.length} blogs
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed font-medium text-white/80"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>

              <span className="px-2.5 font-semibold text-white/80">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed font-medium text-white/80"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Blog Preview Modal */}
      {previewBlog && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/15 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/10">
              <div className="min-w-0">
                <h2 className="text-white font-semibold text-base">
                  {previewBlog.title}
                </h2>
                <p className="text-white/40 text-xs mt-0.5">
                  By {previewBlog.authorName} ({previewBlog.authorRole}) ·{" "}
                  {previewBlog.readTime} min read
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBlog(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm text-white/75 leading-relaxed">
              {previewBlog.excerpt && (
                <p className="text-white/60 italic border-l-2 border-[#2ecc71]/40 pl-3">
                  {previewBlog.excerpt}
                </p>
              )}
              <div className="whitespace-pre-wrap">{previewBlog.content}</div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-white/10 bg-black/20">
              {previewBlog.status !== "approved" && (
                <button
                  type="button"
                  disabled={actionLoading === previewBlog.id}
                  onClick={() => handleAction(previewBlog.id, "approve")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2ecc71]/20 text-[#2ecc71] border border-[#2ecc71]/30 text-xs font-semibold hover:bg-[#2ecc71]/30 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" /> Approve &amp; Publish
                </button>
              )}
              {previewBlog.status !== "rejected" && (
                <button
                  type="button"
                  disabled={actionLoading === previewBlog.id}
                  onClick={() => handleAction(previewBlog.id, "reject")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/15 text-red-400 border border-red-500/25 text-xs font-semibold hover:bg-red-500/25 disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />{" "}
                  {previewBlog.status === "approved" ? "Unpublish" : "Reject"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
