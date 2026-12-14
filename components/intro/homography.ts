export type Pt = [number, number];
export type Quad = [Pt, Pt, Pt, Pt];

/** w×h 사각형을 네 꼭짓점(좌상, 우상, 우하, 좌하)에 맞추는 CSS matrix3d */
export function quadToMatrix3d(w: number, h: number, q: Quad): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const k = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => +n.toFixed(10)).join(",")})`;
}

/** object-fit: cover 로 그려진 영상의 정규화 좌표 → 화면 좌표 */
export function coverRect(vw: number, vh: number, aspect: number) {
  const w = Math.max(vw, vh * aspect);
  const h = w / aspect;
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}
