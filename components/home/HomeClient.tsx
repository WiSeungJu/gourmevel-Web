/* eslint-disable @next/next/no-img-element */
"use client";

import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { NaverPost } from "@/sanity/lib/naver";
import { Article, imageUrl } from "@/components/article/shared";
import NumberedStories from "@/components/article/NumberedStories";
import NaverCard from "@/components/reviews/NaverCard";
import { FadeIn, SectionTitle } from "@/components/ui/editorial";
import { GOURMET, subHref } from "@/lib/categories";

interface InstaPost {
  _id: string;
  caption?: string;
  permalink: string;
  image?: any;
  postedAt?: string;
}

interface Photo {
  _id: string;
  place?: string;
  image?: any;
}

interface HomeClientProps {
  recentArticle?: Article | null;
  topArticles?: Article[];
  allArticles?: Article[];
  instaPosts?: InstaPost[];
  monthly?: { label: string; year: string; posts: NaverPost[] } | null;
  covers?: Record<string, string | undefined>;
  photos?: Photo[];
}

const FULL_MONTH: Record<string, string> = {
  "Jan.": "January", "Feb.": "February", "Mar.": "March", "Apr.": "April", May: "May", "Jun.": "June",
  "Jul.": "July", "Aug.": "August", "Sep.": "September", "Oct.": "October", "Nov.": "November", "Dec.": "December",
};

export default function HomeClient({
  recentArticle = null,
  topArticles = [],
  allArticles = [],
  instaPosts = [],
  monthly = null,
  covers = {},
}: HomeClientProps) {
  // 커버 슬라이더가 빠졌으니 최신·추천 글도 목차에 함께 싣는다 (최신순, 최대 10개)
  const stories = [recentArticle, ...topArticles, ...allArticles]
    .filter((a, i, all): a is Article => !!a && all.findIndex((b) => b?._id === a._id) === i)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, 10);

  const categories = [
    ...GOURMET.subs.map((sub) => ({
      label: sub.label,
      href: subHref(GOURMET, sub),
      src: covers[sub.slug] || "/Dining.jpg",
    })),
    { label: "Wine", href: "/wine", src: covers.wine || "/place.jpg" },
  ];

  return (
    <div data-home className="bg-paper text-ink min-h-screen">
      <Header />

      <main className="pt-24 md:pt-28 pb-32 md:pb-40 [&>section:first-of-type]:pt-12 md:[&>section:first-of-type]:pt-16">
        {/* Latest stories — numbered contents */}
        {stories.length > 0 && (
          <section className="px-6 md:px-10 pt-20 md:pt-36">
            <div className="max-w-screen-xl mx-auto">
              <SectionTitle kicker="Contents" title="Latest Stories" href="/stories" hrefLabel="View all" />
              <NumberedStories articles={stories} />
            </div>
          </section>
        )}

        {/* Monthly new posts — e.g. "Nov. New Post" */}
        {monthly && monthly.posts.length > 0 && (
          <section className="px-6 md:px-10 pt-20 md:pt-36">
            <div className="max-w-screen-xl mx-auto">
              {/* 왼쪽: 달·제목 / 오른쪽: 전체 보기 */}
              <FadeIn className="mb-8 md:mb-12 flex items-end justify-between gap-4">
                <div>
                  <p className="kicker text-green">
                    {FULL_MONTH[monthly.label] ?? monthly.label} {monthly.year}
                  </p>
                  <h2 className="font-display text-[28px] md:text-[40px] leading-tight mt-2 md:mt-3">New Post</h2>
                </div>
                <Link href="/reviews" className="kicker text-ink/60 hover:text-green transition-colors duration-500 u-line whitespace-nowrap mb-1.5 md:mb-2.5">
                  All posts →
                </Link>
              </FadeIn>
              {/* 폰: 옆으로 넘겨 보는 한 줄 / 데스크톱: 3열 */}
              <div className="-mx-6 px-6 flex gap-4 overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory scroll-px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-14 md:overflow-visible">
                {monthly.posts.slice(0, 6).map((post, i) => (
                  <div key={post.id} className="w-[76%] shrink-0 snap-start md:w-auto">
                    <NaverCard post={post} delay={(i % 3) * 0.1} />
                  </div>
                ))}
              </div>
              {/* About 배너와 구분하는 가는 선 */}
              <div className="mt-14 md:mt-20 border-t border-ink/15" />
            </div>
          </section>
        )}

        {/* About banner */}
        <section className="px-6 md:px-10 pt-20 md:pt-36">
          <FadeIn className="max-w-screen-xl mx-auto">
            <Link href="/about" className="group relative block aspect-[4/3] md:aspect-[16/5] overflow-hidden bg-ink">
              <Image src="/place.jpg" alt="About Gourmevel" fill sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover opacity-80 img-soft" />
              <div className="absolute inset-0 bg-ink/25 transition-colors duration-1000 group-hover:bg-ink/35" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-paper text-center px-6">
                <span className="font-display text-2xl md:text-[40px] tracking-[0.06em] uppercase">About Gourmevel</span>
                <span className="text-sm text-paper/75 mt-4 break-keep">미식과 여행의 경계에서, 맛에 담긴 이야기를 기록합니다</span>
              </div>
            </Link>
          </FadeIn>
        </section>

        {/* Category */}
        <section className="px-6 md:px-10 pt-20 md:pt-36">
          <div className="max-w-screen-xl mx-auto">
            <SectionTitle title="Magazine Category" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {categories.map((c, i) => (
                <FadeIn key={c.href} delay={i * 0.08}>
                  <Link href={c.href} className="group relative block aspect-[3/4] overflow-hidden bg-ink">
                    <img
                      src={c.src}
                      alt={c.label}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-85 img-soft"
                    />
                    <div className="absolute inset-0 bg-ink/20 transition-colors duration-1000 group-hover:bg-ink/35" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-paper">
                      <span className="font-display text-xl md:text-[28px] tracking-[0.08em] uppercase">{c.label}</span>
                    </div>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>

        {/* Instagram */}
        {instaPosts.length > 0 && (
          <section className="px-6 md:px-10 pt-20 md:pt-36">
            <div className="max-w-screen-xl mx-auto">
              <SectionTitle
                kicker="Daily Cuts"
                title="@gourmevel"
                href="https://www.instagram.com/gourmevel/"
                hrefLabel="Follow on Instagram"
                external
              />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
                {instaPosts.map((post, i) => {
                  const src = imageUrl(post.image, 800);
                  return (
                    <FadeIn key={post._id} delay={(i % 4) * 0.08}>
                      <a
                        href={post.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative block aspect-square overflow-hidden bg-ink/[0.05]"
                      >
                        {src && (
                          <Image
                            src={src}
                            alt={post.caption || "Gourmevel Instagram"}
                            fill
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover img-soft"
                          />
                        )}
                        {post.caption && (
                          <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/40 transition-colors duration-700 flex items-end p-4">
                            <p className="text-[13px] text-paper leading-relaxed line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
                              {post.caption}
                            </p>
                          </div>
                        )}
                      </a>
                    </FadeIn>
                  );
                })}
              </div>
            </div>
          </section>
        )}

      </main>

      <Footer />
    </div>
  );
}
