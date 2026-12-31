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

  // Search Console (데이터가 2~3일 늦게 들어온다)
  const gEnd = iso(1);
  const gStart = iso(days);
  const gscAll = cfg.gsc
    ? Promise.all([
        safe(() => gsc(["query"], gStart, gEnd, 30)),
        safe(() => gsc(["page"], gStart, gEnd, 15)),
        safe(() => gsc(["country"], gStart, gEnd, 10)),
        safe(() => gsc(["date"], gStart, gEnd, 400)),
      ])
    : Promise.resolve([null, null, null, null] as const);

  // 추세는 글 목록이 있어야 정리되지만, 구글에 묻는 것은 지금 같이 시작한다
  let ready!: (v: { titles: Record<string, string>; posts: PostStat[] }) => void;
  const trendsAll = loadTrends(days, cfg, new Promise((res) => (ready = res)));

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

  ready({ titles: postTitles.ok ? postTitles.data : {}, posts: posts && posts.ok ? posts.data.list : [] });
  const [[queries, gscPages, gscCountries, gscDaily], trends] = await Promise.all([gscAll, trendsAll]);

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
    trends,
  };
}

export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;
export type { Row, GscRow };

/* ---------------- 추세 ---------------- */

const LANG_OF = (path: string) => path.match(/^\/(en|ja|zh)\//)?.[1] ?? "ko";
const POST_OF = (path: string) => path.match(/^\/(?:(?:en|ja|zh)\/)?reviews\/(\d+)/)?.[1];

/** "2026-12-28" → ISO 주 "202652" (GA isoYearIsoWeek 와 같은 형식) */
function isoWeekKey(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const y = d.getUTCFullYear();
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((d.getTime() - jan4.getTime()) / 86400e3 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${y}${String(w).padStart(2, "0")}`;
}

/** 최근 12주 키 (오래된 순) */
function lastWeeks(count = 12) {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) keys.push(isoWeekKey(iso(i * 7)));
  return [...new Set(keys)];
}

export type Mover = { id: string; title: string; cur: number; prev: number };
export type QueryMove = { q: string; cur: GscRow; prev?: GscRow };
export type WeekSeries = { label: string; hint?: string; values: number[] };

async function loadTrends(
  days: number,
  cfg: ReturnType<typeof googleConfigured>,
  base: Promise<{ titles: Record<string, string>; posts: PostStat[] }>,
) {
  const weeks = lastWeeks();
  const since = `${weeks.length * 7 - 1}daysAgo`;

  const searchRows = cfg.gsc
    ? safe(() =>
        Promise.all([
          gsc(["query"], iso(days), iso(1), 1000),
          gsc(["query"], iso(days * 2), iso(days + 1), 1000),
          gsc(["page"], iso(days), iso(1), 300),
        ]),
      )
    : null;
  const abroad = cfg.gsc ? safe(() => gsc(["date", "country"], iso(weeks.length * 7 - 1), iso(1), 25000)) : null;

  const [prevPages, heat, wkPages, wkSources, wkCountries] = await Promise.all([
    cfg.ga
      ? safe(() => ga({ dimensions: ["pagePath"], metrics: ["screenPageViews"], start: `${days * 2}daysAgo`, end: `${days + 1}daysAgo`, limit: 1000 }))
      : null,
    cfg.ga ? safe(() => ga({ dimensions: ["dayOfWeek", "hour"], metrics: ["activeUsers"], start: `${days}daysAgo`, limit: 200 })) : null,
    cfg.ga ? safe(() => ga({ dimensions: ["isoYearIsoWeek", "pagePath"], metrics: ["screenPageViews"], start: since, limit: 20000 })) : null,
    cfg.ga ? safe(() => ga({ dimensions: ["isoYearIsoWeek", "sessionSource"], metrics: ["sessions"], start: since, limit: 5000 })) : null,
    cfg.ga ? safe(() => ga({ dimensions: ["isoYearIsoWeek", "country"], metrics: ["activeUsers"], start: since, limit: 5000 })) : null,
  ]);

  const { titles, posts } = await base;

  // 1. 뜨는 글 / 지는 글
  const movers: Section<{ up: Mover[]; down: Mover[] }> | null =
    prevPages && prevPages.ok
      ? {
          ok: true,
          data: (() => {
            const prev = new Map<string, number>();
            for (const r of prevPages.data) {
              const id = POST_OF(r.dims[0]);
              if (id) prev.set(id, (prev.get(id) ?? 0) + r.mets[0]);
            }
            const all = new Map<string, Mover>();
            for (const p of posts) all.set(p.id, { id: p.id, title: p.title, cur: p.views, prev: prev.get(p.id) ?? 0 });
            for (const [id, v] of prev) if (!all.has(id)) all.set(id, { id, title: titles[id] ?? id, cur: 0, prev: v });
            const list = [...all.values()];
            return {
              up: list.filter((m) => m.cur > m.prev).sort((a, b) => b.cur - b.prev - (a.cur - a.prev)).slice(0, 6),
              down: list.filter((m) => m.cur < m.prev).sort((a, b) => a.cur - a.prev - (b.cur - b.prev)).slice(0, 6),
            };
          })(),
        }
      : prevPages && !prevPages.ok
        ? prevPages
        : null;

  // 2. 검색어 추세 (Search Console 은 예전 데이터가 이미 있다)
  const search = searchRows
    ? await safe(async () => {
        const got = await searchRows;
        if (!got.ok) throw new Error(got.error);
        const [cur, prev, pagesCur] = got.data;
        const prevMap = new Map(prev.map((r) => [r.keys[0], r]));
        const fresh = cur
          .filter((r) => !prevMap.has(r.keys[0]))
          .sort((a, b) => b.impressions - a.impressions)
          .slice(0, 10)
          .map((r) => ({ q: r.keys[0], cur: r }));
        const both = cur
          .filter((r) => prevMap.has(r.keys[0]))
          .map((r) => ({ q: r.keys[0], cur: r, prev: prevMap.get(r.keys[0])! }))
          .filter((m) => Math.abs(m.prev.position - m.cur.position) >= 1);
        const better = both.sort((a, b) => b.prev.position - b.cur.position - (a.prev.position - a.cur.position));
        const climbing = better.filter((m) => m.cur.position < m.prev.position).slice(0, 6);
        const falling = [...better].reverse().filter((m) => m.cur.position > m.prev.position).slice(0, 6);
        // 노출은 많은데 클릭이 적은 페이지 → 제목·설명 손볼 후보
        const opportunities = pagesCur
          .filter((r) => r.impressions >= 10 && r.ctr < 0.03)
          .sort((a, b) => b.impressions - a.impressions)
          .slice(0, 8)
          .map((r) => {
            const path = r.keys[0].replace(/^https?:\/\/(www\.)?gourmevel\.com/, "") || "/";
            const id = POST_OF(path);
            return { path, title: id ? (titles[id] ?? path) : path, impressions: r.impressions, clicks: r.clicks, ctr: r.ctr, position: r.position };
          });
        return { fresh, climbing, falling, opportunities, curCount: cur.length, prevCount: prev.length };
      })
    : null;

  // 3. 요일·시간대 (0=일요일)
  const heatmap: Section<number[][]> | null =
    heat && heat.ok
      ? {
          ok: true,
          data: (() => {
            const g = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
            for (const r of heat.data) g[Number(r.dims[0])][Number(r.dims[1])] += r.mets[0];
            return g;
          })(),
        }
      : heat && !heat.ok
        ? heat
        : null;

  // 4. 주별: 언어판 조회, AI 유입, 해외 방문자, 해외 검색 노출
  const idx = new Map(weeks.map((w, i) => [w, i]));
  const zero = () => Array(weeks.length).fill(0) as number[];
  const weekly = cfg.ga || cfg.gsc
    ? await safe(async () => {
        const series: WeekSeries[] = [];
        if (wkPages?.ok) {
          const by: Record<string, number[]> = { ko: zero(), en: zero(), ja: zero(), zh: zero() };
          for (const r of wkPages.data) {
            const i = idx.get(r.dims[0]);
            if (i !== undefined && POST_OF(r.dims[1])) by[LANG_OF(r.dims[1])][i] += r.mets[0];
          }
          series.push({ label: "번역판 조회 (영·일·중)", values: by.en.map((v, i) => v + by.ja[i] + by.zh[i]) });
          series.push({ label: "한국어 글 조회", values: by.ko });
        }
        if (wkSources?.ok) {
          const v = zero();
          for (const r of wkSources.data) {
            const i = idx.get(r.dims[0]);
            if (i !== undefined && AI_SOURCE.test(r.dims[1])) v[i] += r.mets[0];
          }
          series.push({ label: "AI 검색에서 들어온 방문", hint: "ChatGPT·Perplexity·Gemini 등", values: v });
        }
        if (wkCountries?.ok) {
          const v = zero();
          for (const r of wkCountries.data) {
            const i = idx.get(r.dims[0]);
            if (i !== undefined && r.dims[1] !== "South Korea" && r.dims[1] !== "(not set)") v[i] += r.mets[0];
          }
          series.push({ label: "해외 방문자", values: v });
        }
        if (abroad) {
          const got = await abroad;
          if (!got.ok) throw new Error(got.error);
          const rows = got.data;
          const v = zero();
          for (const r of rows) {
            const i = idx.get(isoWeekKey(r.keys[0]));
            if (i !== undefined && r.keys[1] !== "kor") v[i] += r.impressions;
          }
          series.push({ label: "해외 구글 검색 노출", hint: "Search Console", values: v });
        }
        return { weeks, series };
      })
    : null;

  // 5. 끝까지 읽은 비율 (방문자 5명 이상인 글만)
  const rated = posts
    .filter((p) => p.users >= 5)
    .map((p) => ({ id: p.id, title: p.title, users: p.users, rate: Math.min(1, p.reads / p.users) }))
    .sort((a, b) => b.rate - a.rate);
  const readRate = { best: rated.slice(0, 6), worst: rated.length > 6 ? rated.slice(-6).reverse() : [] };

  return { movers, search, heatmap, weekly, readRate };
}

export type Trends = Awaited<ReturnType<typeof loadTrends>>;
