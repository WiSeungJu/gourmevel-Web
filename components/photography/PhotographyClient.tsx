"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { urlFor } from "@/sanity/lib/image";
import { EASE, FadeIn, PageHeader, pad2 } from "@/components/ui/editorial";

interface Photo {
  _id: string;
  place?: string;
  caption?: string;
  category?: string;
  orientation?: "portrait" | "landscape" | "square";
  isFeatured?: boolean;
  image?: any;
  // 로컬 폴백용
  src?: string;
}

interface PhotographyClientProps {
  photos?: Photo[];
}

// Sanity 데이터가 아직 없을 때 보여줄 폴백 (보유 이미지)
const FALLBACK: Photo[] = [
  { _id: "f1", place: "The Taste", caption: "접시 위의 철학", category: "food", orientation: "portrait", src: "/Dining.jpg" },
  { _id: "f2", place: "The Atmosphere", caption: "공간이 건네는 위로", category: "space", orientation: "portrait", src: "/place.jpg" },
  { _id: "f3", place: "Mood of the Moment", caption: "현장에서만 느낄 수 있는 공기", category: "mood", orientation: "portrait", src: "/Photograpy.jpg" },
  { _id: "f4", place: "Content", caption: "브랜드의 본질을 시각화", category: "food", orientation: "landscape", src: "/Content.JPG" },
];

export default function PhotographyClient({ photos = [] }: PhotographyClientProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const items = photos.length > 0 ? photos : FALLBACK;

  const getImageUrl = (p: Photo, width = 1400) => {
    if (p.src) return p.src;
    if (!p.image) return undefined;
    if (p.image.asset?.url) return p.image.asset.url;
    return urlFor(p.image).width(width).url();
  };

  const aspectFor = (o?: string) =>
    o === "landscape" ? "aspect-[3/2]" : o === "square" ? "aspect-square" : "aspect-[4/5]";

  const close = useCallback(() => setActiveIdx(null), []);
  const step = useCallback(
    (d: number) => setActiveIdx((i) => (i === null ? i : (i + d + items.length) % items.length)),
    [items.length]
  );

  useEffect(() => {
    if (activeIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIdx, close, step]);

  const active = activeIdx !== null ? items[activeIdx] : null;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />

      <main>
        <PageHeader
          kicker="Visual Directing"
          title="The Mood of the Moment"
          description="과한 연출 대신, 현장에서만 느낄 수 있는 고유의 아름다움과 공기를 있는 그대로. 매장과 메뉴가 가진 숨겨진 매력을 시각으로 옮깁니다."
        />

        {/* Gallery */}
        <section className="px-6 md:px-10 pb-32 md:pb-40">
          <div className="max-w-screen-xl mx-auto columns-1 sm:columns-2 lg:columns-3 gap-6 md:gap-8">
            {items.map((p, idx) => {
              const url = getImageUrl(p);
              if (!url) return null;
              return (
                <FadeIn key={p._id} delay={(idx % 3) * 0.1} className="break-inside-avoid mb-12 md:mb-16">
                  <button
                    onClick={() => setActiveIdx(idx)}
                    className="group block w-full cursor-zoom-in"
                    aria-label={`${p.place ?? "사진"} 크게 보기`}
                  >
                    <div className={`relative ${aspectFor(p.orientation)} overflow-hidden bg-ink/[0.05]`}>
                      <Image
                        src={url}
                        alt={p.place || "Gourmevel photography"}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover img-soft"
                      />
                    </div>
                    {(p.place || p.caption) && (
                      <div className="pt-5 text-center">
                        <p className="kicker text-ink/55 tabular-nums">
                          {pad2(idx + 1)}
                          {p.category && <span className="text-green ml-3">{p.category}</span>}
                        </p>
                        {p.place && (
                          <p className="font-display text-lg mt-3 transition-colors duration-500 group-hover:text-green">{p.place}</p>
                        )}
                        {p.caption && <p className="text-[15px] text-ink/60 mt-1">{p.caption}</p>}
                      </div>
                    )}
                  </button>
                </FadeIn>
              );
            })}
          </div>
        </section>

        {/* Inquiry */}
        <section className="px-6 md:px-10 pb-32 md:pb-40">
          <FadeIn className="max-w-screen-xl mx-auto border-t border-ink/10 pt-24 md:pt-32 text-center">
            <p className="kicker text-green mb-6">Photography Service</p>
            <h2 className="font-display text-[30px] md:text-[40px] leading-snug break-keep">브랜드의 무드를 담아드립니다</h2>
            <p className="text-[16px] text-ink/65 leading-[1.9] max-w-xl mx-auto mt-6 break-keep">
              단순 촬영이 아닌 비주얼 디렉팅. 매장·메뉴 촬영부터 시그니처 그레이딩까지, 고메블의 시선으로 작업합니다.
            </p>
            <Link
              href="/contact"
              className="inline-block mt-10 nav-serif !text-[12px] border border-ink/25 px-9 py-4 hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-700 ease-calm"
            >
              촬영 문의하기
            </Link>
          </FadeIn>
        </section>
      </main>

      <Footer />

      {/* Lightbox */}
      <AnimatePresence>
        {active && activeIdx !== null && (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="fixed inset-0 z-[60] bg-paper flex flex-col"
          >
            <div className="flex items-center justify-between px-6 md:px-10 h-16 md:h-20 border-b border-ink/10">
              <span className="kicker text-ink/60 tabular-nums">
                {pad2(activeIdx + 1)} / {pad2(items.length)}
              </span>
              <button onClick={close} className="nav-serif !text-[13px] text-ink/70 hover:text-ink u-line">
                Close
              </button>
            </div>

            <div className="relative flex-1 m-6 md:m-12" onClick={close}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={active._id}
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <Image
                    src={getImageUrl(active, 2400)!}
                    alt={active.place || "Gourmevel photography"}
                    fill
                    sizes="100vw"
                    className="object-contain"
                    priority
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="px-6 md:px-10 pb-8 grid grid-cols-3 items-center">
              <button onClick={() => step(-1)} className="justify-self-start nav-serif !text-[13px] text-ink/70 hover:text-ink u-line">
                Prev
              </button>
              <div className="text-center">
                {active.place && <p className="font-display text-lg">{active.place}</p>}
                {active.caption && <p className="text-[13px] text-ink/60 mt-1">{active.caption}</p>}
              </div>
              <button onClick={() => step(1)} className="justify-self-end nav-serif !text-[13px] text-ink/70 hover:text-ink u-line">
                Next
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
