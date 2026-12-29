// 어드민 위쪽 바: 로고 · [대시보드 | 초안] 탭 · 로그아웃
import Link from "next/link";
import { logout } from "./actions";

export default function AdminNav({
  who,
  active,
  waiting = 0,
}: {
  who: "admin" | "contributor";
  active: "dashboard" | "drafts";
  waiting?: number;
}) {
  const tabs = [
    { key: "dashboard", label: "대시보드", href: "/admin" },
    { key: "drafts", label: who === "admin" ? "초안" : "초안 보내기", href: "/admin/submit", count: waiting },
  ] as const;
  return (
    <header className="sticky top-0 z-20 bg-paper/95 backdrop-blur border-b border-ink/10">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-14 md:h-16 flex items-stretch gap-6 md:gap-10">
        <Link href="/" className="self-center font-display text-[19px] md:text-[20px]">
          Gourmevel
        </Link>
        <nav className="flex items-stretch gap-6 md:gap-8 text-[14px] md:text-[15px]">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              aria-current={active === t.key ? "page" : undefined}
              className={`flex items-center gap-1.5 border-b-2 -mb-px transition-colors ${
                active === t.key ? "border-ink text-ink font-medium" : "border-transparent text-ink/50 hover:text-ink"
              }`}
            >
              {t.label}
              {"count" in t && t.count > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-green text-paper text-[11px] leading-5 text-center tabular-nums">
                  {t.count}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <form action={logout} className="ml-auto self-center">
          <button className="text-[13px] text-ink/45 hover:text-ink">로그아웃</button>
        </form>
      </div>
    </header>
  );
}
