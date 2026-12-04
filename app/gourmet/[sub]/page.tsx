import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryClient from "@/components/category/CategoryClient";
import { GOURMET } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return GOURMET.subs.map((s) => ({ sub: s.slug }));
}

const findSub = (slug: string) => GOURMET.subs.find((s) => s.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ sub: string }> }): Promise<Metadata> {
  const sub = findSub((await params).sub);
  return { title: sub ? `${sub.label} | Gourmevel` : "Gourmevel" };
}

export default async function GourmetSubPage({ params }: { params: Promise<{ sub: string }> }) {
  const sub = findSub((await params).sub);
  if (!sub) notFound();
  const { tabs, posts } = await loadSection(GOURMET, sub);
  return <CategoryClient kicker={GOURMET.label} title={sub.label} tabs={tabs} posts={posts} />;
}
