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
import HeroSlider, { Slide, toSlides } from "@/components/home/HeroSlider";
import { FadeIn, SectionTitle, pad2 } from "@/components/ui/editorial";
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

// Sanity 데이터가 없을 때 보여줄 커버 (보유 이미지)
const FALLBACK_SLIDES: Slide[] = [
  { key: "fb1", kicker: "Gourmevel", title: "Journey of Taste", src: "/Dining.jpg" },
  { key: "fb2", kicker: "The Atmosphere", title: "공간이 건네는 위로", src: "/place.jpg" },
];

export default function HomeClient({
  recentArticle = null,
  topArticles = [],
  allArticles = [],
  instaPosts = [],
  monthly = null,
  covers = {},
}: HomeClientProps) {
  const featured = [recentArticle, ...topArticles].filter(Boolean) as Article[];
  const slides = toSlides(featured);

  const categories = [
    ...GOURMET.subs.map((sub) => ({
      label: sub.label,
      href: subHref(GOURMET, sub),
      src: covers[sub.slug] || "/Dining.jpg",
    })),
    { label: "Wine", href: "/wine", src: covers.wine || "/place.jpg" },
  ];

  return (
    <div className="bg-paper text-ink min-h-screen">
      <Header />

      <main className="pt-24 md:pt-28 pb-32 md:pb-40">
        {/* Cover slider */}
        <section className="px-6 md:px-10">
          <FadeIn immediate className="max-w-screen-xl mx-auto" y={0}>
            <HeroSlider slides={slides.length > 0 ? slides : FALLBACK_SLIDES} />
          </FadeIn>
        </section>

        {/* Latest stories — numbered contents */}
        {allArticles.length > 0 && (
          <section className="px-6 md:px-10 pt-28 md:pt-36">
            <div className="max-w-[1200px] mx-auto">
              <SectionTitle kicker="Contents" title="Latest Stories" href="/stories" hrefLabel="View all" />
              <NumberedStories articles={allArticles} />
            </div>
          </section>
        )}

        {/* Monthly new posts — e.g. "Nov. New Post" */}
        {monthly && monthly.posts.length > 0 && (
          <section className="px-6 md:px-10 pt-28 md:pt-36">
            <div className="max-w-[1200px] mx-auto">
              <SectionTitle
                kicker={`${monthly.year} · ${pad2(monthly.posts.length)} Posts`}
                title={`${monthly.label} New Post`}
                href="/reviews"
                hrefLabel="All posts"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-14">
                {monthly.posts.slice(0, 6).map((post, i) => (
                  <NaverCard key={post.id} post={post} delay={(i % 3) * 0.1} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* About banner */}
        <section className="px-6 md:px-10 pt-28 md:pt-36">
          <FadeIn className="max-w-screen-xl mx-auto">
            <Link href="/about" className="group relative block aspect-[4/3] md:aspect-[16/5] overflow-hidden bg-ink">
              <Image src="/place.jpg" alt="About Gourmevel" fill sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover opacity-80 img-soft" />
              <div className="absolute inset-0 bg-ink/25 transition-colors duration-1000 group-hover:bg-ink/35" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-paper text-center px-6">
                <span className="font-display text-2xl md:text-[40px] tracking-[0.06em] uppercase">About Gourmevel</span>
                <span className="text-sm text-paper/75 mt-4">미식과 여행의 경계에서, 맛에 담긴 이야기를 기록합니다</span>
              </div>
            </Link>
          </FadeIn>
        </section>

        {/* Category */}
        <section className="px-6 md:px-10 pt-28 md:pt-36">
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
          <section className="px-6 md:px-10 pt-28 md:pt-36">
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
