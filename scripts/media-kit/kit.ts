// About 페이지의 린넨·자수·점 그림을 그대로 써서 미디어킷 그림을 채운다
import { drawLinen, runFolds } from "@/components/about/linen";
import { drawStitch, stitchLine, type Stitch } from "@/components/about/stitch";
import { createDots } from "@/components/about/dots";

const DPR = 3; // 인쇄용으로 촘촘하게
const FONT = '"Petit Formal Script"';
const all = <T extends HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
const frame = () => new Promise((r) => requestAnimationFrame(r));

/** 린넨 한 장을 그려 모든 천 배경에 쓴다 */
async function linen() {
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:0;top:0;width:297mm;height:210mm;z-index:-1";
  const cloth = document.createElement("canvas");
  cloth.style.cssText = "width:100%;height:100%";
  box.append(cloth);
  document.body.append(box);
  drawLinen(cloth);
  const stop = runFolds(cloth, false);
  const folds = cloth.nextElementSibling as HTMLCanvasElement;
  folds.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  for (let i = 0; i < 4; i++) await frame();
  const out = document.createElement("canvas");
  out.width = cloth.width;
  out.height = cloth.height;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(cloth, 0, 0);
  ctx.drawImage(folds, 0, 0, out.width, out.height);
  ctx.fillStyle = "rgba(250, 249, 245, .38)"; // 인쇄면에서는 결이 진해 보여 조금 눌러 준다
  ctx.fillRect(0, 0, out.width, out.height);
  const url = out.toDataURL("image/jpeg", 0.8);
  stop();
  box.remove();
  for (const el of all<HTMLImageElement>("img.cloth")) el.src = url;
}

/** <span data-sew="글자"> 를 자수로 */
function sew(el: HTMLElement) {
  const size = parseFloat(getComputedStyle(el).fontSize);
  const thread = Math.max(1.05, size * 0.0185) * DPR;
  const text = el.dataset.sew!;
  const r = stitchLine(text, el.dataset.font?.replace("1px", `${size * DPR}px`) ?? `400 ${size * DPR}px ${FONT}`, size * DPR, thread * 0.66, 0);
  const c = document.createElement("canvas");
  c.width = r.width;
  c.height = r.height;
  const ctx = c.getContext("2d")!;
  r.stitches.forEach((s, i) => drawStitch(ctx, s, i, thread));
  // 쉼표와 어깻점은 둥근 점으로만 놓인다 → 아래로 휘는 꼬리를 더 놓는다
  [...text.replaceAll(" ", "")].forEach((ch, n) => {
    if (!",’".includes(ch)) return;
    const dot = r.stitches.slice(r.starts[n], r.starts[n + 1]);
    const cx = dot.reduce((a, p) => a + p.x, 0) / dot.length;
    const cy = dot.reduce((a, p) => a + p.y, 0) / dot.length;
    const rad = Math.max(...dot.map((p) => p.a));
    const steps = Math.ceil((rad * 2.6) / (thread * 0.7));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const half = rad * (0.62 - 0.45 * t);
      drawStitch(ctx, { x: cx + rad * (0.38 - 1.15 * t * t), y: cy + rad * (0.3 + 2.1 * t), ux: 0.94, uy: 0.34, a: half, b: half }, i, thread);
    }
  });
  c.style.width = `${r.width / DPR}px`;
  c.style.margin = `${-0.2 * size}px ${-0.5 * size}px ${-0.25 * size}px`;
  el.replaceChildren(c);
}

/** 긴 땀이 띄엄띄엄 이어지는 실 */
function run(cv: HTMLCanvasElement) {
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  cv.width = w * DPR;
  cv.height = h * DPR;
  const ctx = cv.getContext("2d")!;
  const down = h > w;
  const len = down ? h : w;
  let i = 0;
  for (let p = 8; p - 6 < len; p += 17) {
    const wob = Math.sin(p * 1.7) * 0.4;
    const s: Stitch = down
      ? { x: w / 2 + wob, y: p, ux: 0.02 * Math.sin(p), uy: 1, a: 5.5, b: 5.5 }
      : { x: p, y: h / 2 + wob, ux: 1, uy: 0.02 * Math.sin(p), a: 5.5, b: 5.5 };
    drawStitch(ctx, { ...s, x: s.x * DPR, y: s.y * DPR, a: s.a * DPR, b: s.b * DPR }, i++, 1.9 * DPR);
  }
}

