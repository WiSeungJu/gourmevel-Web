/**
 * 글자를 새틴 스티치(획을 가로질러 촘촘히 놓는 자수)로 바꾼다.
 * 획의 가운데 줄을 찾고, 그 줄을 따라가며 직각으로 한 땀씩 놓는다.
 */
export type Stitch = { x: number; y: number; ux: number; uy: number; a: number; b: number };

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 안쪽 각 점에서 가장자리까지의 거리 (Felzenszwalb) */
function distance(inside: Uint8Array, w: number, h: number) {
  const INF = 1e9;
  const d = new Float64Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = inside[i] ? INF : 0;
  const pass = (n: number, get: (i: number) => number, set: (i: number, v: number) => void) => {
    const f = new Float64Array(n);
    const v = new Int32Array(n);
    const z = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) f[i] = get(i);
    let k = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + f[v[k]]);
    }
  };
  for (let x = 0; x < w; x++) pass(h, (y) => d[y * w + x], (y, v) => (d[y * w + x] = v));
  for (let y = 0; y < h; y++) pass(w, (x) => d[y * w + x], (x, v) => (d[y * w + x] = v));
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

/** 글자 하나하나를 순서대로 땀으로. 단위는 캔버스 픽셀. joined: 마지막 낱말은 통째로 떠서 글자 사이 연결선까지 살린다 */
export function stitchLine(text: string, font: string, size: number, spacing: number, tracking: number, joined = false) {
  const pad = Math.ceil(size * 0.5);
  const cv = document.createElement("canvas");
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  const setup = () => {
    ctx.font = font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#000";
  };
  setup();
  const width = Math.ceil(ctx.measureText(text).width) + pad * 2;
  const height = Math.ceil(size * 1.7);
  const base = Math.round(size * 1.15);
  cv.width = width;
  cv.height = height;
  const out: Stitch[] = [];
  const starts: number[] = []; // 글자(joined 면 마지막 낱말은 통째로 하나)마다 첫 땀의 번호

  const split = joined ? text.lastIndexOf(" ") + 1 : text.length;
  const units = [...text.slice(0, split)].map((ch, i) => [ch, i] as const);
  if (joined) units.push([text.slice(split), split]);
  units.forEach(([ch, idx]) => {
    if (ch === " ") return;
    starts.push(out.length);
    setup();
    ctx.clearRect(0, 0, width, height);
    const left = pad + ctx.measureText(text.slice(0, idx)).width;
    ctx.fillText(ch, left, base);
    const x0 = Math.max(0, Math.floor(left - size * 0.4));
    const bw = Math.min(width - x0, Math.ceil(joined ? ctx.measureText(ch).width + size * 0.8 : size * 1.9));
    const img = ctx.getImageData(x0, 0, bw, height).data;
    const inside = new Uint8Array(bw * height);
    for (let i = 0; i < inside.length; i++) inside[i] = img[i * 4 + 3] > 110 ? 1 : 0;
    const d = distance(inside, bw, height);

    // i의 점처럼 작고 둥근 덩어리는 가운데 줄이 없다 → 나란한 땀으로 채운다
    const seen = new Uint8Array(inside.length);
    const dots: number[][] = [];
    for (let s = 0; s < inside.length; s++) {
      if (!inside[s] || seen[s]) continue;
      const comp = [s];
      seen[s] = 1;
      for (let q = 0; q < comp.length; q++)
        for (const n of [comp[q] - 1, comp[q] + 1, comp[q] - bw, comp[q] + bw])
          if (inside[n] && !seen[n]) {
            seen[n] = 1;
            comp.push(n);
          }
      if (comp.length < (size * 0.16) ** 2) dots.push(comp);
    }
    for (const comp of dots) for (const i of comp) inside[i] = 0;

    const ridge: { x: number; y: number; d: number }[] = [];
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < bw - 1; x++) {
        const i = y * bw + x;
        if (!inside[i]) continue;
        const gx = (d[i + 1] - d[i - 1]) / 2;
        const gy = (d[i + bw] - d[i - bw]) / 2;
        const top = (d[i] >= d[i - 1] && d[i] >= d[i + 1]) || (d[i] >= d[i - bw] && d[i] >= d[i + bw]);
        if (top && Math.hypot(gx, gy) < 0.72) ridge.push({ x, y, d: d[i] });
      }
    const fillDots = () => {
      for (const comp of dots) {
        const area = comp.length;
        const cx = comp.reduce((a, i) => a + (i % bw), 0) / area;
        const cy = comp.reduce((a, i) => a + Math.floor(i / bw), 0) / area;
        const r = Math.sqrt(area / Math.PI) + spacing * 0.3;
        const ux = 0.42, uy = 0.91;
        for (let t = -r + spacing * 0.4; t < r; t += spacing) {
          const half = Math.sqrt(Math.max(0, r * r - t * t));
          out.push({ x: cx + x0 + uy * t, y: cy - ux * t, ux, uy, a: half, b: half });
        }
      }
    };
    if (!ridge.length) {
      fillDots();
      return;
    }

    // 왼쪽 끝에서 시작해 가장 가까운 점으로 옮겨 가며 땀 자리를 고른다
    let rest = ridge;
    let cur = ridge.reduce((m, p) => (p.x < m.x ? p : m));
    while (true) {
      const c = cur;
      const R = Math.max(c.d * 1.7, spacing * 3.2);
      let n = 0, mx = 0, my = 0, xx = 0, xy = 0, yy = 0;
      for (const p of ridge) {
        if (Math.abs(p.x - c.x) > R || Math.abs(p.y - c.y) > R) continue;
        n++; mx += p.x; my += p.y; xx += p.x * p.x; xy += p.x * p.y; yy += p.y * p.y;
      }
      mx /= n; my /= n;
      const ang = 0.5 * Math.atan2(2 * (xy / n - mx * my), xx / n - mx * mx - (yy / n - my * my));
      let ux = -Math.sin(ang), uy = Math.cos(ang);
      if (n < 3) { ux = 0.5; uy = 0.86; }
      const reach = (s: number) => {
        const max = c.d * 1.45 + 1;
        let t = 0;
        while (t < max) {
          const x = Math.round(c.x + ux * s * (t + 0.5)), y = Math.round(c.y + uy * s * (t + 0.5));
          if (x < 0 || y < 0 || x >= bw || y >= height || !inside[y * bw + x]) break;
          t += 0.5;
        }
        return Math.max(t, spacing * 0.7);
      };
      const k = out.length;
      out.push({ x: c.x + x0, y: c.y, ux, uy, a: reach(-1) + rnd(k) * spacing * 0.35, b: reach(1) + rnd(k + 0.5) * spacing * 0.35 });
      rest = rest.filter((p) => Math.hypot(p.x - c.x, p.y - c.y) >= spacing);
      if (!rest.length) break;
      cur = rest.reduce((m, p) => (Math.hypot(p.x - c.x, p.y - c.y) < Math.hypot(m.x - c.x, m.y - c.y) ? p : m));
    }
    fillDots();
  });
  return { stitches: out, starts, width, height };
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
const DEEP: RGB = [20, 44, 28];
const MID: RGB = [44, 86, 56];
const LIT: RGB = [138, 178, 146];

