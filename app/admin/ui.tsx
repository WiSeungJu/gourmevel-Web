// 어드민 화면 공통 틀
import type { Section } from "@/lib/admin/dashboard";

export const n = (v: number) => Math.round(v).toLocaleString("ko-KR");
export const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export function Card({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`bg-white/70 border border-ink/10 rounded-xl p-5 md:p-6 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h2 className="text-[15px] font-medium">{title}</h2>
        {note && <p className="text-[12px] text-ink/45">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export function Missing<T>({ s, children }: { s: Section<T> | null; children: (d: T) => React.ReactNode }) {
  if (!s) return <p className="text-[13px] text-ink/40">구글 연결 후 표시됩니다</p>;
  if (!s.ok) return <p className="text-[13px] text-red-700 break-words">불러오지 못했어요: {s.error}</p>;
  return <>{children(s.data)}</>;
}

export const Empty = () => <p className="text-[13px] text-ink/40">아직 데이터가 없어요</p>;