/** 폴라로이드 종이와 그림자. CSS 그림자는 맥 미리보기에서 회색 네모로 깨져서 그림으로 굽는다 */
function paper(card: HTMLElement) {
  const M = 60; // 그림자가 번질 자리
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const c = document.createElement("canvas");
  c.className = "polaroid-card";
  c.width = (w + M * 2) * DPR;
  c.height = (h + M * 2) * DPR;
  c.style.cssText = `left:${-M}px;top:${-M}px;width:${w + M * 2}px;height:${h + M * 2}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(DPR, DPR);
  const sheet = (inset: number) => {
    ctx.beginPath();
    ctx.roundRect(M + inset, M + inset, w - inset * 2, h - inset * 2, 2);
    ctx.fill();
  };
  // 그림자 값은 캔버스 px 기준
  for (const [y, blur, inset, a] of [[14, 30, 8, 0.26], [1, 2, 0, 0.14], [0, 1, 0, 0.12]]) {
    ctx.shadowColor = `rgba(50, 45, 32, ${a})`;
    ctx.shadowOffsetY = y * DPR;
    ctx.shadowBlur = blur * DPR;
    ctx.fillStyle = "#fffefb";
    sheet(inset);
  }
  ctx.shadowColor = "transparent";
  const g = ctx.createLinearGradient(M, M, M + w * 0.36, M + h);
  g.addColorStop(0, "#fffefb");
  g.addColorStop(1, "#faf8f2");
  ctx.fillStyle = g;
  sheet(0);
  card.prepend(c);
}

/** 폴라로이드를 붙이는 세 땀 */
function pin(card: HTMLElement) {
  const c = document.createElement("canvas");
  c.className = "polaroid-thread";
  c.width = 48 * DPR;
  c.height = 32 * DPR;
  const ctx = c.getContext("2d")!;
  [11, 24, 37].forEach((x, i) =>
    drawStitch(ctx, { x: x * DPR, y: (16 + (i % 2) * 0.8) * DPR, ux: 0.1 - i * 0.07, uy: 1, a: 9 * DPR, b: 9 * DPR }, i, 2.3 * DPR),
  );
  card.append(c);
}

function dots(img: HTMLImageElement) {
  const cv = document.createElement("canvas");
  cv.style.cssText = `position:absolute;left:0;top:0;width:${img.clientWidth * 1.7}px;height:${img.clientHeight * 1.7}px`; // 크게 그려 줄이면 점이 곱다
  document.body.append(cv);
  const d = createDots(cv);
  if (d) {
    d.draw(Number(img.dataset.t), Number(img.dataset.dots));
    img.src = cv.toDataURL("image/png");
    d.destroy();
  }
  cv.remove();
}

/** 흰 로고를 초록으로 */
async function logo(img: HTMLImageElement) {
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#23422B";
  ctx.fillRect(0, 0, c.width, c.height);
  img.src = c.toDataURL("image/png");
}

(async () => {
  await Promise.all([document.fonts.load(`400 60px ${FONT}`, "Curating the Senses 10,800"), document.fonts.ready]);
  await linen();
  await document.fonts.load("500 60px Pretendard", "만");
  await Promise.all(all<HTMLImageElement>("img.wm").map(logo));
  all("[data-sew]").forEach(sew);
  all<HTMLCanvasElement>("canvas.run").forEach(run);
  all(".polaroid").forEach(paper);
  all(".polaroid").forEach(pin);
  all<HTMLImageElement>("img[data-dots]").forEach(dots);
  await Promise.all([...document.images].map((i) => i.decode().catch(() => console.error("image", i.src.slice(0, 120)))));
  document.body.dataset.ready = "";
})();
