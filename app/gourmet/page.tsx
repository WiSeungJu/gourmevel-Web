import type { Metadata } from "next";
import CategoryClient from "@/components/category/CategoryClient";
import { GOURMET } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata("gourmet");

export default async function GourmetPage() {
  const { tabs, posts } = await loadSection(GOURMET);
  return <CategoryClient title={GOURMET.label} tabs={tabs} posts={posts} />;
}
