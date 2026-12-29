/**
 * 점 구름 (WebGL). pos 0 = 물결(공명), 1 = 두 흐름이 하나로(융합), 2 = 입체 마름모(본질).
 * 사이 값이면 점마다 조금씩 시차를 두고 흩어졌다가 다음 모양으로 모인다.
 */
const VERT = `
attribute vec4 a_seed;   // 0..1 난수
attribute vec3 a_ring;   // 각도, 반지름, -
attribute vec3 a_octa;   // 마름모 표면 위치
uniform float u_t, u_pos, u_aspect, u_px, u_fit;
varying float v_alpha;
varying float v_green;

float seg(float p) {
  float d = a_seed.x * 0.4;
  return smoothstep(d, d + 0.6, clamp(p, 0.0, 1.0));
}
vec3 spin(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
}
void main() {
  float strand = step(0.5, a_seed.y);

  float r = a_ring.y;
  float wave = sin(r * 8.0 - u_t * 2.0);
  vec3 p0 = vec3(cos(a_ring.x) * r, wave * 0.17 * (1.15 - r * 0.45), sin(a_ring.x) * r);
  p0 = spin(p0, u_t * 0.06);

  float x = a_seed.z * 3.4 - 1.7;
  float amp = mix(0.66, 0.05, smoothstep(-1.3, 1.1, x));
  float ph = x * 2.6 - u_t * 0.8 + strand * 3.14159;
  float tube = 0.11 * sqrt(a_seed.w);
  float ta = a_seed.x * 6.28318;
  vec3 p1 = vec3(x, sin(ph) * amp + cos(ta) * tube, cos(ph) * amp + sin(ta) * tube);

  vec3 p2 = spin(a_octa, u_t * 0.35);

  float k1 = seg(u_pos), k2 = seg(u_pos - 1.0);
  vec3 p = mix(mix(p0, p1, k1), p2, k2);
  float burst = sin(3.14159 * k1) + sin(3.14159 * k2);
  vec3 dir = normalize(a_seed.xyz - 0.5 + 0.001);
  p += dir * burst * (0.25 + 0.45 * a_seed.w);

  float tilt = mix(mix(0.62, 0.22, k1), 0.2, k2);
  float c = cos(tilt), s = sin(tilt);
  p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);

  float persp = 4.2 / (4.2 - p.z);
  vec2 q = p.xy * persp * u_fit;
  gl_Position = vec4(q.x / u_aspect, q.y, 0.0, 1.0);
  float depth = clamp((p.z + 1.5) / 3.0, 0.0, 1.0);
  gl_PointSize = u_px * mix(1.3, 3.1, depth) * mix(0.8, 1.2, a_seed.w);
  v_alpha = mix(0.22, 0.95, depth);
  v_green = strand;
}`;

const FRAG = `
precision mediump float;
varying float v_alpha;
varying float v_green;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = v_alpha * (1.0 - smoothstep(0.36, 0.5, d));
  vec3 col = mix(vec3(0.133, 0.133, 0.125), vec3(0.20, 0.42, 0.27), v_green);
  gl_FragColor = vec4(col * a, a);
}`;

function build(n: number) {
  const data = new Float32Array(n * 10);
  const V = [
    [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1],
  ];
  const H = 1.25;
  const R = 0.95;
  for (let i = 0; i < n; i++) {
    const o = i * 10;
    for (let j = 0; j < 4; j++) data[o + j] = Math.random();
    // 동심원: 바깥 고리일수록 점이 많게
    const ring = Math.ceil(Math.sqrt(Math.random()) * 24) / 24;
    data[o + 4] = Math.random() * Math.PI * 2;
    data[o + 5] = ring * 1.55;
    // 마름모: 절반은 모서리, 절반은 면
    const f = Math.floor(Math.random() * 4);
    const up = Math.random() < 0.5 ? 1 : -1;
    const A = V[f];
    const B = V[(f + 1) % 4];
    let a = Math.random();
    let b = Math.random();
    if (a + b > 1) { a = 1 - a; b = 1 - b; }
    let c = 1 - a - b;
    if (Math.random() < 0.55) {
      const t = Math.random();
      if (Math.random() < 0.67) { a = t; b = 0; c = 1 - t; } else { a = t; b = 1 - t; c = 0; }
    }
    data[o + 7] = (A[0] * a + B[0] * b) * R;
    data[o + 8] = up * c * H;
    data[o + 9] = (A[2] * a + B[2] * b) * R;
  }
  return data;
}

export type Dots = { draw: (time: number, pos: number) => void; resize: () => void; destroy: () => void };

export function createDots(canvas: HTMLCanvasElement): Dots | null {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("dots:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const n = window.innerWidth < 768 ? 4200 : 7500;
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, build(n), gl.STATIC_DRAW);
  const attr = (name: string, size: number, offset: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 40, offset * 4);
  };
  attr("a_seed", 4, 0);
  attr("a_ring", 3, 4);
  attr("a_octa", 3, 7);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uT = u("u_t"), uPos = u("u_pos"), uAspect = u("u_aspect"), uPx = u("u_px"), uFit = u("u_fit");

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uAspect, w / h);
    gl.uniform1f(uPx, dpr);
    gl.uniform1f(uFit, Math.min(0.68, (w / h) * 0.52));
  };
  resize();
  return {
    resize,
    draw(time, pos) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, time);
      gl.uniform1f(uPos, pos);
      gl.drawArrays(gl.POINTS, 0, n);
    },
    destroy() {
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    },
  };
}
