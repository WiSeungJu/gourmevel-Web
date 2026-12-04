"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { urlFor } from "@/sanity/lib/image";

export interface Article {
  _id: string;
  title: string;
  subtitle?: string;
  slug: { current: string };
  mainImage?: any;
  categories?: string[];
  publishedAt: string;
  externalUrl?: string;
}

export const imageUrl = (image: any, w = 1600): string | undefined => {
  if (!image) return undefined;
  if (image.asset?.url) return image.asset.url;
  return urlFor(image).width(w).url();
};

/** 외부 링크(네이버 원문)가 있으면 외부로, 없으면 웹 아티클로 이동 */
export function ArticleLink({
  article,
  className,
  children,
}: {
  article: Article;
  className?: string;
  children: ReactNode;
}) {
  return article.externalUrl ? (
    <a href={article.externalUrl} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={`/article/${article.slug.current}`} className={className}>
      {children}
    </Link>
  );
}
