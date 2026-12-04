"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { EASE } from "@/components/ui/editorial";
import { GOURMET, subHref } from "@/lib/categories";

type MenuItem = { label: string; href: string; children?: { label: string; href: string }[] };

const MENU: MenuItem[] = [
  {
    label: "Gourmet",
    href: "/gourmet",
    children: GOURMET.subs.map((s) => ({ label: s.label, href: subHref(GOURMET, s) })),
  },
  { label: "Wine", href: "/wine" },
  { label: "Stories", href: "/stories" },
  { label: "Photography", href: "/photography" },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 bg-paper/95 backdrop-blur-sm border-b transition-colors duration-700 ease-calm ${
          scrolled ? "border-ink/10" : "border-transparent"
        }`}
      >
        <div
          className={`px-6 md:px-10 grid grid-cols-[1fr_auto_1fr] items-center transition-[height] duration-700 ease-calm ${
            scrolled ? "h-16" : "h-20 md:h-24"
          }`}
        >
          {/* Left */}
          <nav aria-label="주요 메뉴">
            <button
              onClick={() => setIsMenuOpen(true)}
              className="lg:hidden nav-serif text-ink/80 py-2"
              aria-label="메뉴 열기"
            >
              Menu
            </button>
            <ul className="hidden lg:flex items-center gap-9">
              {MENU.map((item) => (
                <li key={item.href} className="group/menu relative">
                  <Link
                    href={item.href}
                    aria-current={current(item.href)}
                    className={`nav-serif u-line transition-colors duration-500 ${
                      current(item.href) ? "text-green" : "text-ink/80 hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                  {item.children && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-full pt-5 invisible opacity-0 translate-y-1 group-hover/menu:visible group-hover/menu:opacity-100 group-hover/menu:translate-y-0 group-focus-within/menu:visible group-focus-within/menu:opacity-100 transition-[opacity,transform,visibility] duration-500 ease-calm">
                      <ul className="bg-paper border border-ink/10 px-8 py-6 space-y-4 min-w-[190px] text-center">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link
                              href={c.href}
                              aria-current={current(c.href)}
                              className={`nav-serif !text-[13px] u-line whitespace-nowrap transition-colors duration-500 ${
                                current(c.href) ? "text-green" : "text-ink/70 hover:text-ink"
                              }`}
                            >
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* Center — wordmark in brand green */}
          <Link
            href="/"
            aria-label="Gourmevel 홈"
            className={`block text-green transition-[width,opacity] duration-700 ease-calm hover:opacity-75 ${
              scrolled ? "w-28 md:w-32" : "w-32 md:w-40"
            }`}
          >
            <span className="wordmark w-full" />
          </Link>

          {/* Right */}
          <div className="flex items-center justify-end gap-9">
            <Link
              href="/about"
              aria-current={current("/about")}
              className={`hidden lg:inline nav-serif u-line transition-colors duration-500 ${
                current("/about") ? "text-green" : "text-ink/80 hover:text-ink"
              }`}
            >
              About
            </Link>
            <a
              href="https://www.instagram.com/gourmevel/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline nav-serif u-line text-ink/80 hover:text-ink transition-colors duration-500"
            >
              Instagram
            </a>
            <Link
              href="/contact"
              aria-current={current("/contact")}
              className={`nav-serif u-line transition-colors duration-500 ${
                current("/contact") ? "text-green" : "text-ink/80 hover:text-ink"
              }`}
            >
              Contact
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="fixed inset-0 z-50 bg-paper flex flex-col"
          >
            <div className="px-6 h-20 grid grid-cols-[1fr_auto_1fr] items-center border-b border-ink/10">
              <span />
              <span className="wordmark w-32 text-green" />
              <button onClick={() => setIsMenuOpen(false)} className="justify-self-end nav-serif text-ink/80 py-2">
                Close
              </button>
            </div>

            <nav className="flex-1 flex flex-col items-center justify-center gap-7">
              {[...MENU, { label: "About", href: "/about" } as MenuItem, { label: "Contact", href: "/contact" } as MenuItem].map((item, i) => (
                <motion.div
                  key={item.href}
                  className="text-center"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.05, ease: EASE }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`font-display text-3xl ${pathname === item.href ? "text-green" : "text-ink"}`}
                  >
                    {item.label}
                  </Link>
                  {item.children && (
                    <div className="flex justify-center gap-5 mt-3">
                      {item.children.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          onClick={() => setIsMenuOpen(false)}
                          className={`nav-serif !text-[12px] ${current(c.href) ? "text-green" : "text-ink/60"}`}
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </nav>

            <div className="py-8 text-center">
              <a
                href="https://www.instagram.com/gourmevel/"
                target="_blank"
                rel="noopener noreferrer"
                className="kicker text-ink/60"
              >
                Instagram — @gourmevel
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
