import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { adminConfigured, whoami } from "@/lib/admin/auth";
import { listDrafts } from "@/lib/admin/drafts";
import { CUSTOM_EVENTS, loadDashboard, type Dashboard, type Row, type Section } from "@/lib/admin/dashboard";
import LoginForm from "./LoginForm";
import { Card, Empty, Missing, n, pct } from "./ui";
import { TrendSections, Summary } from "./Trends";
import { logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | Gourmevel", robots: { index: false, follow: false } };

const PERIODS = [7, 28, 90];
const LANG_LABEL: Record<string, string> = { ko: "한국어", en: "English", ja: "日本語", zh: "中文" };

const mins = (sec: number) => (sec >= 60 ? `${Math.floor(sec / 60)}분 ${Math.round(sec % 60)}초` : `${Math.round(sec)}초`);

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const who = await whoami();
  if (who === "contributor") redirect("/admin/submit");
  if (!who) return <LoginForm configured={adminConfigured()} />;
  const { d } = await searchParams;
  const days = PERIODS.includes(Number(d)) ? Number(d) : 28;
  const [data, drafts] = await Promise.all([loadDashboard(days), listDrafts().catch(() => [])]);
  const waiting = drafts.filter((d) => d.status === "new");

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 bg-paper/95 backdrop-blur border-b border-ink/10">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center gap-4">
          <Link href="/" className="font-display text-[20px]">Gourmevel</Link>
          <span className="kicker text-ink/45">Admin</span>
          <nav className="ml-auto flex items-center gap-1 text-[13px]">
            {PERIODS.map((p) => (
              <Link
                key={p}
                href={`/admin?d=${p}`}
                className={`px-3 py-1.5 rounded-full ${p === days ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"}`}
              >
                {p}일
              </Link>
            ))}
            <Link href="/admin/submit" className="ml-2 px-3 py-1.5 text-ink/60 hover:text-ink">
              초안{waiting.length > 0 && <span className="ml-1 text-green">{waiting.length}</span>}
            </Link>
            <form action={logout}>
              <button className="ml-3 text-ink/45 hover:text-ink">로그아웃</button>
            </form>
          </nav>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-6">
        {!data.cfg.ga && <Setup data={data} />}
        {waiting.length > 0 && (
          <Card title="들어온 초안" note="눌러서 보고, 블로그에 올리면 완료 표시">
            <ul className="divide-y divide-ink/10 text-[14px]">
              {waiting.map((d) => (
                <li key={d.id} className="py-2.5 flex items-baseline gap-4">
                  <Link href={`/admin/drafts/${d.id}`} className="flex-1 truncate hover:underline">
                    {d.title}
                  </Link>
                  <span className="text-[12px] text-ink/50">{d.contributor}</span>
                  <span className="text-[12px] text-ink/45 tabular-nums">사진 {d.photos.length}</span>
                  <span className="text-[12px] text-ink/45 tabular-nums">{d.createdAt.slice(0, 10)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Overview data={data} />
        <Summary data={data} />
        <div className="grid lg:grid-cols-3 gap-6">
          <Card title="일별 방문자" className="lg:col-span-2">
            <Daily s={data.daily} />
          </Card>
          <Card title="지금 접속 중" note="최근 30분">
            <Realtime s={data.realtime} />
          </Card>
        </div>
        <Card title="많이 본 글" note="한국어·번역판 합산 · 끝까지 읽은 비율">
          <Posts data={data} />
        </Card>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card title="언어판별 조회">
            <Langs data={data} />
          </Card>
          <Card title="나라">
            <Bars s={data.countries} />
          </Card>
          <Card title="유입 경로">
            <Sources data={data} />
          </Card>
          <Card title="기기">
            <Bars s={data.devices} label={(v) => ({ mobile: "모바일", desktop: "PC", tablet: "태블릿" })[v] ?? v} />
          </Card>
        </div>
        <Card title="버튼·행동 이벤트">
          <Events s={data.events} />
        </Card>
        <div className="grid lg:grid-cols-2 gap-6">
          <Card title="구글 검색어" note="Search Console · 2~3일 늦게 반영">
            <Queries s={data.queries} />
          </Card>
          <div className="space-y-6">
            <Card title="검색에서 많이 들어온 페이지">
              <GscPages s={data.gscPages} />
            </Card>
            <Card title="검색 나라">
              <GscCountries s={data.gscCountries} />
            </Card>
          </div>
        </div>
        <TrendSections data={data} />
        <Card title="번역 현황">
          <Translations data={data} />
        </Card>
      </main>
    </div>
  );
}

/* ---------- 틀 ---------- */


/* ---------- 섹션 ---------- */

function Setup({ data }: { data: Dashboard }) {
  const items = [
    ["어드민 비밀번호 (ADMIN_PASSWORD)", true],
    ["구글 계정 연결 (GOOGLE_OAUTH_JSON)", data.cfg.account],
    ["GA4 속성 번호 (GA_PROPERTY_ID)", data.cfg.ga],
  ] as const;
  return (
    <section className="border border-amber-300 bg-amber-50 rounded-xl p-5 text-[14px]">
      <p className="font-medium mb-3">구글 데이터 연결 준비</p>
      <ul className="space-y-1.5">
        {items.map(([label, ok]) => (
          <li key={label} className={ok ? "text-ink/50" : ""}>
            {ok ? "✓" : "○"} {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Overview({ data }: { data: Dashboard }) {
  const cur = data.kpi?.ok ? data.kpi.data[0]?.mets : undefined;
  const prev = data.kpiPrev?.ok ? data.kpiPrev.data[0]?.mets : undefined;
  const reads = data.events?.ok ? (data.events.data.find((r) => r.dims[0] === "read_complete")?.mets[0] ?? 0) : undefined;
  const items: { label: string; v?: number; p?: number; fmt?: (v: number) => string }[] = [
    { label: "방문자", v: cur?.[0], p: prev?.[0] },
    { label: "새 방문자", v: cur?.[4], p: prev?.[4] },
    { label: "페이지뷰", v: cur?.[1], p: prev?.[1] },
    { label: "평균 머문 시간", v: cur && cur[0] ? cur[3] / cur[0] : undefined, p: prev && prev[0] ? prev[3] / prev[0] : undefined, fmt: mins },
    { label: "글 끝까지 읽음", v: reads },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
      {items.map((it) => {
        const diff = it.v !== undefined && it.p ? (it.v - it.p) / it.p : undefined;
        return (
          <div key={it.label} className="bg-white/70 border border-ink/10 rounded-xl p-4 md:p-5">
            <p className="text-[12px] text-ink/50">{it.label}</p>
            <p className="text-[24px] md:text-[28px] mt-1 tabular-nums">{it.v === undefined ? "–" : (it.fmt ?? n)(it.v)}</p>
            {diff !== undefined && (
              <p className={`text-[12px] tabular-nums ${diff >= 0 ? "text-green" : "text-red-700"}`}>
                {diff >= 0 ? "▲" : "▼"} {pct(Math.abs(diff))} <span className="text-ink/40">이전 {data.days}일 대비</span>
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Daily({ s }: { s: Section<Row[]> | null }) {
  return (
    <Missing s={s}>
      {(rows) => {
        if (!rows.length) return <Empty />;
        const max = Math.max(...rows.map((r) => r.mets[0]), 1);
        const W = 100 / rows.length;
        return (
          <div>
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="w-full h-44">
              {rows.map((r, i) => {
                const h = (r.mets[0] / max) * 38;
                return (
                  <rect key={r.dims[0]} x={i * W + W * 0.15} y={40 - h} width={W * 0.7} height={h} className="fill-green/80">
                    <title>{`${r.dims[0].slice(4, 6)}/${r.dims[0].slice(6)} · 방문자 ${n(r.mets[0])} · 페이지뷰 ${n(r.mets[1])}`}</title>
                  </rect>
                );
              })}
            </svg>
            <div className="flex justify-between text-[11px] text-ink/40 mt-1 tabular-nums">
              <span>{`${rows[0].dims[0].slice(4, 6)}/${rows[0].dims[0].slice(6)}`}</span>
              <span>최대 {n(max)}명</span>
              <span>{`${rows.at(-1)!.dims[0].slice(4, 6)}/${rows.at(-1)!.dims[0].slice(6)}`}</span>
            </div>
          </div>
        );
      }}
    </Missing>
  );
}

function Realtime({ s }: { s: Section<Row[]> | null }) {
  return (
    <Missing s={s}>
      {(rows) => {
        const total = rows.reduce((a, r) => a + r.mets[0], 0);
        return (
          <div>
            <p className="text-[44px] leading-none tabular-nums">{n(total)}</p>
            <p className="text-[12px] text-ink/45 mt-2 mb-4">명</p>
            <ul className="space-y-1 text-[13px]">
              {rows.slice(0, 6).map((r) => (
                <li key={r.dims[0]} className="flex justify-between">
                  <span>{r.dims[0]}</span>
                  <span className="tabular-nums text-ink/60">{n(r.mets[0])}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      }}
    </Missing>
  );
}

function Posts({ data }: { data: Dashboard }) {
  return (
    <Missing s={data.posts}>
      {({ list, other }) =>
        !list.length && !other.length ? (
          <Empty />
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-[13px] min-w-[640px]">
              <thead className="text-ink/45 text-left">
                <tr>
                  <th className="font-normal px-2 pb-2 w-8">#</th>
                  <th className="font-normal px-2 pb-2">글</th>
                  <th className="font-normal px-2 pb-2 text-right">조회</th>
                  <th className="font-normal px-2 pb-2 text-right">방문자</th>
                  <th className="font-normal px-2 pb-2 text-right">끝까지</th>
                  <th className="font-normal px-2 pb-2">언어</th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, 20).map((p, i) => (
                  <tr key={p.id} className="border-t border-ink/5">
                    <td className="px-2 py-2 text-ink/40 tabular-nums">{i + 1}</td>
                    <td className="px-2 py-2">
                      <a href={`/reviews/${p.id}`} target="_blank" className="hover:underline">
                        {p.title}
                      </a>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{n(p.views)}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-ink/60">{n(p.users)}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-ink/60">{p.users ? pct(Math.min(1, p.reads / p.users)) : "–"}</td>
                    <td className="px-2 py-2 text-ink/50 whitespace-nowrap">
                      {Object.entries(p.byLang)
                        .sort((a, b) => b[1] - a[1])
                        .map(([l, v]) => `${l} ${n(v)}`)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {other.length > 0 && (
              <div className="mt-5 px-2">
                <p className="text-[12px] text-ink/45 mb-2">그 밖의 페이지</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                  {other.map((r) => (
                    <span key={r.dims[0]}>
                      {r.dims[0]} <span className="text-ink/45 tabular-nums">{n(r.mets[0])}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      }
    </Missing>
  );
}

function BarList({ items }: { items: { label: string; value: number; hint?: string }[] }) {
  if (!items.length) return <Empty />;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-2.5 text-[13px]">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex justify-between gap-3">
            <span className="truncate">
              {it.label}
              {it.hint && <span className="ml-1.5 text-[11px] text-green">{it.hint}</span>}
            </span>
            <span className="tabular-nums text-ink/60">{n(it.value)}</span>
          </div>
          <div className="h-1 mt-1 bg-ink/5 rounded">
            <div className="h-1 bg-green/70 rounded" style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Bars({ s, label = (v: string) => v }: { s: Section<Row[]> | null; label?: (v: string) => string }) {
  return <Missing s={s}>{(rows) => <BarList items={rows.slice(0, 8).map((r) => ({ label: label(r.dims[0]), value: r.mets[0] }))} />}</Missing>;
}

function Langs({ data }: { data: Dashboard }) {
  return (
    <Missing s={data.posts}>
      {({ langs }) => (
        <BarList
          items={Object.entries(langs)
            .filter(([, v]) => v > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([l, v]) => ({ label: LANG_LABEL[l] ?? l, value: v }))}
        />
      )}
    </Missing>
  );
}

function Sources({ data }: { data: Dashboard }) {
  const AI = /chatgpt|openai|perplexity|claude|gemini|bard|copilot|you\.com|phind/i;
  return (
    <Missing s={data.sources}>
      {(rows) => (
        <BarList
          items={rows.slice(0, 8).map((r) => ({
            label: r.dims[0] === "(direct)" ? "직접 접속" : r.dims[0],
            value: r.mets[0],
            hint: AI.test(r.dims[0]) ? "AI" : undefined,
          }))}
        />
      )}
    </Missing>
  );
}

function Events({ s }: { s: Section<Row[]> | null }) {
  return (
    <Missing s={s}>
      {(rows) => {
        const map = new Map(rows.map((r) => [r.dims[0], r.mets[0]]));
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(CUSTOM_EVENTS).map(([k, label]) => (
              <div key={k} className="border border-ink/10 rounded-lg px-4 py-3">
                <p className="text-[12px] text-ink/50">{label}</p>
                <p className="text-[22px] tabular-nums mt-0.5">{n(map.get(k) ?? 0)}</p>
              </div>
            ))}
          </div>
        );
      }}
    </Missing>
  );
}

function Queries({ s }: { s: Section<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[]> | null }) {
  return (
    <Missing s={s}>
      {(rows) =>
        !rows.length ? (
          <Empty />
        ) : (
          <table className="w-full text-[13px]">
            <thead className="text-ink/45 text-left">
              <tr>
                <th className="font-normal pb-2">검색어</th>
                <th className="font-normal pb-2 text-right">클릭</th>
                <th className="font-normal pb-2 text-right">노출</th>
                <th className="font-normal pb-2 text-right">순위</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.keys[0]} className="border-t border-ink/5">
                  <td className="py-1.5 pr-3">{r.keys[0]}</td>
                  <td className="py-1.5 text-right tabular-nums">{n(r.clicks)}</td>
                  <td className="py-1.5 text-right tabular-nums text-ink/60">{n(r.impressions)}</td>
                  <td className="py-1.5 text-right tabular-nums text-ink/60">{r.position.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }
    </Missing>
  );
}

function GscPages({ s }: { s: Section<{ keys: string[]; clicks: number; impressions: number }[]> | null }) {
  return (
    <Missing s={s}>
      {(rows) => (
        <BarList
          items={rows.map((r) => ({
            label: r.keys[0].replace(/^https?:\/\/(www\.)?gourmevel\.com/, "") || "/",
            value: r.impressions,
            hint: r.clicks ? `클릭 ${n(r.clicks)}` : undefined,
          }))}
        />
      )}
    </Missing>
  );
}

function GscCountries({ s }: { s: Section<{ keys: string[]; impressions: number }[]> | null }) {
  return <Missing s={s}>{(rows) => <BarList items={rows.map((r) => ({ label: r.keys[0].toUpperCase(), value: r.impressions }))} />}</Missing>;
}

function Translations({ data }: { data: Dashboard }) {
  const t = data.translated;
  return (
    <div className="grid grid-cols-3 gap-3 text-[13px]">
      {(["en", "ja", "zh"] as const).map((l) => (
        <div key={l} className="border border-ink/10 rounded-lg px-4 py-3">
          <p className="text-ink/50">{LANG_LABEL[l]}</p>
          <p className="text-[22px] tabular-nums mt-0.5">
            {t[l]}
            <span className="text-[13px] text-ink/40"> / {t.total || "–"}</span>
          </p>
          {t.total > t[l] && <p className="text-[12px] text-amber-700 mt-1">번역 안 된 글 {t.total - t[l]}개</p>}
        </div>
      ))}
    </div>
  );
}
