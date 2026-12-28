"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

export type TocItem = { id: string; label: string; depth: 0 | 1; tag?: string };

type ScrollLike = {
  resize: () => void;
  stop: () => void;
  start: () => void;
  scrollTo: (
    target: Element,
    opts?: { offset?: number; duration?: number; onComplete?: () => void },
  ) => void;
};
const OFFSET = 110;

/** 지금 읽고 있는 항목 */
function useActive(items: TocItem[]) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items
      .map((t) => document.getElementById(t.id))
      .filter((e): e is HTMLElement => !!e);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let cur = els[0]?.id;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= line) cur = el.id;
        else break;
      }
      setActive(cur);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);
  return active;
}

const lenisOf = () => (window as unknown as { __lenis?: ScrollLike }).__lenis;

/** 해당 항목으로 부드럽게 이동 */
function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  const lenis = lenisOf();
  if (lenis) {
    // 사진이 늦게 불러와지며 문서 길이가 바뀌므로, 길이를 다시 재고 도착 후 한 번 더 맞춘다
    lenis.resize();
    lenis.scrollTo(el, {
      offset: -OFFSET,
      duration: 1.2,
      onComplete: () => {
        if (Math.abs(el.getBoundingClientRect().top - OFFSET) > 4) {
          lenis.resize();
          lenis.scrollTo(el, { offset: -OFFSET, duration: 0.5 });
        }
      },
    });
  } else
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - OFFSET,
      behavior: "smooth",
    });
  history.replaceState(null, "", `#${id}`);
  return true;
}

function TocList({
  items,
  active,
  onPick,
  big,
}: {
  items: TocItem[];
  active?: string;
  onPick: (e: React.MouseEvent, id: string) => void;
  big?: boolean;
}) {
  return (
    <>
      {items.map((t) => {
        const on = t.id === active;
        return (
          <li key={t.id} className={t.depth === 0 ? "mt-4 first:mt-0" : undefined}>
            <a
              href={`#${t.id}`}
              title={t.label}
              data-toc={t.id}
              data-ga="toc_click"
              data-ga-label={t.label}
              onClick={(e) => onPick(e, t.id)}
              aria-current={on ? "location" : undefined}
              className={[
                "group flex gap-2.5 leading-snug transition-colors duration-300",
                big ? "py-2" : "py-[5px]",
                t.depth === 0
                  ? big
                    ? "text-[16px] font-medium"
                    : "text-[14px] font-medium"
                  : big
                    ? "text-[15px] pl-3 border-l"
                    : "text-[13px] pl-3 border-l",
                on ? "text-ink border-ink" : "text-ink/45 hover:text-ink/80 border-ink/10",
              ].join(" ")}
            >
              {t.tag && (
                <span
                  className={`tabular-nums shrink-0 pt-px ${big ? "text-[12px] w-9" : "text-[11px]"} ${on ? "text-green" : "text-ink/35"}`}
                >
                  {t.tag}
                </span>
              )}
              <span className="min-w-0 truncate">{t.label}</span>
            </a>
          </li>
        );
      })}
    </>
  );
}

/** 글 왼쪽에 붙는 목차: 섹션과 코스 요리를 나열하고, 클릭하면 해당 위치로 이동 */
export default function ReviewToc({ items }: { items: TocItem[] }) {
  const active = useActive(items);

  // 현재 항목이 목차 영역 밖이면 목차 안에서만 따라 스크롤
  useEffect(() => {
    const box = document.querySelector<HTMLElement>("[data-toc-rail]");
    const link = box?.querySelector<HTMLElement>(`[data-toc="${active}"]`);
    if (!link || !box) return;
    const top = link.offsetTop - box.offsetTop;
    if (top < box.scrollTop + 40 || top > box.scrollTop + box.clientHeight - 60) {
      box.scrollTo({ top: top - box.clientHeight / 3, behavior: "smooth" });
    }
  }, [active]);

  const go = (e: React.MouseEvent, id: string) => {
    if (scrollToId(id)) e.preventDefault();
  };

  return (
    <nav aria-label="목차" className="sticky top-28">
      <p className="kicker text-ink/45 mb-5">Contents</p>
      <ol
        data-toc-rail
        data-lenis-prevent
        className="max-h-[calc(100vh-11rem)] overflow-y-auto pr-3 -mr-3 [scrollbar-width:none]"
      >
        <TocList items={items} active={active} onPick={go} />
      </ol>
    </nav>
  );
}

