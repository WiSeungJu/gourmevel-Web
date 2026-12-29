"use client";

import { useEffect } from "react";

/**
 * 코스 카드(data-dish)가 화면에 들어올 때 사진과 설명이 한 덩어리로 한 번 올라온다. 모양은 dish-reveal.css
 * 본문 사진은 화면에 닿기 한참 전에 미리 불러와, 카드가 올라올 때 이미 떠 있게 한다.
 */
export default function DishReveal() {
  useEffect(() => {
    const ahead = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLImageElement).loading = "eager";
          ahead.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px 3000px 0px" },
    );
    document.querySelectorAll('.review-body img[loading="lazy"]').forEach((img) => ahead.observe(img));

    const cards = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? []
      : [...document.querySelectorAll<HTMLElement>("[data-dish]")].filter(
          (el) => el.getBoundingClientRect().top > window.innerHeight,
        );
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.dish = "in";
          io.unobserve(e.target);
        }
      },
      // 위로는 무한히 넓혀, 목차로 건너뛴 카드도 이미 본 것으로 친다
      { rootMargin: "1000000px 0px -8% 0px" },
    );
    for (const el of cards) {
      el.dataset.dish = "wait";
      io.observe(el);
    }
    return () => {
      ahead.disconnect();
      io.disconnect();
      for (const el of cards) el.dataset.dish = "";
    };
  }, []);
  return null;
}
