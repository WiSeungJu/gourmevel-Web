"use client";

import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { coverRect, Pt, Quad, quadToMatrix3d } from "./homography";
import { INTRO_KEY } from "./introScript";
import landscapeTrack from "./track-l.json";
import portraitTrack from "./track-p.json";

/** seated: 착석 → serving: 세팅 → served: 메뉴판 도착 → opening: 펼침 → done */
type Phase = "seated" | "serving" | "served" | "opening" | "done";
type Clip = "idle-a" | "service" | "idle-b" | "open";

const CLIPS: Clip[] = ["idle-a", "service", "idle-b", "open"];
const CLIP_OF: Record<Exclude<Phase, "done">, Clip> = {
  seated: "idle-a",
  serving: "service",
  served: "idle-b",
  opening: "open",
};
/** open 클립의 fps. 트래킹 데이터와 프레임을 맞추는 기준 */
const FPS = 36;
/** 렌더링된 속지의 세로/가로 비율 */
const PAGE_RATIO = 2.273 / 1.57;
/** 이 지점부터 속지가 화면 전체로 이어짐 (펼침 영상 진행률) */
const HANDOFF = 0.56;

const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * c * (c * (6 * c - 15) + 10);
};
const subscribePortrait = (cb: () => void) => {
  const m = matchMedia("(max-aspect-ratio: 1/1)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const noSubscribe = () => () => {};

/**
 * 홈 첫 방문 인트로. 테이블은 Blender 로 렌더링한 영상이고, 메뉴판이 펼쳐질 때
 * 영상 속 속지의 네 꼭짓점(track-*.json)에 실제 사이트 DOM 을 프레임 단위로 붙입니다.
 */
export default function TableIntro({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const skipped = useSyncExternalStore(
    noSubscribe,
    () => document.documentElement.classList.contains("intro-skip"),
    () => false
  );
  // 서버에서는 방향을 알 수 없으므로 hydration 이후에 영상을 붙임
  const layout = useSyncExternalStore<"l" | "p" | null>(
    subscribePortrait,
    () => (matchMedia("(max-aspect-ratio: 1/1)").matches ? "p" : "l"),
    () => null
  );
  // 다른 페이지로 들어온 뒤 홈으로 이동한 경우에는 재생하지 않음
  const [phase, setPhase] = useState<Phase>(pathname === "/" ? "seated" : "done");
  /** 실제로 첫 프레임이 나온 클립. 다음 클립이 준비될 때까지 이전 화면을 유지 */
  const [shown, setShown] = useState<Clip | null>(null);
  const active = phase !== "done" && !skipped;

  const siteRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const videos = useRef<Partial<Record<Clip, HTMLVideoElement | null>>>({});

  const finish = useCallback(() => {
    siteRef.current?.removeAttribute("style");
    try {
      localStorage.setItem(INTRO_KEY, String(Date.now()));
    } catch {}
    setPhase("done");
  }, []);

  // 인트로 동안 스크롤·포커스 잠금
  useLayoutEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const site = siteRef.current;
    root.classList.add("intro-lock");
    site?.setAttribute("inert", "");
    return () => {
      root.classList.remove("intro-lock");
      site?.removeAttribute("inert");
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, finish]);

  // 단계에 맞는 클립 재생. 자동재생이 막혀도(저전력 모드 등) 흐름은 이어지게 함
  useEffect(() => {
    if (!active || !layout) return;
    const clip = CLIP_OF[phase];
    const v = videos.current[clip];
    if (!v) return;
    let cancelled = false;
    v.currentTime = 0;
    v.play().catch(() => {
      if (cancelled) return;
      if (phase === "serving") setPhase("served");
      if (phase === "opening") finish();
    });
    return () => {
      cancelled = true;
      // 다음 클립의 첫 프레임이 나올 때까지 현재 프레임에 멈춰 있음
      v.pause();
    };
  }, [active, layout, phase, finish]);

  // 네트워크가 멈춰도 인트로에 갇히지 않게 함
  useEffect(() => {
    if (!active || (phase !== "serving" && phase !== "opening")) return;
    const t = setTimeout(() => (phase === "serving" ? setPhase("served") : finish()), 12000);
    return () => clearTimeout(t);
  }, [active, phase, finish]);

  useEffect(() => {
    if (phase === "served") menuButtonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // 펼침: 영상 프레임과 사이트 DOM 을 같은 틱에 그려 어긋나지 않게 함
  useEffect(() => {
    if (!active || phase !== "opening" || !layout) return;
    const v = videos.current.open;
    const site = siteRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!v || !site || !canvas || !ctx) return;
    const track = (layout === "p" ? portraitTrack : landscapeTrack) as Pt[][];
    window.scrollTo(0, 0);
    Object.assign(site.style, {
      position: "relative",
      zIndex: "110",
      overflow: "hidden",
      transformOrigin: "0 0",
      willChange: "transform",
      opacity: "0",
    });

    const draw = (time: number) => {
      if (!v.videoWidth) return;
      if (canvas.width !== v.videoWidth) {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
      }
      ctx.drawImage(v, 0, 0);
      setShown("open");

      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const last = track.length - 1;
      const f = Math.min(last, Math.max(0, Math.round(time * FPS)));
      const p = f / last;
      const z = ease((p - HANDOFF) / (1 - HANDOFF));
      const pageH = vw * PAGE_RATIO;
      const H = pageH + (Math.max(pageH, vh) - pageH) * z;
      const r = coverRect(vw, vh, v.videoWidth / v.videoHeight);
      const full: Pt[] = [[0, 0], [vw, 0], [vw, H], [0, H]];
      const quad = track[f].map(([x, y], i) => [
        (r.x + x * r.w) * (1 - z) + full[i][0] * z,
        (r.y + y * r.h) * (1 - z) + full[i][1] * z,
      ]) as Quad;
      site.style.height = `${H}px`;
      site.style.transform = z === 1 ? "none" : quadToMatrix3d(vw, H, quad);
      // 표지가 90° 이상 열린 뒤 속지에 인쇄가 떠오르듯 나타남
      site.style.opacity = String(ease((p - 0.36) / 0.16));
      site.style.filter = z < 1 ? `brightness(${0.96 + 0.04 * z})` : "none";
    };

    let raf = 0;
    let handle = 0;
    const rvfc = "requestVideoFrameCallback" in v;
    const onFrame = (_: number, meta: VideoFrameCallbackMetadata) => {
      draw(meta.mediaTime);
      handle = v.requestVideoFrameCallback(onFrame);
    };
    const onRaf = () => {
      if (v.readyState >= 2) draw(v.currentTime);
      raf = requestAnimationFrame(onRaf);
    };
    if (rvfc) handle = v.requestVideoFrameCallback(onFrame);
    else raf = requestAnimationFrame(onRaf);
    return () => {
      if (rvfc) v.cancelVideoFrameCallback(handle);
      cancelAnimationFrame(raf);
    };
  }, [active, phase, layout]);

  const start = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPhase("served");
    else setPhase("serving");
  };
  const open = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else setPhase("opening");
  };

  return (
    <>
      <div ref={siteRef}>{children}</div>

      {active && (
        <div className="intro" data-phase={phase} data-lenis-prevent role="dialog" aria-modal="true" aria-label="Gourmevel 테이블">
          <div className="intro-stage">
            <picture>
              <source media="(max-aspect-ratio: 1/1)" srcSet="/intro/poster-p.webp" />
              <img src="/intro/poster-l.webp" alt="" className="intro-media" data-on="true" fetchPriority="high" />
            </picture>
            {layout &&
              CLIPS.map((clip) => (
                <video
                  key={`${clip}-${layout}`}
                  ref={(el) => {
                    videos.current[clip] = el;
                  }}
                  className="intro-media"
                  data-on={shown === clip && clip !== "open"}
                  src={`/intro/${clip}-${layout}.mp4`}
                  muted
                  playsInline
                  preload="auto"
                  loop={clip.startsWith("idle")}
                  aria-hidden
                  tabIndex={-1}
                  // loop 영상은 되감을 때마다 playing 이 다시 발생하므로 현재 단계의 클립만 반영
                  onPlaying={() => clip !== "open" && clip === CLIP_OF[phase] && setShown(clip)}
                  onEnded={() => {
                    if (clip === "service") setPhase((p) => (p === "serving" ? "served" : p));
                    if (clip === "open") finish();
                  }}
                />
              ))}
            <canvas ref={canvasRef} className="intro-media" data-on={shown === "open"} aria-hidden />
          </div>
          <div className="intro-shade" />

          <div className="intro-mark">
            <span className="wordmark w-full" />
          </div>
          {(phase === "seated" || phase === "served") && (
            <span key={phase} className="intro-cue kicker" aria-hidden>
              <span className="intro-cue-click">Click</span>
              <span className="intro-cue-tap">Tap</span>
            </span>
          )}

          {phase === "seated" && <button className="intro-hit" aria-label="테이블 세팅 시작" onClick={start} />}
          {phase === "served" && <button ref={menuButtonRef} className="intro-hit" aria-label="메뉴판 펼치기" onClick={open} />}
          {phase !== "opening" && (
            <button onClick={finish} className="intro-skip-btn">
              건너뛰기
            </button>
          )}
        </div>
      )}
    </>
  );
}
