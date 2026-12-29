"use client";

import { useEffect, useRef } from "react";
import { Petit_Formal_Script } from "next/font/google";
import { drawLinen, runFolds } from "@/components/about/linen";
import { drawStitch, stitchLine, type Stitch } from "@/components/about/stitch";
import { runSewing } from "@/components/about/sew";
import "@/components/about/linen-intro.css";

const script = Petit_Formal_Script({ weight: "400", subsets: ["latin"], display: "block" });

const LETTERS = 2; // 눈앞에서 박히는 끝 글자 수

/** About 첫 화면: 흰 린넨에 수놓인 제목. 마지막 두 글자만 눈앞에서 박힌다 */
export default function LinenIntro() {
  const root = useRef<HTMLElement>(null);
  const cloth = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLSpanElement>(null);
  const tail = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sec = root.current;
    const cv = cloth.current;
    const holder = title.current;
    const line = tail.current;
    if (!sec || !cv || !holder || !line) return;
    let alive = true;
    let sewn = false;
    let stop = () => {};

    /** 화면 크기에 맞춰 수를 놓는다. animate면 끝의 두 글자를 남겨 두고 박는다 */
    const sew = (animate: boolean) => {
      stop();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const size = parseFloat(getComputedStyle(holder).fontSize);
      const thread = Math.max(1.15, size * 0.0185) * dpr;
      const lines = window.innerWidth < 768 ? ["Curating", "the Senses"] : ["Curating the Senses"];
      holder.replaceChildren();
      const rows = lines.map((text) => {
        const r = stitchLine(text, `400 ${size * dpr}px ${script.style.fontFamily}`, size * dpr, thread * 0.82, 0);
        const c = document.createElement("canvas");
        c.width = r.width;
        c.height = r.height;
        c.style.width = `${r.width / dpr}px`;
        const row = document.createElement("span");
        row.append(c);
        holder.append(row);
        const ctx = c.getContext("2d")!;
        return { stitches: r.stitches, starts: r.starts, put: (i: number) => drawStitch(ctx, r.stitches[i], i, thread) };
      });
      sec.dataset.ready = "";

      // 아래로 이어지는 실: 긴 땀이 띄엄띄엄 내려가 화면 끝에서 잘린다
      line.width = Math.round(line.clientWidth * dpr);
      line.height = Math.round(line.clientHeight * dpr);
      const lineCtx = line.getContext("2d")!;
      const down: Stitch[] = [];
      for (let y = 8; y - 6 < line.clientHeight; y += 17)
        down.push({ x: line.width / 2 + Math.sin(y * 1.7) * 0.4 * dpr, y: y * dpr, ux: 0.02 * Math.sin(y), uy: 1, a: 5.5 * dpr, b: 5.5 * dpr });
      const putDown = (i: number) => drawStitch(lineCtx, down[i], i, 2.1 * dpr);

      if (!animate) {
        rows.forEach((r) => r.stitches.forEach((_, i) => r.put(i)));
        down.forEach((_, i) => putDown(i));
        return;
      }
      const last = rows[rows.length - 1];
      const from = last.starts[last.starts.length - LETTERS];
      rows.forEach((r) => r.stitches.forEach((_, i) => (r !== last || i < from) && r.put(i)));

      // 이어지는 획끼리 묶는다. 짧은 자투리는 따로 튀지 않게 가장 가까운 땀과 함께 놓는다
      const at = (i: number) => ({ x: last.stitches[i].x / dpr, y: last.stitches[i].y / dpr });
      const gap = (i: number, j: number) => Math.hypot(at(i).x - at(j).x, at(i).y - at(j).y);
      const runs: number[][] = [];
      for (let i = from; i < last.stitches.length; i++) {
        if (i === from || last.starts.includes(i) || gap(i, i - 1) > size * 0.12) runs.push([]);
        runs[runs.length - 1].push(i);
      }
      const main = runs.filter((run) => run.length >= 10).flat();
      const groups = main.map((i) => [i]);
      for (const i of runs.filter((run) => run.length < 10).flat()) {
        let best = 0;
        main.forEach((m, k) => {
          if (gap(i, m) < gap(i, main[best])) best = k;
        });
        groups[best]?.push(i);
      }
      stop = runSewing({
        points: main.map(at),
        scale: Math.min(1.15, Math.max(0.72, size / 78)),
        wait: 0.6,
        onStitch: (k) => groups[k].forEach(last.put),
        onEnd: () => {
          stop = runSewing({ points: down.map((s) => ({ x: s.x / dpr, y: s.y / dpr })), scale: 1, wait: 0.15, onStitch: putDown });
        },
      });
    };

    const moving = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    drawLinen(cv);
    const stopFolds = runFolds(cv, moving);
    document.fonts
      .load(`400 60px ${script.style.fontFamily}`, "Curating the Senses")
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        sewn = true;
        sew(moving);
      });

    // 휴대폰 주소창이 접히는 정도의 높이 변화에는 제목을 다시 놓지 않는다
    let w = window.innerWidth;
    let timer = 0;
    const onResize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        drawLinen(cv);
        if (window.innerWidth !== w && sewn) sew(false);
        w = window.innerWidth;
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      stopFolds();
      stop();
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section ref={root} className="linen">
      <canvas ref={cloth} className="linen-cloth" aria-hidden />
      <div className="linen-body" data-snap="fit">
        <p className="kicker linen-kicker">Our Philosophy</p>
        <h1 className="linen-title">
          <span className="sr-only">Curating the Senses</span>
          <span ref={title} aria-hidden />
        </h1>
        <p className="linen-ko">
          Gourmevel은 미식(Gourmet)과 여행(Travel)의 경계에서,
          <br /> 한 접시가 식탁에 오르기까지의 이야기를 따라갑니다.
        </p>
        <p className="linen-en">
          We follow each dish back to where it began,
          <br /> and remember the place by its taste.
        </p>
      </div>
      <canvas ref={tail} className="linen-tail" aria-hidden />
    </section>
  );
}
