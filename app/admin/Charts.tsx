"use client";

// 어드민 그래프: 숫자를 바로 읽을 수 있게 막대 위에 값을 쓰고, 마우스를 대거나 누르면 자세한 값을 띄운다
import { useCallback, useEffect, useState } from "react";

const n = (v: number) => Math.round(v).toLocaleString("ko-KR");
const DAY = ["일", "월", "화", "수", "목", "금", "토"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 월요일부터

type TipData = { x: number; y: number; title: string; rows: { label: string; value: string }[] };

/** 화면 기준 위치라 카드나 가로 스크롤에 잘리지 않는다 */
function Tip({ tip, onClose }: { tip: TipData | null; onClose: () => void }) {
  const open = !!tip;
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", onClose, { passive: true, once: true });
    return () => window.removeEventListener("scroll", onClose);
  }, [open, onClose]);
  if (!tip) return null;
  return (
    <div
      role="status"
      className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full bg-ink text-paper rounded-lg px-3 py-2 shadow-lg whitespace-nowrap"
      style={{ left: tip.x, top: tip.y }}
    >
      <p className="text-[11px] opacity-70">{tip.title}</p>
      {tip.rows.map((r) => (
        <p key={r.label} className="text-[13px] flex items-baseline justify-between gap-4">
          <span className="opacity-70 text-[12px]">{r.label}</span>
          <b className="font-semibold tabular-nums">{r.value}</b>
        </p>
      ))}
    </div>
  );
}

const tipAt = (el: Element, title: string, rows: TipData["rows"], gap = 8): TipData => {
  const b = el.getBoundingClientRect();
  const half = 80;
  return { x: Math.min(window.innerWidth - half, Math.max(half, b.left + b.width / 2)), y: b.top - gap, title, rows };
};

/** 눈금: 0부터 깔끔한 숫자로 3~5칸 */
function ticksOf(max: number) {
  const raw = Math.max(max, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!);
  return Array.from({ length: Math.ceil(Math.max(max, 1) / step) + 1 }, (_, i) => i * step);
}

export type Bar = {
  key: string;
  /** 가로축 글자 */
  axis: string;
  /** 말풍선 제목 */
  title: string;
  value: number;
  rows: { label: string; value: string }[];
  /** 아직 집계 중인 날·주 (연하게) */
  partial?: boolean;
};

