"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

/** Soft, slow ease used across the site. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Quiet entrance: a gentle fade with a very short rise. */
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
  const trigger = immediate
    ? { animate: { opacity: 1, y: 0 } }
    : { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "0px 0px -8% 0px" } };
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      {...trigger}
      transition={{ duration: 1.2, delay, ease: EASE }}
    >
      {children}
    </motion.div>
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
    <FadeIn className={`text-center mb-12 md:mb-16 ${className ?? ""}`}>
      {kicker && <p className="kicker text-green mb-5">{kicker}</p>}
      <h2 className="font-display text-[32px] md:text-[46px] leading-tight">{title}</h2>
      {href && hrefLabel && (
        <div className="mt-6">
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

/** Centered page header for section pages. */
export function PageHeader({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: string;
  description?: ReactNode;
}) {
  return (
    <header className="px-6 pt-40 md:pt-48 pb-16 md:pb-20 text-center">
      <FadeIn immediate>
        <p className="kicker text-green mb-6">{kicker}</p>
      </FadeIn>
      <FadeIn immediate delay={0.1}>
        <h1 className="font-display text-[44px] md:text-[72px] leading-[1.1]">{title}</h1>
      </FadeIn>
      {description && (
        <FadeIn immediate delay={0.2}>
          <p className="text-[16px] md:text-[17px] text-ink/70 leading-[1.9] max-w-xl mx-auto mt-8 break-keep">
            {description}
          </p>
        </FadeIn>
      )}
      <FadeIn immediate delay={0.3}>
        <div className="w-px h-12 bg-ink/20 mx-auto mt-12" />
      </FadeIn>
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
  return `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, "0")}.${String(t.getDate()).padStart(2, "0")}`;
};

export const pad2 = (n: number) => String(n).padStart(2, "0");
