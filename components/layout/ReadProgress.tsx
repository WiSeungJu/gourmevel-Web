"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * 글을 얼마나 읽었는지 헤더 아래 선에 채워 보여준다.
 * 본문 기준이라 첫 화면 사진에서는 비어 있고, 본문이 끝나면(푸터 전) 가득 찬다.
 */
export default function ReadProgress({ afterHero }: { afterHero: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const article = document.querySelector("main article");
      if (!article || !ref.current) return;
      const y = window.scrollY;
      const box = article.getBoundingClientRect();
      const tail = article.querySelector("[data-review-end]");
      const start = afterHero ? box.top + y : 0;
      const end = (tail ? tail.getBoundingClientRect().top : box.bottom) + y - window.innerHeight;
      const p = end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : y >= start ? 1 : 0;
      ref.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    // 사진이 뜨면서 글 길이가 바뀌면 다시 잰다
    const ro = new ResizeObserver(queue);
    ro.observe(document.body);
    return () => {
      window.removeEventListener("scroll", queue);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [afterHero, pathname]);

  return <span ref={ref} aria-hidden className="absolute inset-x-0 -bottom-px h-[2px] bg-green origin-left" style={{ transform: "scaleX(0)" }} />;
}
