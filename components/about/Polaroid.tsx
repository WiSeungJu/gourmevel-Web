"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { drawStitch } from "@/components/about/stitch";

const WAIT = 450; // 화면이 멈춘 뒤 첫 땀까지(ms)
const PULL = 240; // 실 한 땀이 당겨지는 시간
const BEAT = 430; // 땀과 땀 사이
const SLACK = 0.45; // 땀 하나가 잡아 주는 기울기(도)

/** 종이에 초록 실 세 땀으로 꿰매 붙인 폴라로이드. 처음 보일 때 한 땀씩 박힌다 */
export default function Polaroid({ src, alt }: { src: string; alt: string }) {
  const card = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = card.current;
    const cv = thread.current;
    if (!el || !cv) return;
    const k = Math.max(2, window.devicePixelRatio || 1);
    cv.width = 48 * k;
    cv.height = 32 * k;
    const ctx = cv.getContext("2d")!;
    const xs = [11, 24, 37];

    /** t: 땀마다 얼마나 당겨졌는지(0~1). 덜 박힌 만큼 사진이 더 기울어 있다 */
    const draw = (t: number[]) => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      xs.forEach((x, i) => {
        if (t[i] > 0)
          drawStitch(ctx, { x: x * k, y: (16 + (i % 2) * 0.8) * k, ux: 0.1 - i * 0.07, uy: 1, a: 9 * k, b: (18 * t[i] - 9) * k }, i, 2.3 * k);
      });
      el.style.setProperty("--slack", `${-SLACK * t.reduce((n, v) => n - v, xs.length)}deg`);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw([1, 1, 1]);
      return;
    }
    draw([0, 0, 0]);

    let frame = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now() + WAIT;
        const loop = (now: number) => {
          const t = xs.map((_, i) => 1 - Math.pow(1 - Math.min(1, Math.max(0, (now - t0 - i * BEAT) / PULL)), 3));
          draw(t);
          if (t[xs.length - 1] < 1) frame = requestAnimationFrame(loop);
        };
        frame = requestAnimationFrame(loop);
      },
      { threshold: 0.9 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={card} className="polaroid">
      <div className="polaroid-photo">
        <Image src={src} alt={alt} fill loading="eager" sizes="(max-width: 899px) 230px, 360px" />
      </div>
      <canvas ref={thread} className="polaroid-thread" aria-hidden />
    </div>
  );
}
