"use client";

import { useEffect, useRef } from "react";
import { runSewing } from "@/components/about/sew";
import { drawStitch, type Stitch } from "@/components/about/stitch";

const REACH = 0.72; // 화면 높이의 어디까지 이어질지
const ENTER = 0.3; // 붙는 구간(Pin)이 화면에 들어오는 동안 놓는 몫 (최소)
const HURRY = 50; // 이만큼(px) 내리는 동안 첫 화면의 실이 끝까지 이어진다
const TOUCH = 0.75; // 구간이 이만큼 올라왔을 때 첫 가림막(편지)에 닿는다
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * 부모를 가득 채우는 시침실. 스크롤한 만큼만 이어지고, 되돌리면 풀린다.
 * Pin 안에서는 들어올 때 첫 [data-veil](실을 가리는 종이·제목)까지, 붙어 있는 동안 나머지가 이어진다
 * afterTitle: 같은 천의 제목이 다 박힌 뒤에 About 처럼 재봉틀 박자로 내려온다
 * around: 900px 이상에서 가운데로 내려오다 이 선택자의 글을 왼쪽으로 돌아간다 (글에서 실이 끊기지 않게)
 * d: 가로·세로를 0~100 으로 본 SVG 경로. narrow 는 900px 아래에서 쓰는 경로
 */
export default function Thread({ d, narrow, afterTitle = false, around }: { d: string; narrow?: string; afterTitle?: boolean; around?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stitches: Stitch[] = [];
    let shown = 0;
    let k = 1;
    let seen: number[] = []; // 가려지지 않는 땀의 번호
    let first = 0; // 그중 첫 가림막 앞까지의 수
    let stop = () => {};
    const cloth = afterTitle ? cv.closest<HTMLElement>(".linen") : null;
    const pin = cv.closest<HTMLElement>(".pin");

    const layout = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      k = Math.min(1.5, window.devicePixelRatio || 1);
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const text = around && window.innerWidth >= 900 && cv.parentElement?.querySelector(around)?.getBoundingClientRect();
      if (text) {
        const o = cv.getBoundingClientRect();
        const X = (x: number) => (x / w) * 100;
        const Y = (y: number) => (Math.max(0, y) / h) * 100;
        const side = X(text.left - o.left - 22);
        const t = text.top - o.top, b = text.bottom - o.top;
        path.setAttribute("d", `M50 0 L50 ${Y(t - 62)} C50 ${Y(t + 8)} ${side} ${Y(t - 42)} ${side} ${Y(t + 40)} L${side} ${Y(b - 40)} C${side} ${Y(b + 42)} 50 ${Y(b - 8)} 50 ${Y(b + 62)} L50 100`);
      } else path.setAttribute("d", (window.innerWidth < 900 && narrow) || d);
      const total = path.getTotalLength();
      const at = (l: number) => {
        const p = path.getPointAtLength(l);
        return { x: (p.x / 100) * w, y: (p.y / 100) * h };
      };
      // 경로를 화면 픽셀로 재서 같은 간격으로 나눈다. 양 끝에 반 칸씩 남아야 위아래 구간의 실과 간격이 이어진다
      const dots = Array.from({ length: 2001 }, (_, i) => at((total * i) / 2000));
      const run = [0];
      for (let i = 1; i < dots.length; i++) run.push(run[i - 1] + Math.hypot(dots[i].x - dots[i - 1].x, dots[i].y - dots[i - 1].y));
      const length = run[run.length - 1];
      const count = Math.max(1, Math.round(length / 17));
      stitches = [];
      for (let n = 0, i = 1; n < count; n++) {
        const want = ((n + 0.5) * length) / count;
        while (run[i] < want) i++;
        const a = dots[i - 1], b = dots[i];
        const step = run[i] - run[i - 1];
        const t = (want - run[i - 1]) / step;
        stitches.push({ x: (a.x + (b.x - a.x) * t) * k, y: (a.y + (b.y - a.y) * t) * k, ux: (b.x - a.x) / step, uy: (b.y - a.y) / step, a: 5.5 * k, b: 5.5 * k });
      }
      const box = cv.getBoundingClientRect();
      const veils = pin ? [...pin.querySelectorAll("[data-veil]")].map((v) => v.getBoundingClientRect()) : [];
      const under = (s: Stitch) => {
        const x = box.left + s.x / k, y = box.top + s.y / k;
        return veils.some((v) => x > v.left && x < v.right && y > v.top && y < v.bottom);
      };
      seen = stitches.flatMap((s, i) => (under(s) ? [] : [i]));
      const gap = seen.findIndex((n, i) => n !== i);
      first = gap < 0 ? 0 : gap;
      shown = 0;
      stop();
      if (!cloth) tick();
      else {
        hurry();
        if (cloth.dataset.sewn !== undefined) sew();
      }
    };
    const fill = (n: number) => {
      const ctx = cv.getContext("2d")!;
      for (; shown < n; shown++) drawStitch(ctx, stitches[shown], shown, 2.1 * k);
    };
    const sew = () => {
      if (still) fill(stitches.length);
      else stop = runSewing({ points: stitches.map((s) => ({ x: s.x / k, y: s.y / k })), scale: 1, wait: 0.15, onStitch: (i) => fill(i + 1) });
    };
    // 제목이 다 박히기 전에 스크롤하면 기다리지 않고 바로 잇는다 (아래 구간의 실과 끊겨 보이지 않게)
    const hurry = () => fill(Math.ceil(stitches.length * clamp(window.scrollY / HURRY)));
    /** 지금 스크롤 자리에서 놓여 있어야 할 땀의 수 */
    const due = () => {
      if (still) return seen.length;
      const vh = window.innerHeight;
      const top = cv.getBoundingClientRect().top;
      let reach = REACH;
      if (pin) {
        const stage = cv.parentElement!.offsetHeight;
        const room = pin.offsetHeight - stage; // 붙어 있는 거리
        const start = Math.min(0, vh - stage);
        const y = pin.getBoundingClientRect().top;
        const held = clamp((start - y) / room);
        if (stage <= vh + 2) {
          const part = Math.max(ENTER, first / seen.length);
          return Math.round(seen.length * (part * clamp((vh - y) / (vh * TOUCH)) + (1 - part) * held));
        }
        reach += (1 - REACH) * held;
      }
      const n = seen.findIndex((i) => stitches[i].y >= (vh * reach - top) * k);
      return n < 0 ? seen.length : n;
    };
    const tick = () => {
      const n = due();
      const ctx = cv.getContext("2d")!;
      if (n < shown) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        shown = 0;
      }
      for (; shown < n; shown++) drawStitch(ctx, stitches[seen[shown]], seen[shown], 2.1 * k);
    };
    const ro = new ResizeObserver(layout);
    ro.observe(cv);
    const onScroll = cloth ? hurry : tick;
    cloth?.addEventListener("sewn", sew);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      stop();
      cloth?.removeEventListener("sewn", sew);
      window.removeEventListener("scroll", onScroll);
    };
  }, [d, narrow, afterTitle, around]);
  return <canvas ref={ref} className="thread" aria-hidden />;
}
