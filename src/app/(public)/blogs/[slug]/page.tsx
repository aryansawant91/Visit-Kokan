import { cache } from "react";
import { notFound } from "next/navigation";
import { adminDb } from "@/lib/firebaseAdmin";
import { Blog } from "@/types/blog";
import BlogDetailClient from "./BlogDetailClient";

export const revalidate = 300;
type Props = {params: {slug: string}};
const getBlog = cache(async (slug: string): Promise<Blog> => {
  const result = await adminDb.collection("blogs").where("slug", "==", slug)
    .where("approved", "==", true).limit(1).get();
  if (result.empty) notFound();
  const doc = result.docs[0];
  return JSON.parse(JSON.stringify({id: doc.id, ...doc.data()}, (_key, value) =>
    value && typeof value.toDate === "function" ? value.toDate().toISOString() : value));
});

export async function generateMetadata({params}: Props) {
  const blog = await getBlog(params.slug);
  const url = "/blogs/" + encodeURIComponent(blog.slug);
  return {title: blog.title, description: blog.excerpt, alternates: {canonical: url},
    openGraph: {type: "article", title: blog.title, description: blog.excerpt, url,
      images: blog.coverImage ? [blog.coverImage] : []}};
}

export default async function Page({params}: Props) {
  return <BlogDetailClient initialBlog={await getBlog(params.slug)} />;
}
