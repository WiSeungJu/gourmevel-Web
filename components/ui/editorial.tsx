"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";

/** Soft, slow ease used across the site. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Quiet entrance: a gentle fade with a very short rise.
 * 숨김은 globals.css 의 [data-reveal] 이 맡는다. 서버 HTML 에 opacity:0 을 적으면 크롤러가 본문을 숨은 글로 보고 버린다.
 */
export function FadeIn({
  children,
  delay = 0,
  y = 12,
  className,
  immediate = false,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  /** animate on mount instead of on scroll (above the fold) */
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => void (el.dataset.reveal = "in");
    if (immediate) {
      // 숨은 상태를 한 번 계산시켜야 전환 효과가 걸린다
      void getComputedStyle(el).opacity;
      show();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        show();
        io.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  return (
    <div
      ref={ref}
      data-reveal=""
      className={className}
      style={{ "--reveal-y": `${y}px`, "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** Centered section title, e.g. “Magazine Category”. */
export function SectionTitle({
  title,
  kicker,
  href,
  hrefLabel,
  external,
  className,
}: {
  title: ReactNode;
  kicker?: string;
  href?: string;
  hrefLabel?: string;
  external?: boolean;
  className?: string;
}) {
  const linkClass = "kicker text-ink/60 hover:text-green transition-colors duration-500 u-line";
  return (
    <FadeIn className={`text-center mb-7 md:mb-10 ${className ?? ""}`}>
      {kicker && <p className="kicker text-green mb-2 md:mb-3">{kicker}</p>}
      <h2 className="font-display text-[24px] md:text-[32px] leading-tight">{title}</h2>
      {href && hrefLabel && (
        <div className="mt-2 md:mt-3">
          {external ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {hrefLabel}
            </a>
          ) : (
            <Link href={href} className={linkClass}>
              {hrefLabel}
            </Link>
          )}
        </div>
      )}
    </FadeIn>
  );
}

/** Centered page header for section pages. 첫 화면에 내용이 바로 보이도록 작게 둔다. */
export function PageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <header className="px-6 pt-24 md:pt-32 pb-6 md:pb-8 text-center">
      <FadeIn immediate>
        <h1 className="font-display text-[28px] md:text-[40px] leading-[1.15]">{title}</h1>
      </FadeIn>
      {description && (
        <FadeIn immediate delay={0.1}>
          <p className="text-[15px] md:text-[16px] text-ink/70 leading-[1.75] max-w-xl mx-auto mt-3 md:mt-4 break-keep">
            {description}
          </p>
        </FadeIn>
      )}
    </header>
  );
}

/** Typographic placeholder when an image is missing. */
export function ImagePlaceholder({ label = "Gourmevel" }: { label?: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-ink/[0.05]">
      <span className="kicker text-ink/35">{label}</span>
    </div>
  );
}

export const fmtDate = (d?: string) => {
  if (!d) return "";
  const t = new Date(d);
  if (isNaN(t.getTime())) return "";
  // 서버(UTC)와 브라우저의 날짜가 어긋나지 않게 늘 한국 시간으로
  const k = new Date(t.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCFullYear()}.${String(k.getUTCMonth() + 1).padStart(2, "0")}.${String(k.getUTCDate()).padStart(2, "0")}`;
};

export const pad2 = (n: number) => String(n).padStart(2, "0");
