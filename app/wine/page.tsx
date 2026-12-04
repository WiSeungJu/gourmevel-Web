import type { Metadata } from "next";
import CategoryClient from "@/components/category/CategoryClient";
import { WINE } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Wine | Gourmevel" };

export default async function WinePage() {
  const { posts } = await loadSection(WINE);
  return <CategoryClient kicker="Category" title={WINE.label} posts={posts} />;
}
