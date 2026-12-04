import type { Metadata } from "next";
import CategoryClient from "@/components/category/CategoryClient";
import { GOURMET } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Gourmet | Gourmevel" };

export default async function GourmetPage() {
  const { tabs, posts } = await loadSection(GOURMET);
  return <CategoryClient kicker="Category" title={GOURMET.label} tabs={tabs} posts={posts} />;
}
