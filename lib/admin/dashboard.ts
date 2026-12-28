// 어드민 대시보드에 보여줄 숫자 모으기. 섹션마다 따로 가져와서, 하나가 실패해도 나머지는 보인다.
import "server-only";
import { ga, gaRealtime, gsc, googleConfigured, type Row, type GscRow } from "@/lib/admin/google";
import { fetchAllNaverPosts, naverPostHref } from "@/sanity/lib/naver";
import index from "@/content/i18n/index.json";

export type Section<T> = { ok: true; data: T } | { ok: false; error: string };

async function safe<T>(f: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await f() };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const iso = (daysAgo: number) => new Date(Date.now() + 9 * 3600e3 - daysAgo * 86400e3).toISOString().slice(0, 10);

/** 사이트에서 직접 넣은 이벤트 */
export const CUSTOM_EVENTS: Record<string, string> = {
  read_complete: "글 끝까지 읽음",
  post_click: "목록에서 글 클릭",
  lang_switch: "언어 전환",
  toc_click: "목차 클릭",
  toc_open: "폰 목차 열기",
  map_click: "지도 클릭",
  booking_click: "예약 클릭",
  blog_click: "블로그로 이동",
};

const AI_SOURCE = /chatgpt|openai|perplexity|claude|gemini|bard|copilot|you\.com|phind/i;

export type PostStat = { id: string; title: string; views: number; users: number; reads: number; byLang: Record<string, number> };

export async function loadDashboard(days: number) {
  const cfg = googleConfigured();
  const start = `${days}daysAgo`;
  const prevStart = `${days * 2}daysAgo`;
  const prevEnd = `${days + 1}daysAgo`;

  const titles = safe(async () => {
    const posts = await fetchAllNaverPosts();
    return Object.fromEntries(
      posts
        .map((p) => [naverPostHref(p), p.title] as const)
        .filter(([h]) => h.startsWith("/reviews/"))
        .map(([h, t]) => [h.slice(9), t]),
    ) as Record<string, string>;
  });

  const KPI = ["activeUsers", "screenPageViews", "sessions", "userEngagementDuration", "newUsers"];

  const [kpi, kpiPrev, daily, pages, reads, countries, sources, devices, events, realtime, postTitles] =
    await Promise.all([
      cfg.ga ? safe(() => ga({ metrics: KPI, start })) : null,
      cfg.ga ? safe(() => ga({ metrics: KPI, start: prevStart, end: prevEnd })) : null,
      cfg.ga ? safe(() => ga({ dimensions: ["date"], metrics: ["activeUsers", "screenPageViews"], start, limit: 400 })) : null,
      cfg.ga
        ? safe(() => ga({ dimensions: ["pagePath"], metrics: ["screenPageViews", "activeUsers"], start, limit: 500, orderBy: "screenPageViews" }))
        : null,
      cfg.ga ? safe(() => ga({ dimensions: ["pagePath"], metrics: ["eventCount"], start, eventName: "read_complete", limit: 500 })) : null,
      cfg.ga ? safe(() => ga({ dimensions: ["country"], metrics: ["activeUsers"], start, orderBy: "activeUsers", limit: 15 })) : null,
      cfg.ga ? safe(() => ga({ dimensions: ["sessionSource"], metrics: ["sessions"], start, orderBy: "sessions", limit: 20 })) : null,
      cfg.ga ? safe(() => ga({ dimensions: ["deviceCategory"], metrics: ["activeUsers"], start, orderBy: "activeUsers" })) : null,
      cfg.ga
        ? safe(() => ga({ dimensions: ["eventName"], metrics: ["eventCount"], start, eventNames: Object.keys(CUSTOM_EVENTS) }))
        : null,
      cfg.ga ? safe(gaRealtime) : null,
      titles,
    ]);

  // 글별로 묶기: /reviews/123, /en/reviews/123 … → 같은 글
  const posts: Section<{ list: PostStat[]; langs: Record<string, number>; other: Row[] }> | null =
    pages && pages.ok
      ? {
          ok: true,
          data: (() => {
            const t = postTitles.ok ? postTitles.data : {};
            const readMap = new Map<string, number>();
            if (reads?.ok) for (const r of reads.data) readMap.set(r.dims[0], r.mets[0]);
            const by = new Map<string, PostStat>();
            const langs: Record<string, number> = { ko: 0, en: 0, ja: 0, zh: 0 };
            const other: Row[] = [];
            for (const r of pages.data) {
              const m = r.dims[0].match(/^\/(?:(en|ja|zh)\/)?reviews\/(\d+)/);
              if (!m) {
                other.push(r);
                continue;
              }
              const lang = m[1] ?? "ko";
              const id = m[2];
              const s = by.get(id) ?? { id, title: t[id] ?? id, views: 0, users: 0, reads: 0, byLang: {} };
              s.views += r.mets[0];
              s.users += r.mets[1];
              s.reads += readMap.get(r.dims[0]) ?? 0;
              s.byLang[lang] = (s.byLang[lang] ?? 0) + r.mets[0];
              langs[lang] += r.mets[0];
              by.set(id, s);
            }
            return { list: [...by.values()].sort((a, b) => b.views - a.views), langs, other: other.slice(0, 12) };
          })(),
        }
      : pages && !pages.ok
        ? pages
        : null;

  const aiSources =
    sources && sources.ok ? sources.data.filter((r) => AI_SOURCE.test(r.dims[0])) : [];

  // Search Console (데이터가 2~3일 늦게 들어온다)
  const gEnd = iso(1);
  const gStart = iso(days);
  const [queries, gscPages, gscCountries, gscDaily] = cfg.gsc
    ? await Promise.all([
        safe(() => gsc(["query"], gStart, gEnd, 30)),
        safe(() => gsc(["page"], gStart, gEnd, 15)),
        safe(() => gsc(["country"], gStart, gEnd, 10)),
        safe(() => gsc(["date"], gStart, gEnd, 400)),
      ])
    : [null, null, null, null];

  const translated = {
    en: index.en.length,
    ja: index.ja.length,
    zh: index.zh.length,
    total: postTitles.ok ? Object.keys(postTitles.data).length : 0,
  };

  return {
    cfg,
    days,
    kpi,
    kpiPrev,
    daily,
    posts,
    countries,
    sources,
    aiSources,
    devices,
    events,
    realtime,
    queries,
    gscPages,
    gscCountries,
    gscDaily,
    translated,
  };
}

export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;
export type { Row, GscRow };
