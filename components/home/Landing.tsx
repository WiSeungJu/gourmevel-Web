"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";
import { LANDING_KEY } from "./landingScript";
import "./landing.css";

const COLS = 6;
const PER_COL = 7;
const RATIOS = ["4/5", "1/1", "3/4", "4/5", "2/3", "1/1", "3/4"];
const LEAVE_MS = 1000;

/** Naver thumbnails come in fixed widths: pick a light one per density. */
const sized = (src: string, w: string) => src.replace(/([?&]type=)[^&]+/, `$1${w}`);

function columns(images: string[]) {
  if (images.length === 0) return [];
  return Array.from({ length: COLS }, (_, c) =>
    Array.from({ length: PER_COL }, (_, i) => images[(c * 5 + i * COLS) % images.length])
  );
}

export default function Landing({ images }: { images: string[] }) {
  const [state, setState] = useState<"show" | "leaving" | "gone">("show");

  // Freeze the page underneath while the landing is up (skipped when the pre-paint script hid it).
  useEffect(() => {
    const root = document.documentElement;
    if (state === "gone" || root.classList.contains("entered")) return;
    const site = document.querySelector("[data-home]");
    site?.setAttribute("inert", "");
    // Block scrolling without hiding the scrollbar, so the page width never changes on the way in
    const block = (e: Event) => e.preventDefault();
    const keys = (e: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) e.preventDefault();
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", keys);
    return () => {
      site?.removeAttribute("inert");
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", keys);
    };
  }, [state]);

  useEffect(() => {
    if (state !== "leaving") return;
    const t = setTimeout(() => setState("gone"), LEAVE_MS);
    return () => clearTimeout(t);
  }, [state]);

  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(LANDING_KEY, String(Date.now()));
    } catch {}
    window.scrollTo(0, 0);
    setState((s) => (s === "show" ? "leaving" : s));
  }, []);

  // Enter / Space / Escape also go in
  useEffect(() => {
    if (state !== "show" || document.documentElement.classList.contains("entered")) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        enter();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, enter]);

  if (state === "gone") return null;
  const cols = columns(images);

  return (
    <div className="landing" data-state={state} data-lenis-prevent onClick={enter}>
      <div className="landing-wall" aria-hidden>
        {cols.map((col, c) => (
          <div key={c} className="landing-col" data-dir={c % 2 ? "down" : "up"} style={{ ["--i" as string]: c }}>
            {[...col, ...col].map((src, i) => (
              <div key={i} className="landing-tile" style={{ aspectRatio: RATIOS[(i + c) % RATIOS.length] }}>
                <img
                  src={sized(src, "w400")}
                  srcSet={`${sized(src, "w400")} 400w, ${sized(src, "w773")} 773w`}
                  sizes="(min-width: 768px) 17vw, 34vw"
                  alt=""
                  loading={i < PER_COL ? "eager" : "lazy"}
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="landing-veil" />

      <button
        type="button"
        className="landing-mark"
        aria-label="Gourmevel 입장"
        onClick={(e) => {
          e.stopPropagation();
          enter();
        }}
      >
        <span className="wordmark landing-logo" />
        <span className="landing-enter kicker">Enter</span>
      </button>
    </div>
  );
}
