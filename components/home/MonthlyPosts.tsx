"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NaverPost } from "@/sanity/lib/naver";
import NaverCard from "@/components/reviews/NaverCard";
import { restoredView, saveView } from "@/lib/backNav";
import { FadeIn } from "@/components/ui/editorial";

/** 데스크톱에서 한 화면에 보이는 카드 수 */
const PER_VIEW = 3;

/** 이달의 새 글: 한 줄로 놓고 옆으로 넘겨 본다 */
export default function MonthlyPosts({ kicker, posts }: { kicker: string; posts: NaverPost[] }) {
  const pathname = usePathname();
  const rowRef = useRef<HTMLDivElement>(null);
  // 글에서 뒤로 오면 넘겨 둔 자리 그대로
  const [startLeft] = useState(() => restoredView(pathname, 0));
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const start = row.scrollLeft <= 2;
    const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 2;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
    saveView(pathname, row.scrollLeft);
  }, [pathname]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    if (startLeft) row.scrollLeft = startLeft;
    const ro = new ResizeObserver(update);
    ro.observe(row);
    return () => ro.disconnect();
  }, [startLeft, update]);

  const move = (dir: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: dir * (row.clientWidth + gap), behavior: reduced ? "auto" : "smooth" });
  };

  const arrow = (dir: 1 | -1, label: string, off: boolean) => (
    <button
      type="button"
      onClick={() => move(dir)}
      aria-label={label}
      aria-disabled={off}
      className={`p-2 transition-colors duration-500 ${off ? "text-ink/20 cursor-default" : "text-ink/70 hover:text-green"}`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className={`w-[22px] h-[22px] ${dir === 1 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M21 12H3.5M10 5.5 3.5 12l6.5 6.5" />
      </svg>
    </button>
  );

  return (
    <>
      {/* 왼쪽: 달·제목 / 오른쪽: 넘기기 */}
      <FadeIn className="mb-6 md:mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="kicker text-green">{kicker}</p>
          <h2 className="font-display text-[24px] md:text-[32px] leading-tight mt-1.5 md:mt-2">New Post</h2>
        </div>
        {posts.length > PER_VIEW && (
          <div className="hidden md:flex items-center gap-1 -mr-2 mb-1">
            {arrow(-1, "이전 글", edge.start)}
            {arrow(1, "다음 글", edge.end)}
          </div>
        )}
      </FadeIn>
      <div
        ref={rowRef}
        onScroll={update}
        // 옆으로 미는 휠은 Lenis가 막지 않게 한다 (세로 휠은 그대로 페이지 스크롤)
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
        }}
        className="relative -mx-6 px-6 flex gap-4 overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory scroll-px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:scroll-px-0 md:gap-8"
      >
        {posts.map((post, i) => (
          <div key={post.id} className="w-[76%] shrink-0 snap-start md:w-[calc((100%-4rem)/3)]">
            <NaverCard post={post} delay={(i % PER_VIEW) * 0.1} />
          </div>
        ))}
      </div>
      <div className="mt-7 md:mt-10 text-center">
        <Link href="/reviews" className="kicker text-ink/60 hover:text-green transition-colors duration-500 u-line">
          All posts
        </Link>
      </div>
    </>
  );
}
