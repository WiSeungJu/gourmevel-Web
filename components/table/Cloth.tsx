"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { drawLinen, runFolds } from "@/components/about/linen";
import "@/components/about/linen-intro.css";

/** About 첫 화면과 같은 흰 린넨을 식탁보로 깐 구간 */
export default function Cloth({ children, className = "" }: { children: ReactNode; className?: string }) {
  const cloth = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = cloth.current;
    if (!cv) return;
    drawLinen(cv);
    const stop = runFolds(cv, !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let w = cv.clientWidth;
    let h = cv.clientHeight;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        // 휴대폰 주소창이 접히는 정도의 변화에는 다시 짜지 않는다
        if (cv.clientWidth === w && Math.abs(cv.clientHeight - h) < 100) return;
        w = cv.clientWidth;
        h = cv.clientHeight;
        drawLinen(cv);
      }, 150);
    });
    ro.observe(cv);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
      stop();
    };
  }, []);
  return (
    <section className={`linen ${className}`}>
      <canvas ref={cloth} className="linen-cloth" aria-hidden />
      {children}
    </section>
  );
}
