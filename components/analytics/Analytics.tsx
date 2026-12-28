"use client";

// 구글 애널리틱스(GA4): 방문·페이지뷰는 GA가 자동으로 세고,
// 버튼 클릭 같은 이벤트는 data-ga="이벤트이름" 이 붙은 요소를 누를 때 보낸다.
//   <a data-ga="map_click" data-ga-type="naver">…</a>  →  gtag("event", "map_click", { type: "naver" })
// 실제 사이트(gourmevel.com)에서만 켜진다. 개발·미리보기 주소에서는 아무것도 보내지 않는다.

import Script from "next/script";
import { useEffect } from "react";

export const GA_ID = "G-XL52DY4R0Y";
const LIVE_HOST = "gourmevel.com";
// 실제 사이트이고, 어드민 화면이 아니고, 대표님 브라우저(어드민 로그인 기록)가 아닐 때만 집계
const live = () =>
  location.hostname === LIVE_HOST && !location.pathname.startsWith("/admin") && !/(?:^|; )gv_owner=1/.test(document.cookie);

type Gtag = (...args: unknown[]) => void;
const gtag = (): Gtag | undefined => (window as unknown as { gtag?: Gtag }).gtag;

/** 코드에서 직접 이벤트를 보낼 때 */
export function track(name: string, params: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined" || !live()) return;
  gtag()?.("event", name, params);
}

export default function Analytics() {
  useEffect(() => {
    if (!live()) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-ga]");
      if (!el) return;
      const params: Record<string, string> = {};
      for (const [k, v] of Object.entries(el.dataset)) {
        // data-ga-post-id → post_id
        if (k.startsWith("ga") && k !== "ga" && v) {
          params[k.slice(2).replace(/^[A-Z]/, (c) => c.toLowerCase()).replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)] = v;
        }
      }
      track(el.dataset.ga!, params);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`if (location.hostname === "${LIVE_HOST}" && !location.pathname.startsWith("/admin") && !/(?:^|; )gv_owner=1/.test(document.cookie)) {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', '${GA_ID}', { anonymize_ip: true });
}`}
      </Script>
    </>
  );
}
