"use client";

import Image from "next/image";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Article, ArticleLink, imageUrl } from "@/components/article/shared";
import NumberedStories from "@/components/article/NumberedStories";
import { FadeIn, ImagePlaceholder, PageHeader, fmtDate } from "@/components/ui/editorial";

interface ArticleListProps {
  title: string;
  description: string;
  articles: Article[];
  kicker?: string;
}

export default function ArticleList({ title, description, articles, kicker = "Essay · Interview · Magazine" }: ArticleListProps) {
  const [lead, ...rest] = articles;
  const leadSrc = lead ? imageUrl(lead.mainImage, 2000) : undefined;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />

      <main className="pb-32 md:pb-40">
        <PageHeader kicker={kicker} title={title} description={description} />

        {lead ? (
          <>
            {/* Lead story */}
            <section className="px-6 md:px-10">
              <FadeIn className="max-w-screen-xl mx-auto">
                <ArticleLink article={lead} className="group block">
                  <div className="relative aspect-[4/5] md:aspect-[16/8] overflow-hidden bg-ink/[0.05]">
                    {leadSrc ? (
                      <Image src={leadSrc} alt={lead.title} fill priority sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover img-soft" />
                    ) : (
                      <ImagePlaceholder />
                    )}
                  </div>
                  <div className="text-center pt-8 max-w-2xl mx-auto">
                    <p className="kicker text-ink/60 tabular-nums">
                      <span className="text-green mr-3">{lead.externalUrl ? "Naver" : lead.categories?.[0] || "Story"}</span>
                      {fmtDate(lead.publishedAt)}
                    </p>
                    <h2 className="font-display text-2xl md:text-[36px] leading-snug mt-4 break-keep transition-colors duration-500 group-hover:text-green">
                      {lead.title}
                    </h2>
                    {lead.subtitle && (
                      <p className="text-[16px] text-ink/65 leading-[1.9] mt-4 break-keep">{lead.subtitle}</p>
                    )}
                  </div>
                </ArticleLink>
              </FadeIn>
            </section>

            {rest.length > 0 && (
              <section className="px-6 md:px-10 pt-24 md:pt-32">
                <div className="max-w-[1200px] mx-auto">
                  <NumberedStories articles={rest} start={2} />
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="px-6 text-center">
            <p className="text-[16px] text-ink/55">아직 등록된 글이 없습니다.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
