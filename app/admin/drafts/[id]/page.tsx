import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { whoami } from "@/lib/admin/auth";
import { categoryLabel, getDraft } from "@/lib/admin/drafts";
import { CopyButton, StatusControls } from "./Controls";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "초안 | Gourmevel", robots: { index: false, follow: false } };

const photoUrl = (path: string, download?: string) =>
  `/api/admin/photo?p=${encodeURIComponent(path)}${download ? `&download=${encodeURIComponent(download)}` : ""}`;

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await whoami();
  if (who !== "admin") redirect(who ? "/admin/submit" : "/admin");
  const { id } = await params;
  const d = await getDraft(id);
  if (!d) notFound();

  const base = d.title.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40) || "photo";
  // 블로그 쓸 때 붙여넣기 좋게: 본문 → 사진 순서대로 사진 설명
  const all = [
    `${d.title}${d.location ? ` (${d.location})` : ""}`,
    d.visitedAt ? `방문일: ${d.visitedAt}` : "",
    "",
    d.text.trim(),
    "",
    ...d.photos.map((p, i) => (p.caption.trim() ? `[사진 ${i + 1}] ${p.caption.trim()}` : "")).filter(Boolean),
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 h-16 flex items-center gap-4 text-[13px]">
          <Link href="/admin" className="font-display text-[20px]">
            Gourmevel
          </Link>
          <Link href="/admin/submit" className="text-ink/60 hover:text-ink">
            ← 초안 목록
          </Link>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-5 md:px-8 py-10 space-y-10">
        <div>
          <p className="kicker text-green">
            {categoryLabel(d.category)} · {d.contributor}
            {d.status === "done" && <span className="ml-2 text-ink/45">· 블로그에 올라감</span>}
          </p>
          <h1 className="font-display text-[30px] md:text-[40px] mt-2">{d.title}</h1>
          <p className="text-[14px] text-ink/55 mt-2">
            {[d.location, d.visitedAt && `방문 ${d.visitedAt}`, `보낸 날 ${d.createdAt.slice(0, 10)}`].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-6">
            <StatusControls id={d.id} done={d.status === "done"} />
          </div>
        </div>

        {d.note.trim() && (
          <section className="border border-amber-300 bg-amber-50 rounded-xl p-5">
            <p className="text-[12px] text-amber-800 mb-1.5">고메블에게 메모</p>
            <p className="text-[14px] whitespace-pre-wrap leading-relaxed">{d.note}</p>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[15px] font-medium">글 초안</h2>
            <div className="flex gap-2">
              <CopyButton text={d.text} label="본문 복사" />
              <CopyButton text={all} label="본문+사진 설명 전체 복사" />
            </div>
          </div>
          <div className="bg-white/70 border border-ink/10 rounded-xl p-6 text-[15px] leading-[1.9] whitespace-pre-wrap break-keep">
            {d.text.trim() || <span className="text-ink/40">(글 없음)</span>}
          </div>
        </section>

        <section>
          <h2 className="text-[15px] font-medium mb-3">사진 {d.photos.length}장</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {d.photos.map((p, i) => {
              const name = `${base}_${String(i + 1).padStart(2, "0")}.${p.path.split(".").pop()}`;
              return (
                <li key={p.path} className="bg-white/70 border border-ink/10 rounded-xl overflow-hidden">
                  <a href={photoUrl(p.path)} target="_blank">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(p.path)} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover bg-ink/5" />
                  </a>
                  <div className="p-3.5">
                    <div className="flex items-center justify-between text-[12px] text-ink/50">
                      <span>{i === 0 ? "1 · 대표 사진" : i + 1}</span>
                      <a href={photoUrl(p.path, name)} className="hover:text-ink u-line">
                        내려받기
                      </a>
                    </div>
                    {p.caption.trim() && <p className="text-[14px] mt-2 whitespace-pre-wrap leading-relaxed">{p.caption}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    </div>
  );
}
