"use client";

import Image from "next/image";
import { Article, ArticleLink, imageUrl } from "@/components/article/shared";
import { FadeIn, ImagePlaceholder, pad2 } from "@/components/ui/editorial";

/**
 * Magazine contents layout:
 * three numbered features on top, then a two-column hairline list with thumbnails.
 */
export default function NumberedStories({ articles, start = 1 }: { articles: Article[]; start?: number }) {
  const top = articles.slice(0, 3);
  const rest = articles.slice(3);

  return (
    <div>
      {top.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-16">
          {top.map((a, i) => {
            const src = imageUrl(a.mainImage, 900);
            return (
              <FadeIn key={a._id} delay={i * 0.12}>
                <ArticleLink article={a} className="group block text-center">
                  <span className="font-display text-[32px] text-ink/80 tabular-nums">{pad2(start + i)}</span>
                  <h3 className="font-serif font-medium text-[18px] text-ink mt-2 mb-6 line-clamp-1 break-keep transition-colors duration-500 group-hover:text-green">
                    {a.title}
                  </h3>
                  <div className="relative aspect-[4/3] overflow-hidden bg-ink/[0.05]">
                    {src ? (
                      <Image src={src} alt={a.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover img-soft" />
                    ) : (
                      <ImagePlaceholder />
                    )}
                  </div>
                  {a.subtitle && (
                    <p className="text-[15px] text-ink/60 leading-[1.8] mt-4 line-clamp-2 break-keep">{a.subtitle}</p>
                  )}
                </ArticleLink>
              </FadeIn>
            );
          })}
        </div>
      )}

      {rest.length > 0 && (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-10 mt-16 md:mt-20 border-b border-ink/10">
          {rest.map((a, i) => {
            const src = imageUrl(a.mainImage, 300);
            return (
              <li key={a._id} className="border-t border-ink/10">
                <FadeIn delay={(i % 2) * 0.08} y={6}>
                  <ArticleLink article={a} className="group flex items-center gap-5 py-4">
                    <span className="font-display text-xl text-ink/70 w-8 shrink-0 tabular-nums">{pad2(start + 3 + i)}</span>
                    <div className="relative w-20 md:w-24 aspect-[3/2] shrink-0 overflow-hidden bg-ink/[0.05]">
                      {src && <Image src={src} alt="" fill sizes="96px" className="object-cover img-soft" />}
                    </div>
                    <span className="font-serif font-medium text-[17px] text-ink/85 leading-[1.55] line-clamp-2 break-keep transition-colors duration-500 group-hover:text-green">
                      {a.title}
                    </span>
                  </ArticleLink>
                </FadeIn>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
