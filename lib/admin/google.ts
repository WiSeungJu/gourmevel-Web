// 구글 데이터 가져오기 (읽기 전용)
//   GOOGLE_OAUTH_JSON           : 사이트 주인 구글 계정 연결 값 {client_id, client_secret, refresh_token} (우선 사용)
//   GOOGLE_SERVICE_ACCOUNT_JSON : 서비스 계정 키 JSON 전체 (대안)
//   GA_PROPERTY_ID              : GA4 속성 번호 (숫자)
//   GSC_SITE                    : Search Console 속성 (기본 sc-domain:gourmevel.com)
import "server-only";
import { createSign } from "crypto";

type ServiceAccount = { client_email: string; private_key: string };

function account(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const a = JSON.parse(json) as ServiceAccount;
    return a.client_email && a.private_key ? a : null;
  } catch {
    return null;
  }
}

type OAuthCreds = { client_id: string; client_secret: string; refresh_token: string };

function oauth(): OAuthCreds | null {
  const raw = process.env.GOOGLE_OAUTH_JSON;
  if (!raw) return null;
  try {
    const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw.trim(), "base64").toString("utf8");
    const o = JSON.parse(json) as OAuthCreds;
    return o.client_id && o.client_secret && o.refresh_token ? o : null;
  } catch {
    return null;
  }
}

const hasAuth = () => !!oauth() || !!account();

export const googleConfigured = () => ({
  account: hasAuth(),
  ga: hasAuth() && !!process.env.GA_PROPERTY_ID,
  gsc: hasAuth(),
});

const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ");

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const o = oauth();
  if (o) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", ...o }),
      cache: "no-store",
    });
    const j = await res.json();
    if (!res.ok) throw new Error(`구글 인증 실패: ${j.error_description || j.error || res.status}`);
    cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
    return cached.token;
  }
  const sa = account();
  if (!sa) throw new Error("서비스 계정이 설정되지 않았습니다");
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({
    iss: sa.client_email,
    scope: SCOPES,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = createSign("RSA-SHA256").update(body).sign(sa.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${body}.${sig}`,
    }),
    cache: "no-store",
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`구글 인증 실패: ${j.error_description || j.error || res.status}`);
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

async function call<T>(url: string, body: object): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error?.message || `요청 실패 (${res.status})`);
  return j as T;
}

// ---------- GA4 ----------

export type Row = { dims: string[]; mets: number[] };

type GaResponse = {
  rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[];
};

const rowsOf = (r: GaResponse): Row[] =>
  (r.rows ?? []).map((x) => ({
    dims: (x.dimensionValues ?? []).map((d) => d.value),
    mets: (x.metricValues ?? []).map((m) => Number(m.value)),
  }));

export type GaQuery = {
  dimensions?: string[];
  metrics: string[];
  start: string; // "28daysAgo" | "2026-12-01"
  end?: string;
  limit?: number;
  orderBy?: string; // 정렬 기준 metric (내림차순)
  eventName?: string; // 이 이벤트만
  eventNames?: string[];
};

export async function ga(q: GaQuery): Promise<Row[]> {
  const filter = q.eventName
    ? { filter: { fieldName: "eventName", stringFilter: { value: q.eventName } } }
    : q.eventNames
      ? { filter: { fieldName: "eventName", inListFilter: { values: q.eventNames } } }
      : undefined;
  const r = await call<GaResponse>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA_PROPERTY_ID}:runReport`,
    {
      dateRanges: [{ startDate: q.start, endDate: q.end ?? "today" }],
      dimensions: (q.dimensions ?? []).map((name) => ({ name })),
      metrics: q.metrics.map((name) => ({ name })),
      limit: q.limit ?? 50,
      orderBys: q.orderBy
        ? [{ metric: { metricName: q.orderBy }, desc: true }]
        : q.dimensions?.includes("date")
          ? [{ dimension: { dimensionName: "date" } }]
          : undefined,
      dimensionFilter: filter,
    },
  );
  return rowsOf(r);
}

export async function gaRealtime(): Promise<Row[]> {
  const r = await call<GaResponse>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA_PROPERTY_ID}:runRealtimeReport`,
    { dimensions: [{ name: "country" }], metrics: [{ name: "activeUsers" }], limit: 20 },
  );
  return rowsOf(r);
}

// ---------- Search Console ----------

export type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };

export async function gsc(dimensions: string[], start: string, end: string, rowLimit = 25): Promise<GscRow[]> {
  const site = process.env.GSC_SITE || "sc-domain:gourmevel.com";
  const r = await call<{ rows?: GscRow[] }>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    {
      startDate: start,
      endDate: end,
      dimensions,
      rowLimit,
      // 도메인 속성에는 portfolio.gourmevel.com 같은 하위 도메인도 섞여 있어 본 사이트만 본다
      dimensionFilterGroups: [
        { filters: [{ dimension: "page", operator: "includingRegex", expression: "^https://(www\\.)?gourmevel\\.com/" }] },
      ],
    },
  );
  return r.rows ?? [];
}
