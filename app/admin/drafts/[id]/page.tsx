import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { whoami } from "@/lib/admin/auth";
import { categoryLabel, getDraft } from "@/lib/admin/drafts";
import { TEMPLATES } from "@/lib/admin/template";
import AdminNav from "../../AdminNav";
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

  const tpl = TEMPLATES[d.kind ?? "restaurant"];
  const info = tpl.info.filter((f) => d.info?.[f.key]).map((f) => [f.label, d.info[f.key]] as const);
  const base0 = d.title.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40) || "photo";
  const base = base0;
  // 내려받을 때 파일 이름: 제목_01.jpg … (글 순서)
  const names = new Map(d.photos.map((p, i) => [p.path, `${base}_${String(i + 1).padStart(2, "0")}.${p.path.split(".").pop()}`]));

  return (
    <div className="min-h-screen bg-paper text-ink">
      <AdminNav who="admin" active="drafts" />

      <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-10">
        <div>
          <Link href="/admin/submit" className="text-[13px] text-ink/50 hover:text-ink">
            ← 초안 목록
          </Link>
          <p className="kicker text-green mt-6">
            {categoryLabel(d.category)} · {d.contributor}
            {d.status === "done" && <span className="ml-2 text-ink/45">· 완료</span>}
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
            <p className="text-[12px] text-amber-800 mb-1.5">메모</p>
            <p className="text-[14px] whitespace-pre-wrap leading-relaxed">{d.note}</p>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[15px] font-medium">본문</h2>
            <div className="flex gap-2">
              <CopyButton text={d.text} label="전체 복사" />
            </div>
          </div>
          {d.blocks?.length ? (
            <article className="bg-white/70 border border-ink/10 rounded-2xl px-6 md:px-12 py-10 max-w-[860px]">
              {info.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[14px] pb-8 mb-8 border-b border-ink/10">
                  {info.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-ink/45">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {d.blocks.map((blk, i) => {
                const empty = !blk.text.trim() && !blk.photos.length && !(blk.key === "dish" && blk.title);
                if (empty) return null;
                const firstDish = blk.key === "dish" && d.blocks[i - 1]?.key !== "dish";
                return (
                  <div key={i} className={blk.key === "dish" ? "mt-8" : "mt-12 first:mt-0"}>
                    {firstDish && <h3 className="text-[20px] font-medium mb-6">맛 리뷰</h3>}
                    {blk.key !== "dish" && blk.key !== "intro" && <h3 className="text-[20px] font-medium mb-4">{blk.title}</h3>}
                    {blk.photos.length > 0 && (
                      <div className={`grid gap-2.5 mb-3 ${blk.photos.length > 1 ? "grid-cols-2 md:grid-cols-3" : "max-w-[560px]"}`}>
                        {blk.photos.map((p) => (
                          <Photo key={p.path} path={p.path} name={names.get(p.path)!} />
                        ))}
                      </div>
                    )}
                    {blk.key === "dish" && (blk.title || blk.tag) && (
                      <p className="text-[16px] font-medium">
                        {blk.tag && <span className="mr-2 align-middle inline-block px-2 py-0.5 rounded-full border border-ink/15 text-[11px] font-normal text-ink/55">{blk.tag}</span>}
                        {blk.title}
                      </p>
                    )}
                    {blk.text.trim() && <p className="text-[15.5px] leading-[1.9] whitespace-pre-wrap break-keep mt-1">{blk.text}</p>}
                  </div>
                );
              })}
            </article>
          ) : (
            <div className="bg-white/70 border border-ink/10 rounded-xl p-6 text-[15px] leading-[1.9] whitespace-pre-wrap break-keep">
              {d.text.trim() || <span className="text-ink/40">본문 없음</span>}
            </div>
          )}
        </section>

        {!d.blocks?.length && d.photos.length > 0 && (
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {d.photos.map((p) => (
              <Photo key={p.path} path={p.path} name={names.get(p.path)!} />
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

function Photo({ path, name }: { path: string; name: string }) {
  return (
    <figure className="group relative rounded-lg overflow-hidden bg-ink/5">
      <a href={photoUrl(path)} target="_blank">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(path)} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover" />
      </a>
      <a
        href={photoUrl(path, name)}
        className="absolute right-2 bottom-2 px-2.5 py-1 rounded-full bg-paper/90 text-[11px] shadow opacity-0 group-hover:opacity-100 transition-opacity"
      >
        내려받기
      </a>
    </figure>
  );
}
