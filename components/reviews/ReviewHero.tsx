"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";

type Props = { cover: string; coverLarge?: string; title: string; category?: string; date?: string; place?: string };

/**
 * 글 첫 화면: 표지 사진을 화면 가득 깔고 제목을 얹는다.
 * 스크롤하면 사진은 천천히 밀려나며 어두워지고, 본문이 그 위로 덮으며 올라온다.
 */
export default function ReviewHero({ cover, coverLarge, title, category, date, place }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight || 1)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // 첫 화면 ↔ 본문은 한 번의 스크롤로 넘어가고 멈춘다 (중간에 걸쳐 있지 않게)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    type L = {
      scrollTo: (y: number, o?: { duration?: number; easing?: (t: number) => number; lock?: boolean; force?: boolean; onComplete?: () => void }) => void;
    };
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const DURATION = 1.1;
    let busyUntil = 0;

    const snap = (to: number) => {
      busyUntil = performance.now() + DURATION * 1000 + 250;
      const lenis = (window as unknown as { __lenis?: L }).__lenis;
      if (lenis) lenis.scrollTo(to, { duration: DURATION, easing: ease, lock: true, force: true });
      else window.scrollTo({ top: to, behavior: "smooth" });
    };
    // 방향에 따라 넘어갈 곳. 해당 없으면 null (본문 안에서는 평소처럼 스크롤)
    const targetFor = (down: boolean) => {
      const y = window.scrollY;
      const end = el.offsetHeight;
      if (down && y < end - 2) return end;
      if (!down && y > 0 && y <= end + 2) return 0;
      return null;
    };
    const take = (e: Event, down: boolean) => {
      const now = performance.now();
      if (now < busyUntil) {
        // 관성 스크롤이 이어지는 동안은 계속 흘려보낸다 (멈춘 뒤 200ms까지)
        busyUntil = Math.max(busyUntil, now + 200);
        if (window.scrollY <= el.offsetHeight + 2) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      const to = targetFor(down);
      if (to === null) return;
      e.preventDefault();
      e.stopPropagation();
      snap(to);
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 2 || e.ctrlKey) return;
      take(e, e.deltaY > 0);
    };
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const dy = startY - e.touches[0].clientY;
      if (Math.abs(dy) < 6) return;
      take(e, dy > 0);
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (["ArrowDown", "PageDown", " "].includes(e.key) && !e.shiftKey) take(e, true);
      else if (["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey)) take(e, false);
    };

    // capture 단계에서 받아 Lenis보다 먼저 처리
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove, { capture: true });
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <section ref={ref} className="review-hero" aria-label={title}>
      <div className="review-hero-media">
        <img
          src={cover}
          srcSet={coverLarge ? `${cover} 966w, ${coverLarge} 2000w` : undefined}
          sizes="(orientation: portrait) 150vh, 100vw"
          alt=""
          referrerPolicy="no-referrer"
          fetchPriority="high"
          className="review-hero-img"
        />
      </div>
      <div className="review-hero-shade" aria-hidden />
      <div className="review-hero-text">
        <p className="kicker review-hero-in tabular-nums" style={{ animationDelay: ".5s" }}>
          {category && <span className="mr-3">{category}</span>}
          <span className="opacity-70">{date}</span>
        </p>
        <h1
          className="review-hero-in font-display text-[34px] sm:text-[44px] md:text-[64px] leading-[1.18] mt-5 max-w-4xl text-balance break-keep"
          style={{ animationDelay: ".75s" }}
        >
          {title}
        </h1>
        {place && (
          <p className="review-hero-in text-[14px] md:text-[15px] mt-5 opacity-75 break-keep" style={{ animationDelay: "1s" }}>
            {place}
          </p>
        )}
      </div>
      <span className="review-hero-cue kicker" aria-hidden>
        Scroll
      </span>
    </section>
  );
}
