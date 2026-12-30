"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDots } from "@/components/about/dots";
import "@/components/about/principles.css";

export type Principle = { no: string; en: string; ko: string; body: string };

type Lenis = {
  scrollTo: (y: number, o?: { duration?: number; easing?: (t: number) => number; lock?: boolean; force?: boolean }) => void;
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const HEADER = 64; // 스크롤된 뒤의 헤더 높이
const MORPH = 1.2; // 한 단계 넘어가는 시간(초)

/**
 * 세 원칙: 한 번 스크롤하면 한 단계씩 넘어가고 멈춘다. 마지막 단계에서 한 번 더 내리면 다음 구간으로.
 * 이 구간보다 위쪽도 한 번에 한 자리씩 멈춘다: 맨 위 → 이 구간.
 * [data-snap="fit"]은 첫 화면에 다 안 들어올 때만 그 끝이 보이는 자리를 하나 더 둔다.
 * 아래쪽은 [data-snap="note"] → 푸터. 그 구간이 한 화면보다 길면(휴대폰) 맨 위에만 멈추고 나머지는 평소 스크롤.
 * 구간 높이는 화면 하나 + 여유 절반 (빠르게 튕겨 내려와도 지나치지 않게 잡아 두는 몫)
 */
export default function Principles({ items }: { items: Principle[] }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stepRef = useRef(0);
  const [step, setStep] = useState(0);
  const last = items.length - 1;

  const go = useCallback((n: number) => {
    stepRef.current = n;
    setStep(n);
  }, []);

  // 점 그리기: 화면에 보일 때만
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const dots = createDots(cv);
    if (!dots) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let pos = stepRef.current;
    let from = pos;
    let to = pos;
    let t0 = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (stepRef.current !== to) {
        from = pos;
        to = stepRef.current;
        t0 = now;
      }
      if (pos !== to) {
        const k = still ? 1 : Math.min(1, (now - t0) / (MORPH * 1000));
        pos = k === 1 ? to : from + (to - from) * k;
      }
      dots.draw(still ? 1 : now / 1000, pos);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    io.observe(cv);
    const ro = new ResizeObserver(() => dots.resize());
    ro.observe(cv);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      dots.destroy();
    };
  }, []);

  // 한 번 스크롤 = 한 단계
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let busyUntil = 0;
    let lastWheel = 0;
    let recent = [0, 0, 0];
    let lastInput = "";
    let used = false;

    const box = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight;
      return { top, end: top + el.offsetHeight - vh, y: window.scrollY, vh };
    };
    const snap = (y: number, duration = 0.9) => {
      busyUntil = performance.now() + duration * 1000 + 100;
      const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
      if (lenis) lenis.scrollTo(y, { duration, easing: ease, lock: true, force: true });
      else window.scrollTo({ top: y, behavior: "smooth" });
    };
    /** 이 구간 위쪽의 멈추는 자리들 */
    const stopsAbove = () => {
      const { y, vh, top } = box();
      const stops = [0];
      const fit = document.querySelector('[data-snap="fit"]');
      if (fit) {
        const over = fit.getBoundingClientRect().bottom + y - vh;
        if (over > 24) stops.push(over + 32);
      }
      return stops.filter((v) => v >= 0 && v < top - 40).map(Math.round);
    };
    /** 이 구간 아래쪽의 멈추는 자리: 다음 구간의 맨 위(헤더 바로 아래), 한 화면에 들어오면 푸터까지 */
    const stopsBelow = () => {
      const { y, vh, end } = box();
      const max = document.documentElement.scrollHeight - vh;
      const note = document.querySelector('[data-snap="note"]');
      if (!note) return { note: Math.min(max, end + vh), foot: null };
      const r = note.getBoundingClientRect();
      const top = Math.round(r.top + y - HEADER);
      const fits = r.height <= vh - HEADER + 8 && max - top <= vh;
      return { note: Math.min(max, top), foot: fits ? max : null };
    };
    /** 이 방향 입력을 여기서 처리해야 하면 할 일을, 평소 스크롤이면 null */
    const plan = (down: boolean): (() => void) | null => {
      const { top, end, y } = box();
      if (y >= top - 2 && y <= end + 2) {
        const next = stepRef.current + (down ? 1 : -1);
        if (next >= 0 && next <= last)
          return () => {
            busyUntil = performance.now() + 850;
            go(next);
          };
        return () => snap(down ? stopsBelow().note : (stopsAbove().at(-1) ?? 0));
      }
      if (y < top) {
        const stops = [...stopsAbove(), top];
        const to = down ? stops.find((v) => v > y + 2) : stops.findLast((v) => v < y - 2);
        return to === undefined ? null : () => snap(to);
      }
      const { note, foot } = stopsBelow();
      if (y < note - 2) return () => snap(down ? note : end);
      if (y <= note + 2 && !down) return () => snap(end);
      if (foot === null || (down && y >= foot - 2)) return null;
      return () => snap(down ? foot : note);
    };
    const eat = (e: Event) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      lastInput = "wheel";
      const now = performance.now();
      const abs = Math.abs(e.deltaY);
      const gap = now - lastWheel;
      // 트랙패드 관성은 점점 약해진다 → 잠깐 쉬었거나, 다시 세졌거나, 마우스 휠처럼 일정하면 새 스크롤
      const fresh =
        gap > 140 || abs > Math.max(...recent) * 1.4 + 4 || (abs >= 80 && recent.every((r) => r === abs));
      if (fresh && now >= busyUntil) used = false;
      lastWheel = now;
      recent = [recent[1], recent[2], abs];
      const act = plan(e.deltaY > 0);
      if (now < busyUntil) {
        eat(e);
        return;
      }
      if (!act) {
        // 막 멈춘 자리에서 남은 관성으로 밀려나지 않게
        if (!fresh && used) eat(e);
        return;
      }
      eat(e);
      // 한 번 넘긴 스크롤의 남은 관성으로 또 넘어가지 않게
      if (!fresh && used) return;
      used = true;
      act();
    };

    let startX = 0;
    let startY = 0;
    let done = false;
    let mode: "" | "ours" | "native" = "";
    const onTouchStart = (e: TouchEvent) => {
      lastInput = "touch";
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      done = false;
      mode = "";
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 || mode === "native") return;
      const dy = startY - e.touches[0].clientY;
      const dx = startX - e.touches[0].clientX;
      if (!mode) {
        if (!dy && !dx) return;
        // 첫 움직임에서 정해야 브라우저가 스크롤을 시작하지 않는다
        mode = e.cancelable && Math.abs(dy) >= Math.abs(dx) && (performance.now() < busyUntil || plan(dy > 0)) ? "ours" : "native";
        if (mode === "native") return;
      }
      eat(e);
      if (done || Math.abs(dy) < 18 || performance.now() < busyUntil) return;
      done = true;
      plan(dy > 0)?.();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, button, a, [contenteditable]")) return;
      const down = ["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey);
      const up = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
      if (!down && !up) return;
      lastInput = "key";
      const act = plan(down);
      if (!act) return;
      eat(e);
      if (performance.now() >= busyUntil) act();
    };

    let prevY = window.scrollY;
    const onScroll = () => {
      const { top, end, y, vh } = box();
      // 지나간 뒤에는 다시 들어올 방향에 맞춰 단계를 되돌려 둔다
      if (y < top - vh * 0.7 && stepRef.current !== 0) go(0);
      if (y > end + vh * 0.7 && stepRef.current !== last) go(last);
      // 휠 관성이 남은 채로 들어오면 그 자리에서 멈춘다
      const entered = (prevY < top - 2 || prevY > end + 2) && y >= top - 2 && y <= end + 2;
      if (entered && lastInput === "wheel" && performance.now() >= busyUntil) snap(prevY < top ? top : end, 0.4);
      prevY = y;
    };

    // capture 단계에서 받아 Lenis보다 먼저 처리
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove, { capture: true });
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [go, last]);

  return (
    <section ref={root} className="principles" aria-labelledby="principles-title">
      <div className="principles-stage">
        <header className="principles-head">
          <p className="kicker text-green">Core Philosophy</p>
          <h2 id="principles-title" className="font-display text-[28px] md:text-[42px] leading-tight mt-3 md:mt-4">
            Three Principles
          </h2>
        </header>
        <canvas ref={canvas} className="principles-dots" aria-hidden />
        <div className="principles-texts">
          {items.map((p, i) => (
            <div key={p.no} className="principles-text" data-on={i === step || undefined} data-past={i < step || undefined}>
              <p className="kicker text-ink/55 tabular-nums">
                {p.no} — {p.en}
              </p>
              <h3 className="font-serif font-medium text-[26px] md:text-[34px] leading-snug mt-3 md:mt-4">{p.ko}</h3>
              <p className="text-[15px] md:text-[16px] text-ink/70 leading-[1.9] md:leading-[2] mt-4 md:mt-6 break-keep">{p.body}</p>
            </div>
          ))}
        </div>
        <div className="principles-nav">
          {items.map((p, i) => (
            <button
              key={p.no}
              type="button"
              onClick={() => go(i)}
              aria-label={`${p.no} ${p.ko}`}
              aria-current={i === step ? "step" : undefined}
              className="principles-dot"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
