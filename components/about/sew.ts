/** 제목 끝 글자들의 박음질. 재봉틀 박자대로 땀이 박힌다 */
export type Point = { x: number; y: number };

const BEAT = 1 / 20; // 바늘이 내려오는 가장 짧은 간격(초)

/** 땀마다 박히는 시각. 처음은 한 땀씩, 점점 빨라졌다가 끝에서 다시 느려진다 */
function schedule(points: Point[], scale: number) {
  const n = points.length;
  const top = Math.max(42, n / 1.7);
  const at = new Float64Array(n);
  let t = 0;
  for (let i = 1; i < n; i++) {
    const head = i < 3 ? 9 : 9 * Math.pow(1.22, i - 3);
    const tail = 8 * Math.pow(1.28, n - 1 - i);
    t += 1 / Math.min(top, head, tail);
    const jump = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (jump > 5 * scale) t += Math.min(0.12, jump / (2400 * scale)); // 다음 자리로 옮겨 가는 시간
    at[i] = t;
  }
  return at;
}

export function runSewing(o: {
  points: Point[];
  scale: number;
  wait: number; // 시작하기까지(초)
  onStitch: (i: number) => void;
  onEnd?: () => void;
}) {
  const at = schedule(o.points, o.scale);
  const n = at.length;
  let frame = 0;
  let prev = 0;
  let clock = -o.wait;
  let beat = -1;
  let i = 0;
  const loop = (now: number) => {
    clock += prev ? Math.min(0.05, (now - prev) / 1000) : 0;
    prev = now;
    const step = Math.floor(clock / BEAT);
    if (clock >= 0 && step !== beat) {
      beat = step;
      while (i < n && at[i] <= clock) o.onStitch(i++);
    }
    if (i < n) frame = requestAnimationFrame(loop);
    else o.onEnd?.();
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}
