"use client";

// 글 끝(다른 리뷰 보기 버튼 줄)까지 내려오면 "read_complete" 이벤트를 한 번 보낸다.
import { useEffect, useRef } from "react";
import { track } from "@/components/analytics/Analytics";

export default function ReadComplete({ postId, lang, title }: { postId: string; lang: string; title: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      track("read_complete", { post_id: postId, lang, post_title: title });
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [postId, lang, title]);
  return <span ref={ref} aria-hidden className="block h-px" />;
}
