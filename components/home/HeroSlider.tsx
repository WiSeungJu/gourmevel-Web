"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Article, ArticleLink, imageUrl } from "@/components/article/shared";
import { EASE, pad2 } from "@/components/ui/editorial";

const INTERVAL = 7000;

export interface Slide {
  key: string;
  kicker: string;
  title: string;
  src: string;
  article?: Article;
}

export function toSlides(articles: Article[]): Slide[] {
  return articles
    .map((a, i) => ({
      key: a._id,
      kicker: i === 0 ? "The Issue" : a.categories?.[0] || "Story",
      title: a.title,
      src: imageUrl(a.mainImage, 2400) || "",
      article: a,
    }))
    .filter((s) => s.src);
}

/**
 * Contained cover slider: slow crossfade, a barely-there zoom,
 * centered caption. Pauses while hovered.
 */
export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = useCallback((d: number) => setIdx((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [idx, paused, count, go]);

  if (count === 0) return null;
  const s = slides[idx];

  const caption = (
    <div className="absolute inset-x-0 bottom-0 pb-12 md:pb-16 px-6 text-center text-paper">
      <AnimatePresence mode="wait">
        <motion.div
          key={s.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1, delay: 0.3, ease: EASE }}
        >
          <p className="kicker text-paper/80 mb-4">{s.kicker}</p>
          <h2 className="font-display text-2xl md:text-[40px] leading-snug max-w-3xl mx-auto text-balance break-keep">
            {s.title}
          </h2>
        </motion.div>
      </AnimatePresence>
    </div>
  );

  const frame = (
    <div className="relative aspect-[4/5] md:aspect-[16/8] overflow-hidden bg-ink">
      <AnimatePresence initial={false}>
        <motion.div
          key={s.key}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.6, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 8, ease: "linear" }}
          >
            <Image src={s.src} alt={s.title} fill priority={idx === 0} sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" />
          </motion.div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/10 to-transparent" />
      {caption}
    </div>
  );

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {s.article ? (
        <ArticleLink article={s.article} className="block">
          {frame}
        </ArticleLink>
      ) : (
        frame
      )}

      {count > 1 && (
        <div className="flex items-center justify-between gap-6 mt-5">
          <button onClick={() => go(-1)} className="nav-serif !text-[12px] text-ink/60 hover:text-ink transition-colors duration-500" aria-label="이전">
            Prev
          </button>

          <div className="flex-1 flex items-center gap-2 max-w-xs">
            {slides.map((sl, i) => (
              <button
                key={sl.key}
                onClick={() => setIdx(i)}
                aria-label={`${i + 1}번째 슬라이드`}
                className="relative flex-1 h-px bg-ink/15 overflow-hidden py-2 bg-clip-content"
              >
                {i === idx &&
                  (paused ? (
                    <span className="absolute left-0 top-1/2 h-px w-full bg-ink" />
                  ) : (
                    <motion.span
                      key={sl.key}
                      className="absolute left-0 top-1/2 h-px bg-ink origin-left w-full"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: INTERVAL / 1000, ease: "linear" }}
                    />
                  ))}
                {i < idx && <span className="absolute left-0 top-1/2 h-px w-full bg-ink/40" />}
              </button>
            ))}
          </div>

          <span className="kicker text-ink/60 tabular-nums">
            {pad2(idx + 1)} / {pad2(count)}
          </span>

          <button onClick={() => go(1)} className="nav-serif !text-[12px] text-ink/60 hover:text-ink transition-colors duration-500" aria-label="다음">
            Next
          </button>
        </div>
      )}
    </div>
  );
}
