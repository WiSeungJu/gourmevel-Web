"use client";

import { MotionConfig } from "framer-motion";

/** 페이지가 바뀔 때 서서히 나타난다. 효과는 globals.css 의 .page-in (HTML 에 투명 상태를 남기지 않으려고 CSS 로) */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="page-in">{children}</div>
    </MotionConfig>
  );
}
