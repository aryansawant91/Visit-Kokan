import type { Metadata } from "next";
import { getApprovedProducts } from "@/lib/hubData";
import ProductsClientView from "./ProductsClientView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Authentic Konkan Products — Alphonso Mangoes, Cashews, Kokum & Spices",
  description:
    "Shop authentic Konkan specialties directly from local producers — Ratnagiri & Devgad Alphonso mangoes, roasted cashews, kokum syrup, and Malvani masalas.",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage() {
  const initialProducts = await getApprovedProducts();
  return <ProductsClientView initialProducts={initialProducts} />;
}
