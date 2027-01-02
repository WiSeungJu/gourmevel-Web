import type { Stitch } from "@/components/about/stitch";

/**
 * "You"의 끝 u를 손으로 쓰는 획 순서 (About 제목의 path.ts 와 같은 역할).
 * 단위는 글자 크기, 원점은 Y의 시작점과 글줄. 글꼴을 바꾸면 다시 따야 한다
 * o에서 이어져 첫 기둥 → 바닥을 돌아 둘째 기둥 → 바닥을 돌아 꼬리
 */
const U = [
  [[1.4, -0.2], [1.48, -0.32], [1.6, -0.58]],
  [[1.5, -0.31], [1.45, -0.15], [1.45, -0.07], [1.48, -0.015], [1.54, 0], [1.63, -0.04], [1.73, -0.15], [1.82, -0.3], [1.955, -0.58]],
  [[1.86, -0.31], [1.81, -0.15], [1.81, -0.07], [1.84, -0.015], [1.9, 0], [1.99, -0.04], [2.09, -0.15], [2.18, -0.285]],
];
const JOIN = 0.07; // 기둥에 닿는 이음 획은 이만큼 더 넓게 땀을 가져간다 (이음매가 나중에 메워지지 않게)
const joins = (part: number, k: number) => (part === 0 && k === 1) || (part === 1 && k === 7);
const START = 1.4; // 여기부터 오른쪽이 u

/** You 의 땀 번호를 놓여 있는 것과 눈앞에서 박을 순서로 나눈다. from: You 의 첫 땀, x0·base: 원점(px) */
export function splitU(stitches: Stitch[], from: number, x0: number, base: number, size: number) {
  const fixed: number[] = [];
  const order: { i: number; at: number }[] = [];
  for (let i = from; i < stitches.length; i++) {
    const s = stitches[i];
    const x = (s.x - x0) / size, y = (s.y - base) / size;
    if (x < START) {
      fixed.push(i);
      continue;
    }
    let best = Infinity, at = 0;
    U.forEach((path, part) => {
      let len = part * 10;
      for (let k = 1; k < path.length; k++) {
        const [ax, ay] = path[k - 1];
        const dx = path[k][0] - ax, dy = path[k][1] - ay;
        const l = Math.hypot(dx, dy);
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (l * l)));
        // 땀은 획을 가로지르므로, 땀과 나란한 길은 남의 획이다
        const cost = Math.hypot(ax + dx * t - x, ay + dy * t - y) + 0.05 * Math.abs((dx * s.ux + dy * s.uy) / l) - (joins(part, k) ? JOIN : 0);
        if (cost < best) {
          best = cost;
          at = len + l * t;
        }
        len += l;
      }
    });
    order.push({ i, at });
  }
  return { fixed, order: order.sort((a, b) => a.at - b.at).map((o) => o.i) };
}
