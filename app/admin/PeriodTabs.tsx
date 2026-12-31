"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** 기간 버튼: 다른 기간을 미리 받아 두고, 누르면 바로 반응한다 */
export default function PeriodTabs({ periods, days }: { periods: number[]; days: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, select] = useOptimistic(days);
  return (
    <div
      data-pending={pending || undefined}
      className="flex items-center gap-1 text-[13px] bg-white/70 border border-ink/10 rounded-full p-1"
    >
      {periods.map((p) => (
        <Link
          key={p}
          href={`/admin?d=${p}`}
          prefetch
          scroll={false}
          aria-current={p === selected ? "page" : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            start(() => {
              select(p);
              router.push(`/admin?d=${p}`, { scroll: false });
            });
          }}
          className={`px-4 py-1.5 rounded-full ${p === selected ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"}`}
        >
          {p}일
        </Link>
      ))}
    </div>
  );
}
