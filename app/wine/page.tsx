import type { Metadata } from "next";
import CategoryClient from "@/components/category/CategoryClient";
import { WINE } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata("wine");

export default async function WinePage() {
  const { posts } = await loadSection(WINE);
  return <CategoryClient title={WINE.label} posts={posts} />;
}
