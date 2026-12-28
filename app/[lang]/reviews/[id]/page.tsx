import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReviewArticle, { reviewMetadata } from "@/components/reviews/ReviewArticle";
import { isLocale } from "@/lib/articleI18n";

export const revalidate = 3600;

// 번역된 리뷰: /en/reviews/{id}, /ja/reviews/{id}, /zh/reviews/{id}
type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLocale(lang)) return {};
  return reviewMetadata(id, lang);
}

export default async function Page({ params }: Props) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  return <ReviewArticle id={id} lang={lang} />;
}
