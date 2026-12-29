/**
 * 흰 린넨 천 (WebGL). 두 겹으로 나눈다.
 * drawLinen: 씨실·날실의 결. 움직이지 않으므로 크기가 바뀔 때만 그린다.
 * runFolds: 큰 주름의 빛과 그림자. 천천히 일렁인다. 흐릿해서 작게 그려 늘려도 된다.
 */
const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const HEAD = `
precision highp float;
uniform vec2 u_res;   // CSS px
uniform float u_dpr;  // CSS px 하나당 캔버스 px
uniform float u_t;    // 초
const vec3 LIGHT = vec3(-0.62, -0.5, 0.72);
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 5.0) * 0.28 + noise(p * 4.3 + 9.0) * 0.17;
}
`;

const WEAVE = `${HEAD}
const float PITCH = 3.4;

// 실 한 올: 가운데가 볼록하고, 굵기가 길이를 따라 조금씩 변한다
float yarn(float across, float along, float id) {
  float w = 0.78 + 0.26 * (noise(vec2(along * 0.09, id * 7.3)) - 0.5) + 0.22 * smoothstep(0.72, 0.95, noise(vec2(along * 0.035, id * 3.1 + 40.0)));
  float x = (across - 0.5) * 2.0 / w;
  return sqrt(max(0.0, 1.0 - x * x));
}
float weave(vec2 p) {
  p += vec2(noise(p * 0.012) - 0.5, noise(p * 0.012 + 30.0) - 0.5) * 9.0; // 결이 살짝 휜다
  vec2 q = p / PITCH;
  vec2 id = floor(q), f = fract(q);
  float s = mod(id.x + id.y, 2.0) * 2.0 - 1.0;
  float up = s * cos((f.y - 0.5) * 3.14159) * 0.5;
  float over = -s * cos((f.x - 0.5) * 3.14159) * 0.5;
  float a = yarn(f.x, q.y, id.x) * (0.75 + up);
  float b = yarn(f.y, q.x, id.y + 91.0) * (0.75 + over);
  return max(a, b);
}
vec3 shade(vec2 p) {
  float e = 0.45;
  float h = weave(p);
  vec2 g = vec2(weave(p + vec2(e, 0.0)) - h, weave(p + vec2(0.0, e)) - h) / e;
  vec3 L = normalize(LIGHT);
  float d = max(0.0, dot(normalize(vec3(-g * 0.62, 1.0)), L));
  float light = 0.60 + 0.34 * d + 0.28 * L.z;
  light *= mix(0.84, 1.0, smoothstep(0.05, 0.75, h));
  vec2 id = floor(p / PITCH);
  light *= 0.975 + 0.05 * h1(id.x) * h1(id.y + 9.0);
  light += (noise(p * 2.4) - 0.5) * 0.035;
  return vec3(0.975, 0.962, 0.935) * light;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_res.y * u_dpr - gl_FragCoord.y);
  vec3 c = vec3(0.0);
  for (int i = 0; i < 2; i++)
    for (int j = 0; j < 2; j++)
      c += shade((px + vec2(float(i), float(j)) * 0.5 - 0.25) / u_dpr);
  c *= 0.25;
  vec2 v = px / u_dpr / u_res - 0.5;
  c *= 1.0 - 0.10 * dot(v, v) * 2.0;
  gl_FragColor = vec4(c, 1.0);
}`;

const FOLDS = `${HEAD}
// 천의 큰 주름. 시간에 따라 바람이 스치듯 조금씩 흔들린다
float folds(vec2 p) {
  vec2 q = p / 620.0;
  q += vec2(sin(u_t * 0.31) * 0.10 + sin(u_t * 0.13) * 0.08, cos(u_t * 0.23) * 0.08);
  float bend = fbm(q * 0.8 + 3.0 + vec2(u_t * 0.012, 0.0)) * 1.6;
  float a = sin((q.x * 0.9 + q.y * 0.55 + bend) * 4.2 + sin(u_t * 0.27) * 0.35);
  return a * 0.5 + fbm(q * 1.6 + vec2(bend, u_t * 0.02)) * 1.1;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y * u_dpr - gl_FragCoord.y) / u_dpr;
  float E = 14.0;
  float F = folds(p);
  vec2 G = vec2(folds(p + vec2(E, 0.0)) - F, folds(p + vec2(0.0, E)) - F) / E * 27.0;
  vec3 L = normalize(LIGHT);
  float r = 0.62 * (dot(normalize(vec3(-G, 1.0)), L) - L.z);
  float grain = (h2(gl_FragCoord.xy) - 0.5) / 255.0; // 색 띠 방지
  float dark = clamp(-r * 1.1 + grain, 0.0, 0.5);
  float lit = clamp(r * 4.0 + grain, 0.0, 0.5);
  gl_FragColor = vec4(vec3(0.17, 0.16, 0.13) * dark + vec3(1.0, 0.995, 0.98) * lit, dark + lit);
}`;

/** 화면을 덮는 삼각형 하나에 셰이더를 건다 */
function setup(canvas: HTMLCanvasElement, frag: string) {
  const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("linen:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(prog, "u_res");
  const dpr = gl.getUniformLocation(prog, "u_dpr");
  const time = gl.getUniformLocation(prog, "u_t");
  return {
    draw(w: number, h: number, scale: number, t: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(res, w, h);
      gl.uniform1f(dpr, scale);
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    release: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

export function drawLinen(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  // 그린 결과를 보통 캔버스로 옮기고 WebGL은 바로 놓아준다
  const off = document.createElement("canvas");
  off.width = Math.round(w * dpr);
  off.height = Math.round(h * dpr);
  const gl = setup(off, WEAVE);
  if (!gl) return;
  gl.draw(w, h, dpr, 0);
  canvas.width = off.width;
  canvas.height = off.height;
  canvas.getContext("2d")!.drawImage(off, 0, 0);
  gl.release();
}

/** 천 바로 위에 주름 층을 얹는다. moving이 아니면 한 장만 그린다 */
export function runFolds(cloth: HTMLCanvasElement, moving: boolean) {
  const canvas = document.createElement("canvas");
  canvas.className = "linen-cloth";
  canvas.setAttribute("aria-hidden", "true");
  const gl = setup(canvas, FOLDS);
  if (!gl) return () => {};
  cloth.after(canvas);
  const SCALE = 0.25;
  let w = 0;
  let h = 0;
  let t = 0;
  let prev = 0;
  let frame = 0;
  const size = new ResizeObserver(() => {
    w = cloth.clientWidth;
    h = cloth.clientHeight;
    canvas.width = Math.max(1, Math.round(w * SCALE));
    canvas.height = Math.max(1, Math.round(h * SCALE));
    gl.draw(w, h, SCALE, t);
  });
  size.observe(cloth);
  const loop = (now: number) => {
    t += prev ? Math.min(0.05, (now - prev) / 1000) : 0;
    prev = now;
    gl.draw(w, h, SCALE, t);
    frame = requestAnimationFrame(loop);
  };
  // 첫 화면이 보일 때만 움직인다
  const view = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    prev = 0;
    if (e.isIntersecting && moving) frame = requestAnimationFrame(loop);
  });
  view.observe(cloth);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    view.disconnect();
    gl.release();
    canvas.remove();
  };
}
