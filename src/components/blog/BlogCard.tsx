"use client";

import { useState } from "react";
import { Blog } from "@/types/blog";
import { BLOG_CATEGORIES } from "@/constants/blogCategories";
import { Clock, Eye, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const isWhitelistedRemote = (url?: string) => {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  return (
    url.includes("firebasestorage.googleapis.com") ||
    url.includes("lh3.googleusercontent.com") ||
    url.includes("images.unsplash.com") ||
    url.includes("wikimedia.org") ||
    url.includes("drive.google.com")
  );
};

export default function BlogCard({ blog }: { blog: Blog }) {
  const category = BLOG_CATEGORIES.find((c) => c.value === blog.category);
  const [imgError, setImgError] = useState(false);
  const hasImage = !imgError && Boolean(blog.coverImage);

  return (
    <Link href={`/blogs/${blog.slug}`} className="block h-full group">
      <article className="h-full bg-white rounded-2xl overflow-hidden border border-kokan-sand/35 shadow-2xs hover:shadow-lg hover:border-kokan-green/30 transition-all duration-300 flex flex-col">
        {/* Cover image */}
        <div className="relative h-48 bg-gradient-to-br from-[#e7efe5] to-[#f4efe6] overflow-hidden shrink-0">
          {hasImage ? (
            <Image
              src={blog.coverImage!}
              alt={blog.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={!isWhitelistedRemote(blog.coverImage)}
              onError={() => setImgError(true)}
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">
              {category?.emoji ?? "📝"}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
          <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-kokan-earth text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-2xs">
            {category?.emoji} {category?.label || blog.category}
          </span>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-playfair font-bold text-kokan-earth text-lg leading-snug line-clamp-2 group-hover:text-kokan-green transition-colors">
              {blog.title}
            </h3>
            <p className="text-kokan-earth/60 text-sm mt-2 line-clamp-2 leading-relaxed">
              {blog.excerpt}
            </p>
          </div>

          <div className="mt-5 pt-3.5 border-t border-kokan-sand/25 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-kokan-earth/50">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-kokan-green" /> {blog.readTime} min
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {blog.views ?? 0}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-semibold text-kokan-green group-hover:translate-x-0.5 transition-transform">
                Read <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="w-5 h-5 rounded-full bg-kokan-green/15 flex items-center justify-center text-[11px] font-bold text-kokan-green shrink-0">
                  {blog.authorName?.[0]?.toUpperCase() || "V"}
                </div>
                <span className="text-kokan-earth/65 font-medium truncate">
                  {blog.authorName}
                </span>
              </div>
              {blog.createdAt && (
                <span className="text-[11px] text-kokan-earth/40 shrink-0">
                  {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
