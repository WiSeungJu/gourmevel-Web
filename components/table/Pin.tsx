"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * 스크롤하는 동안 화면에 잠시 붙어 있는 구간. 스크롤을 가로채지 않는다 (position: sticky)
 * hold: 붙어 있는 동안 굴려야 하는 거리(화면 높이의 배수). 화면보다 긴 내용은 끝까지 읽은 자리에서 붙는다
 */
export default function Pin({ children, hold }: { children: ReactNode; hold: number }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const place = () => {
      el.style.top = `${Math.min(0, window.innerHeight - el.offsetHeight)}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);
  return (
    <div className="pin" style={{ "--hold": hold } as CSSProperties}>
      <div ref={stage} className="pin-stage">{children}</div>
    </div>
  );
}
