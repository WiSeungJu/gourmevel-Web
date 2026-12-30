"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import NaverCard from "@/components/reviews/NaverCard";
import { NaverPost, NAVER_BLOG_URL } from "@/sanity/lib/naver";
import { restoredView, saveView } from "@/lib/backNav";
import { FadeIn, PageHeader, pad2 } from "@/components/ui/editorial";

const PAGE = 12;

export interface CategoryTab {
  label: string;
  href: string;
  count: number;
  active: boolean;
}

export default function CategoryClient({
  kicker,
  title,
  tabs = [],
  posts,
}: {
  kicker: string;
  title: string;
  tabs?: CategoryTab[];
  posts: NaverPost[];
}) {
  const pathname = usePathname();
  // 글에서 뒤로 오면 펼쳐 둔 만큼 그대로
  const [shown, setShown] = useState(() => restoredView(pathname, PAGE));
  useEffect(() => saveView(pathname, shown), [pathname, shown]);
  const visible = posts.slice(0, shown);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />

      <main className="pb-32 md:pb-40">
        <PageHeader kicker={kicker} title={title} />

        <section className="px-6 md:px-10">
          <div className="max-w-[1200px] mx-auto">
            {tabs.length > 0 && (
              <FadeIn>
                <nav
                  aria-label={`${title} 하위 카테고리`}
                  className="flex flex-wrap justify-center gap-x-9 gap-y-3 pb-6 border-b border-ink/10"
                >
                  {tabs.map((t) => (
                    <Link
                      key={t.href}
                      href={t.href}
                      scroll={false}
                      aria-current={t.active ? "page" : undefined}
                      className={`nav-label !text-[13px] u-line transition-colors duration-500 ${
                        t.active ? "text-green" : "text-ink/60 hover:text-ink"
                      }`}
                    >
                      {t.label}
                      <span className="ml-2 font-sans text-[11px] tabular-nums opacity-60">{pad2(t.count)}</span>
                    </Link>
                  ))}
                </nav>
              </FadeIn>
            )}

            <p className="kicker text-ink/50 text-center mt-8 mb-14 md:mb-16 tabular-nums">
              {pad2(posts.length)} Posts
            </p>

            {visible.length > 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-10 md:gap-x-8 md:gap-y-14">
                {visible.map((post, i) => (
                  <NaverCard key={post.id} post={post} delay={(i % 3) * 0.08} />
                ))}
              </div>
            ) : (
              <p className="py-20 text-center text-[16px] text-ink/60">아직 등록된 글이 없습니다.</p>
            )}

            <div className="mt-20 text-center">
              {shown < posts.length ? (
                <button
                  onClick={() => setShown((n) => n + PAGE)}
                  className="nav-label !text-[12px] border border-ink/25 px-10 py-4 hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-700 ease-calm"
                >
                  Load More
                </button>
              ) : (
                <a
                  href={NAVER_BLOG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kicker text-ink/60 hover:text-green transition-colors duration-500 u-line"
                >
                  Naver Blog
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
