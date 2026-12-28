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
export function ReviewTocSheet({ items }: { items: TocItem[] }) {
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`fixed z-30 left-1/2 bottom-[calc(16px+env(safe-area-inset-bottom))] -translate-x-1/2 flex items-center gap-3 max-w-[calc(100vw-48px)] pl-4 pr-5 h-11 rounded-full bg-ink/90 text-paper backdrop-blur-sm shadow-[0_6px_24px_rgba(0,0,0,0.18)] transition-[opacity,transform] duration-500 ease-calm ${
          shown && !open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
        }`}
      >
        <span aria-hidden className="flex flex-col gap-[3px] w-3.5 shrink-0">
          <span className="h-px bg-current" />
          <span className="h-px bg-current" />
          <span className="h-px bg-current w-2.5" />
        </span>
        <span className="text-[13px] font-medium shrink-0">목차</span>
        {current && <span className="text-[13px] text-paper/60 truncate min-w-0">{current.label}</span>}
      </button>

      <div
        className={`fixed inset-0 z-50 transition-opacity duration-500 ease-calm ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        aria-hidden={!open}
      >
        <button type="button" aria-label="목차 닫기" onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/35" tabIndex={-1} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="목차"
          className={`absolute inset-x-0 bottom-0 bg-paper rounded-t-2xl pb-[env(safe-area-inset-bottom)] transition-transform duration-500 ease-soft ${
            open ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <p className="kicker text-ink/45">Contents</p>
            <button type="button" onClick={() => setOpen(false)} className="-mr-2 p-2 text-ink/60 text-[13px]">
              닫기
            </button>
          </div>
          <ol data-toc-sheet data-lenis-prevent className="relative max-h-[65vh] overflow-y-auto px-6 pb-8">
            <TocList items={items} active={active} onPick={pick} big />
          </ol>
        </div>
      </div>
    </>,
    document.body,
  );
}