export function BarChart({
  bars,
  label,
  height = 200,
  axis = true,
  minSlots = 0,
  axisLabels = 6,
}: {
  bars: Bar[];
  label: string;
  height?: number;
  /** 왼쪽 눈금 */
  axis?: boolean;
  minSlots?: number;
  /** 가로축에 적을 글자 수 (대략) */
  axisLabels?: number;
}) {
  const [on, setOn] = useState<number | null>(null);
  const [tip, setTip] = useState<TipData | null>(null);
  const max = Math.max(...bars.map((b) => b.value), 1);
  const ticks = ticksOf(max);
  const top = ticks.at(-1)!;
  const slots = Math.max(bars.length, minSlots);
  const every = Math.max(1, Math.ceil(bars.length / axisLabels));
  const peak = bars.findIndex((b) => b.value === max);
  // 막대가 많으면 숫자가 겹치므로 가장 높은 날과 마지막 날만 적는다
  const dense = bars.length > 31;
  const labelClass = (i: number) => {
    const key = i === peak || (i === bars.length - 1 && i - peak > 3);
    if (key) return "";
    if (dense || bars[i].value === 0) return "hidden";
    return bars.length > 14 ? "hidden lg:block" : "";
  };

  const show = (i: number, el: Element | null) => {
    if (!el) return;
    setOn(i);
    setTip(tipAt(el, bars[i].title, bars[i].rows, 20)); // 막대 위 숫자를 가리지 않게
  };
  const hide = useCallback(() => {
    setOn(null);
    setTip(null);
  }, []);

  return (
    <div className="flex gap-2">
      {axis && (
        <div aria-hidden className="relative shrink-0 w-8 text-[11px] text-ink/45 tabular-nums mt-4" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / top) * 100}%` }}>
              {n(t)}
            </span>
          ))}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div
          role="group"
          tabIndex={0}
          aria-label={`${label}: ${bars.map((b) => `${b.title} ${n(b.value)}`).join(", ")}`}
          onPointerLeave={hide}
          onBlur={hide}
          onKeyDown={(e) => {
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const i = Math.min(bars.length - 1, Math.max(0, on === null ? bars.length - 1 : on + d));
            show(i, e.currentTarget.querySelector(`[data-bar="${i}"]`));
          }}
          className="relative flex mt-4 outline-offset-4 focus-visible:outline focus-visible:outline-1 focus-visible:outline-green"
          style={{ height }}
        >
          {(axis ? ticks : [0]).map((t) => (
              <span key={t} aria-hidden className={`absolute inset-x-0 h-px ${t ? "bg-ink/[0.07]" : "bg-ink/20"}`} style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          {bars.map((b, i) => (
            <div
              key={b.key}
              onPointerEnter={(e) => show(i, e.currentTarget.firstElementChild)}
              onPointerDown={(e) => show(i, e.currentTarget.firstElementChild)}
              className={`relative h-full flex items-end justify-center px-px ${on === i ? "bg-ink/[0.05]" : ""}`}
              style={{ width: `${100 / slots}%` }}
            >
              <div
                data-bar={i}
                className={`relative w-full max-w-[24px] rounded-t-[4px] ${on === i ? "bg-green" : b.partial ? "bg-green/35" : "bg-green/75"}`}
                style={{ height: b.value ? `max(2px, ${(b.value / top) * 100}%)` : 0 }}
              >
                <span
                  aria-hidden
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-0.5 text-[10.5px] leading-none text-ink/70 tabular-nums ${labelClass(i)}`}
                >
                  {n(b.value)}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div aria-hidden className="flex h-4 mt-1.5 text-[11px] text-ink/45 tabular-nums">
          {bars.map((b, i) => (
            <span key={b.key} className="relative" style={{ width: `${100 / slots}%` }}>
              {(bars.length - 1 - i) % every === 0 && (
                // 폰에서는 날짜가 붙지 않게 하나 걸러 적는다
                <span
                  className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${axis && ((bars.length - 1 - i) / every) % 2 ? "hidden md:block" : ""}`}
                >
                  {b.axis}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      <Tip tip={tip} onClose={hide} />
    </div>
  );
}

/** 요일·시간대: 칸 안에 방문자 수를 적는다 */
export function Heatmap({ g }: { g: number[][] }) {
  const [tip, setTip] = useState<TipData | null>(null);
  const close = useCallback(() => setTip(null), []);
  const max = Math.max(...g.flat(), 1);
  return (
    <div className="overflow-x-auto" onPointerLeave={close} onScroll={close}>
      <div className="min-w-[640px] grid grid-cols-[28px_repeat(24,1fr)] gap-[2px] text-[11px]">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center text-ink/45 tabular-nums">
            {h % 3 === 0 ? `${h}시` : ""}
          </span>
        ))}
        {DAY_ORDER.map((d) => (
          <div key={d} className="contents">
            <span className="text-ink/60 leading-6">{DAY[d]}</span>
            {g[d].map((v, h) => {
              const a = v ? 0.1 + (v / max) * 0.9 : 0.04;
              const showTip = (e: React.PointerEvent) =>
                setTip(tipAt(e.currentTarget, `${DAY[d]}요일 ${h}시~${h + 1}시`, [{ label: "방문자", value: `${n(v)}명` }]));
              return (
                <span
                  key={h}
                  onPointerEnter={showTip}
                  onPointerDown={showTip}
                  className={`h-6 leading-6 rounded-[3px] text-center text-[10.5px] tabular-nums hover:outline hover:outline-1 hover:outline-ink ${a > 0.5 ? "text-paper" : "text-ink/75"}`}
                  style={{ backgroundColor: `color-mix(in srgb, var(--color-green) ${Math.round(a * 100)}%, transparent)` }}
                >
                  {v ? n(v) : ""}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <Tip tip={tip} onClose={close} />
    </div>
  );
}
