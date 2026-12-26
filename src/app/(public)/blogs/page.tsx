import type { Metadata } from "next";
import { getApprovedBlogs } from "@/lib/hubData";
import BlogsClientView from "./BlogsClientView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Konkan Travel Stories, Guides & Trekking Blogs",
  description:
    "Read travel guides, fort histories, monsoon trekking tips, and coastal food stories from travelers across the Konkan coast.",
  alternates: { canonical: "/blogs" },
};

export default async function BlogsPage() {
  const initialBlogs = await getApprovedBlogs();
  return <BlogsClientView initialBlogs={initialBlogs} />;
}
