import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { contributorName, whoami } from "@/lib/admin/auth";
import { CATEGORIES, blobConfigured, listDrafts } from "@/lib/admin/drafts";
import { logout } from "../actions";
import SubmitForm from "./SubmitForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "초안 보내기 | Gourmevel", robots: { index: false, follow: false } };

const STATUS = { new: "검토 중", done: "블로그에 올라감" } as const;

export default async function SubmitPage() {
  const who = await whoami();
  if (!who) redirect("/admin");
  const name = who === "contributor" ? contributorName() : "Gourmevel";
  const mine = await listDrafts(who === "contributor" ? name : undefined).catch(() => []);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10">
        <div className="max-w-[880px] mx-auto px-5 md:px-8 h-16 flex items-center gap-4">
          <span className="font-display text-[20px]">Gourmevel</span>
          <span className="kicker text-ink/45">{who === "admin" ? "Admin" : "Contributor"}</span>
          <nav className="ml-auto flex items-center gap-4 text-[13px]">
            {who === "admin" && (
              <Link href="/admin" className="text-ink/60 hover:text-ink">
                대시보드
              </Link>
            )}
            <form action={logout}>
              <button className="text-ink/45 hover:text-ink">로그아웃</button>
            </form>
          </nav>
        </div>
      </header>

      <main className="max-w-[880px] mx-auto px-5 md:px-8 py-10 md:py-14">
        <h1 className="font-display text-[30px] md:text-[38px]">초안 보내기</h1>
        <p className="text-[14px] text-ink/60 mt-2 leading-relaxed break-keep">
          {name}님, 다녀온 곳의 사진과 글을 편하게 적어 보내주세요. 받은 초안은 고메블이 다듬어서 함께 올려요. 보낸
          초안과 사진은 비공개로 보관돼서 고메블만 볼 수 있어요.
        </p>

        {blobConfigured() ? (
          <SubmitForm categories={CATEGORIES} />
        ) : (
          <p className="mt-10 border border-amber-300 bg-amber-50 rounded-xl p-5 text-[14px]">
            사진 저장소가 아직 연결되지 않았어요. 대표님이 연결하면 바로 쓸 수 있어요.
          </p>
        )}

        <section className="mt-16">
          <h2 className="text-[15px] font-medium mb-4">{who === "admin" ? "들어온 초안" : "보낸 초안"}</h2>
          {mine.length ? (
            <ul className="divide-y divide-ink/10 border-y border-ink/10 text-[14px]">
              {mine.map((d) => (
                <li key={d.id} className="py-3 flex items-baseline gap-4">
                  {who === "admin" ? (
                    <Link href={`/admin/drafts/${d.id}`} className="flex-1 truncate hover:underline">
                      {d.title}
                    </Link>
                  ) : (
                    <span className="flex-1 truncate">{d.title}</span>
                  )}
                  {who === "admin" && <span className="text-ink/45 text-[12px]">{d.contributor}</span>}
                  <span className="text-ink/45 text-[12px] tabular-nums">사진 {d.photos.length}</span>
                  <span className="text-ink/45 text-[12px] tabular-nums">{d.createdAt.slice(0, 10)}</span>
                  <span className={`text-[12px] ${d.status === "new" ? "text-amber-700" : "text-green"}`}>{STATUS[d.status]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-ink/40">아직 보낸 초안이 없어요</p>
          )}
        </section>
      </main>
    </div>
  );
}