/** 땀 하나: 양 끝은 천 속으로 들어가 어둡고, 가운데는 빛을 받아 윤이 난다 */
export function drawStitch(ctx: CanvasRenderingContext2D, s: Stitch, i: number, w: number) {
  const x1 = s.x - s.ux * s.a, y1 = s.y - s.uy * s.a;
  const x2 = s.x + s.ux * s.b, y2 = s.y + s.uy * s.b;
  // 실은 빛과 직각일 때 가장 반짝인다 (빛: 왼쪽 위)
  const sheen = Math.pow(Math.abs(s.ux * 0.63 - s.uy * 0.78), 1.5);
  const tone = 0.14 + sheen * 0.62 + (rnd(i * 3.7) - 0.5) * 0.26;
  ctx.lineCap = "round";
  ctx.strokeStyle = mix(DEEP, MID, 0.15);
  ctx.lineWidth = w * 1.2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, mix(DEEP, MID, 0.35));
  g.addColorStop(0.28, mix(MID, LIT, Math.max(0, tone * 0.7)));
  g.addColorStop(0.48, mix(MID, LIT, Math.max(0, tone)));
  g.addColorStop(0.75, mix(MID, LIT, Math.max(0, tone * 0.45)));
  g.addColorStop(1, mix(DEEP, MID, 0.25));
  ctx.strokeStyle = g;
  ctx.lineWidth = w * 0.72;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
