import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { contributorName, whoami } from "@/lib/admin/auth";
import { blobConfigured, categoryLabel, listDrafts, type Draft } from "@/lib/admin/drafts";
import AdminNav from "../AdminNav";
import SubmitForm from "./SubmitForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "초안 | Gourmevel", robots: { index: false, follow: false } };

const STATUS = { new: "검토 중", done: "완료" } as const;

export default async function DraftsTab({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const who = await whoami();
  if (!who) redirect("/admin");
  const admin = who === "admin";
  const name = admin ? "Gourmevel" : contributorName();
  const drafts = await listDrafts(admin ? undefined : name).catch(() => [] as Draft[]);
  const waiting = drafts.filter((d) => d.status === "new");

  // 대표: 받은 초안이 기본 · 우석님: 새 초안이 기본
  const { v } = await searchParams;
  const views = admin
    ? ([
        { key: "list", label: "받은 초안", count: drafts.length },
        { key: "new", label: "새 초안" },
      ] as const)
    : ([
        { key: "new", label: "새 초안" },
        { key: "list", label: "보낸 초안", count: drafts.length },
      ] as const);
  const view = views.some((x) => x.key === v) ? v : views[0].key;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <AdminNav who={who} active="drafts" waiting={admin ? waiting.length : 0} />

      <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 min-h-[42px]">
          <h1 className="font-display text-[26px] md:text-[30px]">{admin ? "초안" : "초안 보내기"}</h1>
          <div className="flex items-center gap-1 text-[13px] bg-white/70 border border-ink/10 rounded-full p-1">
            {views.map((x) => (
              <Link
                key={x.key}
                href={`/admin/submit?v=${x.key}`}
                className={`px-4 py-1.5 rounded-full ${view === x.key ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"}`}
              >
                {x.label}
                {"count" in x && x.count > 0 && <span className="ml-1.5 tabular-nums opacity-60">{x.count}</span>}
              </Link>
            ))}
          </div>
        </div>

        {view === "new" ? (
          blobConfigured() ? (
            <SubmitForm />
          ) : (
            <p className="mt-8 border border-amber-300 bg-amber-50 rounded-xl p-5 text-[14px]">사진 저장소 미연결</p>
          )
        ) : (
          <DraftList drafts={drafts} admin={admin} />
        )}
      </main>
    </div>
  );
}

function DraftList({ drafts, admin = false }: { drafts: Draft[]; admin?: boolean }) {
  if (!drafts.length)
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-ink/15 py-24 text-center text-[14px] text-ink/40">초안 없음</div>
    );
  return (
    <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {drafts.map((d) => {
        const cover = d.photos[0]?.path;
        const inner = (
          <>
            <div className="aspect-[4/3] bg-ink/5 overflow-hidden">
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/admin/photo?p=${encodeURIComponent(cover)}`} alt="" loading="lazy" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-ink/50">
                  {categoryLabel(d.category)}
                  {admin && ` · ${d.contributor}`}
                </span>
                <span className={d.status === "new" ? "text-amber-700" : "text-green"}>{STATUS[d.status]}</span>
              </div>
              <p className="text-[16px] mt-1.5 truncate">{d.title}</p>
              <p className="text-[12px] text-ink/45 mt-1 tabular-nums">
                사진 {d.photos.length}장 · {d.createdAt.slice(0, 10)}
              </p>
            </div>
          </>
        );
        return (
          <li key={d.id} className={`bg-white/70 border rounded-xl overflow-hidden ${d.status === "new" ? "border-ink/20" : "border-ink/10 opacity-70"}`}>
            {admin ? (
              <Link href={`/admin/drafts/${d.id}`} className="block hover:bg-white">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ul>
  );
}
