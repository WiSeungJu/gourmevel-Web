"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import ReadProgress from "@/components/layout/ReadProgress";
import ClubMark from "@/components/table/ClubMark";
import { EASE } from "@/components/ui/editorial";
import { canGoBackInSite } from "@/lib/backNav";
import { GOURMET, subHref } from "@/lib/categories";

type MenuItem = { label: string; href: string; children?: { label: string; href: string }[] };

const MENU: MenuItem[] = [
  {
    label: "Gourmet",
    href: "/gourmet",
    children: GOURMET.subs.map((s) => ({ label: s.label, href: subHref(GOURMET, s) })),
  },
  { label: "Wine", href: "/wine" },
];

/** 데스크톱: 하위 카테고리를 드롭다운 없이 한 줄로 펼친다 (모바일 서랍은 MENU 그대로) */
const TOP_MENU = MENU.flatMap((m) => m.children ?? [m]);

/**
 * overlay: 글 첫 화면처럼 사진 위에 얹힐 때. 사진 구간에서는 투명 배경 + 밝은 글씨
 * back: 글 화면. 왼쪽에 뒤로 버튼
 * club: 다이닝 클럽 화면. 로고가 Gourmevel Dining Club 으로
 */
export default function Header({ overlay = false, back = false, club = false }: { overlay?: boolean; back?: boolean; club?: boolean }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(overlay);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      if (overlay) setOverHero(window.scrollY < window.innerHeight - 80);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);
  const clear = overlay && overHero && !isMenuOpen;

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = (href: string) => (pathname === href || pathname?.startsWith(href + "/") ? "page" : undefined);

  // 글 화면: 왼쪽은 뒤로, 메뉴는 오른쪽 (모바일)
  const menuButton = (
    <button
      onClick={() => setIsMenuOpen(true)}
      className={`lg:hidden p-2 text-ink/80 hover:text-ink transition-colors duration-500 ${back ? "-mr-2" : "-ml-2"}`}
      aria-label="메뉴 열기"
      aria-expanded={isMenuOpen}
    >
      <span aria-hidden className="flex flex-col gap-[5px] w-[22px]">
        <span className="h-px bg-current" />
        <span className="h-px bg-current" />
        <span className="h-px bg-current w-[15px]" />
      </span>
    </button>
  );
  const backLink = (
    <Link
      href="/reviews"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !canGoBackInSite()) return;
        e.preventDefault();
        router.back();
      }}
      className="nav-label -ml-2 p-2 block text-ink/80 hover:text-ink transition-colors duration-500"
      aria-label="뒤로"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M21 12H3.5M10 5.5 3.5 12l6.5 6.5" />
      </svg>
    </Link>
  );

  return (
    <>
      <header
        data-clear={clear || undefined}
        className={`site-header fixed top-0 inset-x-0 z-40 border-b transition-colors duration-700 ease-calm ${
          clear ? "bg-transparent border-transparent" : `bg-paper/95 backdrop-blur-sm ${scrolled ? "border-ink/10" : "border-transparent"}`
        }`}
      >
        <div
          className={`px-6 md:px-10 grid grid-cols-[1fr_auto_1fr] items-center transition-[height] duration-700 ease-calm ${
            scrolled ? "h-16" : "h-20 md:h-24"
          }`}
        >
          {/* Left */}
          <nav aria-label="주요 메뉴" className="flex items-center lg:gap-5">
            {back ? backLink : menuButton}
            <ul className="hidden lg:flex items-center gap-7 xl:gap-9">
              {TOP_MENU.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current(item.href)}
                    className={`nav-label u-line whitespace-nowrap transition-colors duration-500 ${
                      current(item.href) ? "text-green" : "text-ink/80 hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Center — wordmark in brand green */}
          <Link
            href="/"
            aria-label="Gourmevel 홈"
            // 폭을 애니메이션하면 매 프레임 로고를 다시 그려 끊긴다 → 크기는 고정하고 scale 로만 줄인다
            className={`block ${club ? "w-max" : "w-32 md:w-40"} text-green origin-center will-change-transform transition-[transform,opacity] duration-700 ease-calm hover:opacity-75 ${
              scrolled ? "scale-[0.875] md:scale-[0.8]" : "scale-100"
            }`}
          >
            {club ? <ClubMark /> : <span className="wordmark w-full" />}
          </Link>

          {/* Right */}
          <div className="flex items-center justify-end gap-9">
            {back && menuButton}
            <Link
              href="/about"
              aria-current={current("/about")}
              className={`hidden lg:inline nav-label u-line transition-colors duration-500 ${
                current("/about") ? "text-green" : "text-ink/80 hover:text-ink"
              }`}
            >
              About
            </Link>
            <a
              href="https://www.instagram.com/gourmevel/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline nav-label u-line text-ink/80 hover:text-ink transition-colors duration-500"
            >
              Instagram
            </a>
            <Link
              href="/contact"
              aria-current={current("/contact")}
              className={`hidden lg:inline nav-label u-line transition-colors duration-500 ${
                current("/contact") ? "text-green" : "text-ink/80 hover:text-ink"
              }`}
            >
              Contact
            </Link>
          </div>
        </div>
        {back && <ReadProgress afterHero={overlay} />}
      </header>

      {/* Mobile side menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50" data-lenis-prevent>
            <motion.div
              aria-hidden
              onClick={() => setIsMenuOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="absolute inset-0 bg-ink/35"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="메뉴"
              initial={{ x: back ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: back ? "100%" : "-100%" }}
              transition={{ duration: 0.6, ease: EASE }}
              className={`absolute inset-y-0 w-[80vw] max-w-[320px] bg-paper flex flex-col shadow-[0_0_40px_rgba(0,0,0,0.12)] ${back ? "right-0" : "left-0"}`}
            >
              <div className="px-6 h-20 flex items-center justify-between border-b border-ink/10">
                <span className="wordmark w-28 text-green" />
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="-mr-2 p-2 text-ink/70 hover:text-ink transition-colors duration-500"
                  aria-label="메뉴 닫기"
                >
                  <span aria-hidden className="relative block w-[18px] h-[18px]">
                    <span className="absolute left-0 top-1/2 w-full h-px bg-current rotate-45" />
                    <span className="absolute left-0 top-1/2 w-full h-px bg-current -rotate-45" />
                  </span>
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-6 py-8">
                <ul className="space-y-6">
                  {[...MENU, { label: "About", href: "/about" } as MenuItem, { label: "Contact", href: "/contact" } as MenuItem].map((item, i) => (
                    <motion.li
                      key={item.href}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.6, delay: 0.15 + i * 0.04, ease: EASE }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setIsMenuOpen(false)}
                        aria-current={current(item.href)}
                        className={`nav-label !text-[15px] ${current(item.href) ? "text-green" : "text-ink"}`}
                      >
                        {item.label}
                      </Link>
                      {item.children && (
                        <ul className="mt-3 ml-px pl-4 border-l border-ink/10 space-y-2.5">
                          {item.children.map((c) => (
                            <li key={c.href}>
                              <Link
                                href={c.href}
                                onClick={() => setIsMenuOpen(false)}
                                aria-current={current(c.href)}
                                className={`nav-label !text-[12px] ${current(c.href) ? "text-green" : "text-ink/60"}`}
                              >
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.li>
                  ))}
                </ul>
              </nav>

              <div className="px-6 py-6 border-t border-ink/10">
                <a
                  href="https://www.instagram.com/gourmevel/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2.5 w-full border border-ink/30 py-3.5 text-[13px] font-medium tracking-[0.02em] text-ink hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-500"
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="w-[17px] h-[17px]" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                  gourmevel
                </a>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
