"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { NaverPost, NaverCategory, NAVER_BLOG_URL } from "@/sanity/lib/naver";
import { Article, ArticleLink, imageUrl } from "@/components/article/shared";
import NaverCard from "@/components/reviews/NaverCard";
import { restoredView, saveView } from "@/lib/backNav";
import { EASE, FadeIn, ImagePlaceholder, PageHeader, SectionTitle, fmtDate } from "@/components/ui/editorial";

interface ReviewsClientProps {
  featured?: Article[];
  naverPosts?: NaverPost[];
  naverCategories?: NaverCategory[];
}

export default function ReviewsClient({
  featured = [],
  naverPosts = [],
  naverCategories = [],
}: ReviewsClientProps) {
  const pathname = usePathname();
  // 선택된 카테고리(null = 전체). 실제 글이 존재하는 카테고리만 필터로 노출.
  const [activeCategory, setActiveCategory] = useState<number | null>(() => restoredView(pathname, null));
  useEffect(() => saveView(pathname, activeCategory), [pathname, activeCategory]);
  const usedCategoryNos = new Set(
    naverPosts.map((p) => p.categoryNo).filter((n): n is number => typeof n === "number")
  );
  const categories = naverCategories.filter((c) => usedCategoryNos.has(c.categoryNo));

  // 대표글에 이미 외부링크로 건 네이버 글은 자동 목록에서 제외 (중복 방지)
  const featuredLinks = new Set(featured.map((a) => a.externalUrl).filter(Boolean));
  const posts = naverPosts
    .filter((p) => !featuredLinks.has(p.link))
    .filter((p) => activeCategory === null || p.categoryNo === activeCategory);

  const filters: { no: number | null; name: string }[] = [
    { no: null, name: "All" },
    ...categories.map((c) => ({ no: c.categoryNo, name: c.name })),
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />

      <main className="pb-32 md:pb-40">
        <PageHeader title="Reviews" />

        {/* Featured */}
        {featured.length > 0 && (
          <section className="px-6 md:px-10 pb-14 md:pb-20">
            <div className="max-w-[1200px] mx-auto">
              <SectionTitle kicker="Featured" title="Signature Tables" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-16">
                {featured.map((a, i) => {
                  const src = imageUrl(a.mainImage, 1200);
                  return (
                    <FadeIn key={a._id} delay={(i % 2) * 0.12}>
                      <ArticleLink article={a} className="group block">
                        <div className="relative aspect-[4/5] overflow-hidden bg-ink/[0.05]">
                          {src ? (
                            <Image src={src} alt={a.title} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover img-soft" />
                          ) : (
                            <ImagePlaceholder />
                          )}
                        </div>
                        <div className="pt-6 text-center">
                          <p className="kicker text-ink/60 tabular-nums">{fmtDate(a.publishedAt)}</p>
                          <h3 className="font-display text-xl md:text-2xl leading-snug mt-3 break-keep transition-colors duration-500 group-hover:text-green">
                            {a.title}
                          </h3>
                          {a.subtitle && (
                            <p className="text-[16px] text-ink/65 leading-[1.9] mt-3 line-clamp-2 break-keep">{a.subtitle}</p>
                          )}
                        </div>
                      </ArticleLink>
                    </FadeIn>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Naver archive */}
        <section className="px-6 md:px-10">
          <div className="max-w-[1200px] mx-auto">
            {categories.length > 0 && (
              <FadeIn className="flex flex-wrap justify-center gap-x-8 gap-y-3 mb-6 md:mb-8 pb-4 border-b border-ink/10">
                {filters.map((f) => {
                  const active = activeCategory === f.no;
                  return (
                    <button
                      key={f.no ?? "all"}
                      onClick={() => setActiveCategory(f.no)}
                      aria-pressed={active}
                      className={`nav-label !text-[13px] u-line transition-colors duration-500 ${
                        active ? "text-green !bg-[length:100%_1px]" : "text-ink/60 hover:text-ink"
                      }`}
                    >
                      {f.name}
                    </button>
                  );
                })}
              </FadeIn>
            )}

            {posts.length > 0 ? (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeCategory ?? "all"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-10 md:gap-x-8 md:gap-y-14"
                >
                  {posts.map((post, i) => (
                    <NaverCard key={post.id} post={post} delay={(i % 3) * 0.08} />
                  ))}
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="py-20 text-center">
                <p className="text-[16px] text-ink/60 mb-8">네이버 블로그에서 최신 다이닝 리뷰를 확인해보세요.</p>
                <a
                  href={NAVER_BLOG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block nav-label !text-[12px] border border-ink/25 px-9 py-4 hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-700 ease-calm"
                >
                  Visit Naver Blog
                </a>
              </div>
            )}

            {posts.length > 0 && (
              <div className="mt-14 md:mt-20 text-center">
                <a
                  href={NAVER_BLOG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kicker text-ink/60 hover:text-green transition-colors duration-500 u-line"
                >
                  Naver Blog
                </a>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
