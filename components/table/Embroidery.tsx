"use client";

import { useEffect, useRef } from "react";
import { script } from "@/components/about/script";
import { runSewing } from "@/components/about/sew";
import { drawStitch, stitchLine } from "@/components/about/stitch";
import { splitU } from "@/components/table/pen";

/**
 * 초록 실로 놓은 필기체. 크기는 글자 크기(font-size)를 따른다. 기본은 이미 놓여 있는 자수
 * sewYou: "You"로 끝나는 첫 화면 제목. About 첫 화면처럼 끝의 u 만 눈앞에서 박히고, 끝나면 아래 실(Thread afterTitle)이 이어진다
 */
export default function Embroidery({ text, narrow, sewYou = false, className = "" }: { text: string; narrow?: string[]; sewYou?: boolean; className?: string }) {
  const holder = useRef<HTMLSpanElement>(null);
  const narrowKey = narrow?.join("\n");

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const cloth = el.closest<HTMLElement>(".linen");
    let alive = true;
    let drawn = 0;
    let stop = () => {};
    const end = () => {
      if (!sewYou || !cloth) return;
      cloth.dataset.sewn = "";
      cloth.dispatchEvent(new Event("sewn"));
    };

    const draw = (animate: boolean) => {
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (!alive || size === drawn) return;
      drawn = size;
      stop();
      const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const thread = Math.max(1.1, size * 0.0185) * dpr;
      const font = `400 ${size * dpr}px ${script.style.fontFamily}`;
      const lines = narrowKey && window.innerWidth < 768 ? narrowKey.split("\n") : [text];
      el.replaceChildren(
        ...lines.map((line, row) => {
          const r = stitchLine(line, font, size * dpr, thread * 0.82, 0, sewYou);
          const c = document.createElement("canvas");
          c.width = r.width;
          c.height = r.height;
          c.style.width = `${r.width / dpr}px`;
          const ctx = c.getContext("2d")!;
          const put = (i: number) => drawStitch(ctx, r.stitches[i], i, thread);
          if (sewYou && row === lines.length - 1) {
            const from = r.starts[r.starts.length - 1];
            const probe = document.createElement("canvas").getContext("2d")!;
            probe.font = font;
            const x0 = Math.ceil(size * dpr * 0.5) + probe.measureText(line.slice(0, -3)).width;
            const { fixed, order } = splitU(r.stitches, from, x0, Math.round(size * dpr * 1.15), size * dpr);
            for (let i = 0; i < from; i++) put(i);
            fixed.forEach(put);
            if (!animate) order.forEach(put);
            else
              stop = runSewing({
                points: order.map((i) => ({ x: r.stitches[i].x / dpr, y: r.stitches[i].y / dpr })),
                scale: Math.min(1.15, Math.max(0.72, size / 78)),
                wait: 0.6,
                onStitch: (k) => put(order[k]),
                onEnd: end,
              });
          } else r.stitches.forEach((_, i) => put(i));
          const span = document.createElement("span");
          span.append(c);
          return span;
        }),
      );
      if (sewYou && cloth) cloth.dataset.ready = "";
      if (!animate) end();
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.fonts
      .load(`400 60px ${script.style.fontFamily}`, text)
      .catch(() => {})
      .then(() => draw(sewYou && !still));
    const onResize = () => draw(false);
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      stop();
      window.removeEventListener("resize", onResize);
    };
  }, [text, narrowKey, sewYou]);

  return (
    <span className={`embroidery ${className}`}>
      <span className="sr-only">{text}</span>
      <span ref={holder} aria-hidden />
    </span>
  );
}
