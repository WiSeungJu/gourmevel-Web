import type { Stitch } from "@/components/about/stitch";

/**
 * 제목 끝 "es"를 손으로 쓰는 획 순서. 두 글자의 땀 전체를 감싸는 상자를 0~100으로 본 좌표다.
 * e: 가운데 가로획 → 오른쪽 위로 돌아 왼쪽 등 → 아래 → s로 이어지는 꼬리
 * s: 올라가는 획 → 꼭대기 → 배를 따라 내려와 왼쪽 끝
 */
const E = [
  [10, 51], [20, 50], [32, 46], [41, 39], [46, 32], [49, 22], [46, 15], [41, 11], [31, 13], [20, 21], [11, 35],
  [5, 48], [1, 64], [0, 77], [3, 91], [10, 98], [24, 100], [36, 94], [46, 87], [54, 77], [58, 71], [65, 61],
];
const S = [
  [58, 71], [65, 61], [70, 52], [75, 42], [86, 23], [92, 15], [99, 0], [93, 17], [96, 30], [98, 45], [100, 58],
  [99, 71], [96, 82], [88, 93], [77, 100], [69, 99], [62, 95], [58, 88], [58, 76],
];

/** 점에서 가장 가까운 획 위의 자리(획을 따라간 거리) */
function along(path: number[][], x: number, y: number) {
  let best = Infinity;
  let at = 0;
  let len = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const dx = path[i][0] - ax;
    const dy = path[i][1] - ay;
    const l = Math.hypot(dx, dy);
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (l * l)));
    const d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (d < best) {
      best = d;
      at = len + l * t;
    }
    len += l;
  }
  return at;
}

/** 끝 두 글자의 땀 번호를 한 줄로 이어지는 순서로. from: e의 첫 땀, mid: s의 첫 땀 */
export function strokeOrder(stitches: Stitch[], from: number, mid: number) {
  const part = stitches.slice(from);
  const x0 = Math.min(...part.map((s) => s.x));
  const y0 = Math.min(...part.map((s) => s.y));
  const w = Math.max(...part.map((s) => s.x)) - x0;
  const h = Math.max(...part.map((s) => s.y)) - y0;
  return part
    .map((s, k) => {
      const i = from + k;
      const x = ((s.x - x0) / w) * 100;
      const y = ((s.y - y0) / h) * 100;
      return { i, at: i < mid ? along(E, x, y) : 1e4 + along(S, x, y) };
    })
    .sort((a, b) => a.at - b.at)
    .map((o) => o.i);
}
