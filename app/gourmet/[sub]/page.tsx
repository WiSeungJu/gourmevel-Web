import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryClient from "@/components/category/CategoryClient";
import { GOURMET, subHref } from "@/lib/categories";
import { loadSection } from "@/lib/sectionPage";
import { isPageKey, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return GOURMET.subs.map((s) => ({ sub: s.slug }));
}

const findSub = (slug: string) => GOURMET.subs.find((s) => s.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ sub: string }> }): Promise<Metadata> {
  const sub = findSub((await params).sub);
  if (!sub) return {};
  // lib/seo.ts 에 아직 문구가 없는 새 카테고리는 이름만
  return isPageKey(sub.slug)
    ? pageMetadata(sub.slug)
    : { title: `${sub.label} | Gourmevel`, alternates: { canonical: subHref(GOURMET, sub) } };
}

export default async function GourmetSubPage({ params }: { params: Promise<{ sub: string }> }) {
  const sub = findSub((await params).sub);
  if (!sub) notFound();
  const { tabs, posts } = await loadSection(GOURMET, sub);
  return <CategoryClient title={sub.label} tabs={tabs} posts={posts} />;
}
