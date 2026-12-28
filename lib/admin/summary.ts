// 대시보드 숫자를 몇 줄짜리 요약으로 (화면 맨 위 카드, 나중에 주간 메일·슬랙에도 쓴다)
import type { Dashboard } from "@/lib/admin/dashboard";

const n = (v: number) => Math.round(v).toLocaleString("ko-KR");
const DAY = ["일", "월", "화", "수", "목", "금", "토"];

function change(cur: number, prev: number) {
  if (!prev) return cur ? "새로 생김" : "변화 없음";
  const d = (cur - prev) / prev;
  return `${d >= 0 ? "▲" : "▼"} ${Math.abs(d * 100).toFixed(0)}%`;
}

export function buildSummary(data: Dashboard): string[] {
  const out: string[] = [];
  const t = data.trends;

  const cur = data.kpi?.ok ? data.kpi.data[0]?.mets : undefined;
  const prev = data.kpiPrev?.ok ? data.kpiPrev.data[0]?.mets : undefined;
  if (cur && cur[0]) {
    out.push(`방문자 ${n(cur[0])}명, 페이지뷰 ${n(cur[1])}회 (이전 ${data.days}일 대비 ${change(cur[0], prev?.[0] ?? 0)})`);
  }

  if (t.movers?.ok && t.movers.data.up[0]) {
    const m = t.movers.data.up[0];
    out.push(`가장 많이 오른 글: ${m.title} (${n(m.prev)} → ${n(m.cur)}회)`);
  }

  if (t.search?.ok) {
    const s = t.search.data;
    if (s.fresh.length) out.push(`새로 검색되기 시작한 검색어 ${s.fresh.length}개 · 대표: "${s.fresh[0].q}" (노출 ${n(s.fresh[0].cur.impressions)})`);
    if (s.climbing[0]) {
      const c = s.climbing[0];
      out.push(`순위가 가장 많이 오른 검색어: "${c.q}" ${c.prev!.position.toFixed(1)}위 → ${c.cur.position.toFixed(1)}위`);
    }
    if (s.opportunities[0]) {
      const o = s.opportunities[0];
      out.push(`노출은 많은데 클릭이 적은 글: ${o.title} (노출 ${n(o.impressions)}, 클릭 ${n(o.clicks)}) → 제목·설명 손볼 후보`);
    }
  }

  if (t.weekly?.ok) {
    for (const label of ["해외 구글 검색 노출", "번역판 조회 (영·일·중)", "AI 검색에서 들어온 방문"]) {
      const s = t.weekly.data.series.find((x) => x.label === label);
      if (!s) continue;
      // 이번 주는 아직 진행 중이라 지난주와 그 전주를 비교
      const v = s.values;
      const last = v.at(-2) ?? 0;
      const before = v.at(-3) ?? 0;
      if (last || before) out.push(`${label}: 지난주 ${n(last)} (그 전주 ${n(before)}, ${change(last, before)})`);
    }
  }

  if (t.heatmap?.ok) {
    let best = { d: 0, h: 0, v: 0 };
    t.heatmap.data.forEach((row, d) => row.forEach((v, h) => v > best.v && (best = { d, h, v })));
    if (best.v) out.push(`가장 많이 보는 때: ${DAY[best.d]}요일 ${best.h}시대`);
  }

  if (t.readRate.best[0]) out.push(`끝까지 가장 많이 읽힌 글: ${t.readRate.best[0].title} (${(t.readRate.best[0].rate * 100).toFixed(0)}%)`);

  return out;
}
