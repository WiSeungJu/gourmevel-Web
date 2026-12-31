// 추세 분석 섹션
import type { Dashboard, Mover, QueryMove, WeekSeries } from "@/lib/admin/dashboard";
import { buildSummary } from "@/lib/admin/summary";
import { BarChart, Heatmap } from "./Charts";
import { Card, Empty, Missing, n, pct } from "./ui";

/** ISO 주 "202652" → 그 주 월요일 */
function mondayOf(week: string) {
  const d = new Date(Date.UTC(Number(week.slice(0, 4)), 0, 4));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + (Number(week.slice(4)) - 1) * 7);
  return d;
}
const md = (d: Date) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;

export function Summary({ data }: { data: Dashboard }) {
  const lines = buildSummary(data);
  return (
    <Card title="한눈에 보기" note={`최근 ${data.days}일`}>
      {lines.length ? (
        <ul className="space-y-1.5 text-[14px] leading-relaxed">
          {lines.map((l) => (
            <li key={l} className="flex gap-2">
              <span className="text-green">·</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-ink/40">데이터 없음</p>
      )}
    </Card>
  );
}

export function TrendSections({ data }: { data: Dashboard }) {
  const t = data.trends;
  return (
    <>
      <div className="pt-4">
        <h2 className="font-display text-[22px]">추세</h2>
        <p className="text-[13px] text-ink/50 mt-1">이전 {data.days}일 대비</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="뜨는 글" note="조회수 증가">
          <Missing s={t.movers}>{(m) => <MoverList items={m.up} />}</Missing>
        </Card>
        <Card title="지는 글" note="조회수 감소">
          <Missing s={t.movers}>{(m) => <MoverList items={m.down} />}</Missing>
        </Card>
      </div>

      <Missing s={t.search}>
        {(s) => (
          <div className="grid lg:grid-cols-3 gap-6">
            <Card title="신규 검색어" note="이전 기간 대비 신규">
              <QueryList items={s.fresh} />
            </Card>
            <Card title="순위가 오른 검색어">
              <QueryList items={s.climbing} move />
            </Card>
            <Card title="순위가 떨어진 검색어">
              <QueryList items={s.falling} move />
            </Card>
            <Card title="클릭률 낮은 페이지" note="노출 10회 이상 · 클릭률 3% 미만" className="lg:col-span-3">
              {s.opportunities.length ? (
                <table className="w-full text-[13px]">
                  <thead className="text-ink/45 text-left">
                    <tr>
                      <th className="font-normal pb-2">페이지</th>
                      <th className="font-normal pb-2 text-right">노출</th>
                      <th className="font-normal pb-2 text-right">클릭</th>
                      <th className="font-normal pb-2 text-right">클릭률</th>
                      <th className="font-normal pb-2 text-right">평균 순위</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.opportunities.map((o) => (
                      <tr key={o.path} className="border-t border-ink/5">
                        <td className="py-1.5 pr-3">
                          <a href={o.path} target="_blank" className="hover:underline">
                            {o.title}
                          </a>
                        </td>
                        <td className="py-1.5 text-right tabular-nums">{n(o.impressions)}</td>
                        <td className="py-1.5 text-right tabular-nums text-ink/60">{n(o.clicks)}</td>
                        <td className="py-1.5 text-right tabular-nums text-ink/60">{pct(o.ctr)}</td>
                        <td className="py-1.5 text-right tabular-nums text-ink/60">{o.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Empty />
              )}
            </Card>
          </div>
        )}
      </Missing>

      <Card title="주별 흐름" note="최근 12주">
        <Missing s={t.weekly}>{(w) => <Weekly weeks={w.weeks} series={w.series} />}</Missing>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card title="요일·시간대" note="방문자" className="lg:col-span-2">
          <Missing s={t.heatmap}>{(g) => (g.flat().some(Boolean) ? <Heatmap g={g} /> : <Empty />)}</Missing>
        </Card>
        <Card title="끝까지 읽은 비율" note="방문자 5명 이상">
          {t.readRate.best.length ? (
            <div className="space-y-5">
              <RateList title="잘 읽히는 글" items={t.readRate.best} />
              {t.readRate.worst.length > 0 && <RateList title="중간에 나가는 글" items={t.readRate.worst} />}
            </div>
          ) : (
            <Empty />
          )}
        </Card>
      </div>
    </>
  );
}

function MoverList({ items }: { items: Mover[] }) {
  if (!items.length) return <Empty />;
  return (
    <ul className="space-y-2 text-[13px]">
      {items.map((m) => {
        const up = m.cur >= m.prev;
        return (
          <li key={m.id} className="flex items-baseline gap-3">
            <a href={`/reviews/${m.id}`} target="_blank" className="flex-1 truncate hover:underline">
              {m.title}
            </a>
            <span className="tabular-nums text-ink/45 whitespace-nowrap">
              {n(m.prev)} → {n(m.cur)}
            </span>
            <span className={`tabular-nums w-14 text-right ${up ? "text-green" : "text-red-700"}`}>
              {up ? "+" : ""}
              {n(m.cur - m.prev)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function QueryList({ items, move = false }: { items: QueryMove[]; move?: boolean }) {
  if (!items.length) return <Empty />;
  return (
    <ul className="space-y-2 text-[13px]">
      {items.map((m) => (
        <li key={m.q} className="flex items-baseline gap-3">
          <span className="flex-1 truncate">{m.q}</span>
          {move && m.prev ? (
            <span className="tabular-nums whitespace-nowrap">
              <span className="text-ink/45">{m.prev.position.toFixed(1)} → </span>
              <span className={m.cur.position < m.prev.position ? "text-green" : "text-red-700"}>{m.cur.position.toFixed(1)}위</span>
            </span>
          ) : (
            <span className="tabular-nums text-ink/45 whitespace-nowrap">
              노출 {n(m.cur.impressions)} · {m.cur.position.toFixed(1)}위
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Weekly({ weeks, series }: { weeks: string[]; series: WeekSeries[] }) {
  if (!series.length) return <Empty />;
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6">
      {series.map((s) => {
        const last = s.values.at(-2) ?? 0;
        const before = s.values.at(-3) ?? 0;
        const diff = before ? (last - before) / before : undefined;
        return (
          <div key={s.label}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px]">
                {s.label}
                {s.hint && <span className="ml-1.5 text-[11px] text-ink/40">{s.hint}</span>}
              </p>
              <p className="text-[12px] tabular-nums whitespace-nowrap">
                지난주 {n(last)}
                {diff !== undefined && (
                  <span className={`ml-1.5 ${diff >= 0 ? "text-green" : "text-red-700"}`}>
                    {diff >= 0 ? "▲" : "▼"}
                    {Math.abs(diff * 100).toFixed(0)}%
                  </span>
                )}
              </p>
            </div>
            <BarChart
              label={s.label}
              height={84}
              axis={false}
              axisLabels={4}
              bars={s.values.map((v, i) => {
                const from = mondayOf(weeks[i]);
                const to = new Date(from.getTime() + 6 * 86400e3);
                const now = i === s.values.length - 1;
                return {
                  key: weeks[i],
                  axis: md(from),
                  title: `${md(from)}~${md(to)}${now ? " 집계 중" : ""}`,
                  value: v,
                  rows: [{ label: s.label.replace(/ \(.*\)/, ""), value: n(v) }],
                  partial: now,
                };
              })}
            />
          </div>
        );
      })}
    </div>
  );
}

function RateList({ title, items }: { title: string; items: { id: string; title: string; rate: number; users: number }[] }) {
  return (
    <div>
      <p className="text-[12px] text-ink/45 mb-2">{title}</p>
      <ul className="space-y-1.5 text-[13px]">
        {items.map((p) => (
          <li key={p.id} className="flex items-baseline gap-3">
            <a href={`/reviews/${p.id}`} target="_blank" className="flex-1 truncate hover:underline">
              {p.title}
            </a>
            <span className="tabular-nums">{pct(p.rate)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
