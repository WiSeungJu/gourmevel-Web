"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { markMoved, markPop, savedScroll, saveScroll, settlePop } from "@/lib/backNav";

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const pathRef = useRef(pathname);
  const firstRef = useRef(true);

  useLayoutEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  // 페이지마다 보던 위치를 기억해 두고, 뒤로/앞으로 이동인지 표시한다
  useEffect(() => {
    const onScroll = () => {
      // 주소가 먼저 바뀌고 화면은 아직인 순간의 스크롤은 기록하지 않는다
      if (window.location.pathname === pathRef.current) saveScroll(pathRef.current, window.scrollY);
    };
    const onPop = () => {
      if (window.location.pathname !== pathRef.current) markPop(window.location.pathname);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop, { capture: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop, { capture: true });
    };
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08,
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;
    // 목차 등에서 부드럽게 이동할 때 사용
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      lenisRef.current = null;
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);

  // 새 페이지는 최상단에서 시작하고, 뒤로/앞으로 온 페이지는 보던 위치로
  useEffect(() => {
    const popped = settlePop(pathname);
    if (firstRef.current) firstRef.current = false;
    else markMoved();
    const top = (popped && savedScroll(pathname)) || 0;
    if (lenisRef.current) {
      // immediate: true를 주어 부드러운 스크롤 없이 즉시 이동 (페이지 전환 느낌)
      // 이전 페이지 높이로 잘리지 않게 다시 잰다
      lenisRef.current.resize();
      lenisRef.current.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo(0, top);
    }
  }, [pathname]);

  return null;
}