/** 좁은 화면용: 아래에 떠 있는 "목차" 버튼 → 아래에서 올라오는 목록 */
const SHEET_TEXT = {
  ko: { toc: "목차", open: "목차 열기", now: "지금", close: "닫기" },
  en: { toc: "Contents", open: "Open contents", now: "now", close: "Close" },
  ja: { toc: "目次", open: "目次を開く", now: "現在", close: "閉じる" },
  zh: { toc: "目录", open: "打开目录", now: "当前", close: "关闭" },
} as const;

export function ReviewTocSheet({ items, lang = "ko" }: { items: TocItem[]; lang?: keyof typeof SHEET_TEXT }) {
  const tx = SHEET_TEXT[lang];
  const active = useActive(items);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  // 본문 영역이 쌓임 맥락(z-index)을 만들어서, 헤더 위로 덮으려면 body에 직접 붙인다 (브라우저에서만)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const current = items.find((t) => t.id === active);

  // 표지를 지나 본문에 들어왔을 때만, 글 끝(버튼·푸터)에 닿으면 숨김
  useEffect(() => {
    const first = items[0] && document.getElementById(items[0].id);
    const end = document.querySelector("[data-review-end]");
    const onScroll = () => {
      const started = first ? first.getBoundingClientRect().top < window.innerHeight * 0.9 : window.scrollY > window.innerHeight;
      const ended = end ? end.getBoundingClientRect().top < window.innerHeight - 40 : false;
      setShown(started && !ended);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const lenis = lenisOf();
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // 지금 읽는 항목이 목록 가운데 오도록
    requestAnimationFrame(() => {
      const box = document.querySelector<HTMLElement>("[data-toc-sheet]");
      const link = box?.querySelector<HTMLElement>(`[data-toc="${active}"]`);
      if (box && link) box.scrollTop = link.offsetTop - box.clientHeight / 2;
    });
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, active]);

  const pick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    // 시트가 닫히고 스크롤이 다시 풀린 뒤 이동
    setTimeout(() => scrollToId(id), 60);
  };

  if (!items.length || !mounted) return null;
  return createPortal(
    <>
      {/* 오른쪽 아래 작은 버튼 */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-ga="toc_open"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={current ? `${tx.open} (${tx.now}: ${current.label})` : tx.open}
        className={`fixed z-30 right-5 bottom-[calc(20px+env(safe-area-inset-bottom))] flex items-center gap-2 h-10 pl-3.5 pr-4 rounded-full bg-paper/95 text-ink border border-ink/15 backdrop-blur-sm shadow-[0_4px_18px_rgba(0,0,0,0.10)] transition-[opacity,transform] duration-500 ease-calm ${
          shown && !open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
        }`}
      >
        <span aria-hidden className="flex flex-col gap-[3px] w-3 shrink-0">
          <span className="h-px bg-current" />
          <span className="h-px bg-current" />
          <span className="h-px bg-current w-2" />
        </span>
        <span className="text-[12px] font-medium">{tx.toc}</span>
      </button>

      {/* 가운데 뜨는 작은 팝업 */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center px-6 transition-opacity duration-300 ease-calm ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!open}
      >
        <button type="button" aria-label={tx.close} onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/40" tabIndex={-1} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tx.toc}
          className={`relative w-full max-w-[360px] bg-paper rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.25)] transition-[transform,opacity] duration-300 ease-soft ${
            open ? "scale-100 translate-y-0" : "scale-[0.96] translate-y-2"
          }`}
        >
          <div className="flex items-center justify-between pl-6 pr-3 pt-4 pb-2 border-b border-ink/10">
            <p className="kicker text-ink/45">Contents</p>
            <button type="button" onClick={() => setOpen(false)} aria-label={tx.close} className="p-3 text-ink/55">
              <span aria-hidden className="relative block w-3.5 h-3.5">
                <span className="absolute left-0 top-1/2 w-full h-px bg-current rotate-45" />
                <span className="absolute left-0 top-1/2 w-full h-px bg-current -rotate-45" />
              </span>
            </button>
          </div>
          <ol data-toc-sheet data-lenis-prevent className="relative max-h-[60vh] overflow-y-auto px-6 py-5">
            <TocList items={items} active={active} onPick={pick} big />
          </ol>
        </div>
      </div>
    </>,
    document.body,
  );
}
