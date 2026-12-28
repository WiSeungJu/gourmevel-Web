"use client";

import { useEffect, useState } from "react";

export type TocItem = { id: string; label: string; depth: 0 | 1; tag?: string };

type ScrollLike = {
  resize: () => void;
  scrollTo: (
    target: Element,
    opts?: { offset?: number; duration?: number; onComplete?: () => void },
  ) => void;
};
const OFFSET = 110;

/** 글 왼쪽에 붙는 목차: 섹션과 코스 요리를 나열하고, 클릭하면 해당 위치로 이동 */
export default function ReviewToc({ items }: { items: TocItem[] }) {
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

  // 현재 항목이 목차 영역 밖이면 목차 안에서만 따라 스크롤
  useEffect(() => {
    const link = document.querySelector<HTMLElement>(`[data-toc="${active}"]`);
    const box = link?.closest<HTMLElement>("[data-toc-box]");
    if (!link || !box) return;
    const top = link.offsetTop - box.offsetTop;
    if (
      top < box.scrollTop + 40 ||
      top > box.scrollTop + box.clientHeight - 60
    ) {
      box.scrollTo({ top: top - box.clientHeight / 3, behavior: "smooth" });
    }
  }, [active]);

  const go = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const lenis = (window as unknown as { __lenis?: ScrollLike }).__lenis;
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
  };

  return (
    <nav aria-label="목차" className="sticky top-28">
      <p className="kicker text-ink/45 mb-5">Contents</p>
      <ol
        data-toc-box
        data-lenis-prevent
        className="max-h-[calc(100vh-11rem)] overflow-y-auto pr-3 -mr-3 [scrollbar-width:none]"
      >
        {items.map((t) => {
          const on = t.id === active;
          return (
            <li
              key={t.id}
              className={t.depth === 0 ? "mt-4 first:mt-0" : undefined}
            >
              <a
                href={`#${t.id}`}
                title={t.label}
                data-toc={t.id}
                onClick={(e) => go(e, t.id)}
                aria-current={on ? "location" : undefined}
                className={[
                  "group flex gap-2.5 py-[5px] leading-snug transition-colors duration-300",
                  t.depth === 0
                    ? "text-[14px] font-medium"
                    : "text-[13px] pl-3 border-l",
                  on
                    ? "text-ink border-ink"
                    : "text-ink/45 hover:text-ink/80 border-ink/10",
                ].join(" ")}
              >
                {t.tag && (
                  <span
                    className={`tabular-nums shrink-0 text-[11px] pt-px ${on ? "text-green" : "text-ink/35"}`}
                  >
                    {t.tag}
                  </span>
                )}
                <span className="min-w-0 truncate">{t.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
