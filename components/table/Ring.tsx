"use client";

import { useEffect, useRef } from "react";
import { drawStitch, type Stitch } from "@/components/about/stitch";

/** 식탁보에 수놓은 자리. 찬 자리는 이어진 박음질, 빈자리는 성긴 시침, 고르면 그 위로 촘촘히 박힌다 */
export default function Ring({ kind }: { kind: "taken" | "free" | "mine" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const k = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    const size = cv.clientWidth * k;
    cv.width = cv.height = size;
    const ctx = cv.getContext("2d")!;
    const r = size / 2 - 7 * k;
    const half = (kind === "taken" ? 6 : 4) * k;
    const loose: Stitch[] = [];
    const n = Math.round((Math.PI * 2 * r) / (13 * k));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      loose.push({ x: size / 2 + Math.cos(a) * r, y: size / 2 + Math.sin(a) * r, ux: -Math.sin(a), uy: Math.cos(a), a: half, b: half });
    }
    loose.forEach((s, i) => drawStitch(ctx, s, i, 1.9 * k));
    if (kind !== "mine") return;
    const m = Math.round((Math.PI * 2 * r) / (1.7 * k));
    const put = (i: number) => {
      const a = (i / m) * Math.PI * 2 - Math.PI / 2;
      drawStitch(ctx, { x: size / 2 + Math.cos(a) * r, y: size / 2 + Math.sin(a) * r, ux: Math.cos(a + 0.35), uy: Math.sin(a + 0.35), a: 4 * k, b: 4 * k }, i, 1.9 * k);
    };
    let i = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      while (i < m) put(i++);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const to = Math.min(m, Math.ceil(((now - t0) / 1100) * m));
      while (i < to) put(i++);
      if (i < m) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [kind]);
  return <canvas ref={ref} className="seat-ring" aria-hidden />;
}
