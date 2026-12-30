"use client";

import { useEffect, useRef } from "react";
import { script } from "@/components/about/script";
import { drawStitch, stitchLine } from "@/components/about/stitch";

/** 첫 화면 제목과 같은 실로 놓은 서명. 움직이지 않는다 */
export default function Signature({ text }: { text: string }) {
  const holder = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let alive = true;
    let drawn = 0;
    const draw = () => {
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (!alive || size === drawn) return;
      drawn = size;
      const dpr = Math.max(2, window.devicePixelRatio || 1);
      const thread = Math.max(1.05, size * 0.0185) * dpr;
      const r = stitchLine(text, `400 ${size * dpr}px ${script.style.fontFamily}`, size * dpr, thread * 0.82, 0);
      const c = document.createElement("canvas");
      c.width = r.width;
      c.height = r.height;
      c.style.width = `${r.width / dpr}px`;
      const ctx = c.getContext("2d")!;
      r.stitches.forEach((s, i) => drawStitch(ctx, s, i, thread));
      el.replaceChildren(c);
    };
    document.fonts
      .load(`400 60px ${script.style.fontFamily}`, text)
      .catch(() => {})
      .then(draw);
    window.addEventListener("resize", draw);
    return () => {
      alive = false;
      window.removeEventListener("resize", draw);
    };
  }, [text]);

  return (
    <span className="signature">
      <span className="sr-only">{text}</span>
      <span ref={holder} aria-hidden />
    </span>
  );
}
