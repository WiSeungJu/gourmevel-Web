"use client";

import { useRef, useState, useTransition } from "react";
import { submitDraft } from "./actions";

type Photo = {
  id: string;
  name: string;
  preview: string;
  caption: string;
  state: "uploading" | "done" | "error";
  path?: string;
  error?: string;
};

const LONG_EDGE = 2400; // 사이트에 쓰기 충분한 크기
const MAX_BYTES = 4.2 * 1024 * 1024;

/** 브라우저에서 사진을 줄여 JPEG 로. 못 읽는 형식(HEIC 등)이면 원본을 그대로 보낸다 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONG_EDGE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    for (const q of [0.88, 0.8, 0.7]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
  } catch {
    /* 아래에서 원본 사용 */
  }
  return file;
}

export default function SubmitForm({ categories }: { categories: { value: string; label: string }[] }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [drag, setDrag] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (id: string, patch: Partial<Photo>) => setPhotos((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  async function addFiles(files: FileList | File[]) {
    const list = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    const added = list.map((f) => ({
      id: crypto.randomUUID(),
      name: f.name,
      preview: URL.createObjectURL(f),
      caption: "",
      state: "uploading" as const,
    }));
    setPhotos((ps) => [...ps, ...added]);
    // 한 번에 3장씩 올린다
    const queue = list.map((f, i) => [f, added[i].id] as const);
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const [file, id] = job;
        try {
          const blob = await shrink(file);
          if (blob.size > MAX_BYTES) throw new Error("사진이 너무 커요. JPG로 바꿔서 올려주세요.");
          const fd = new FormData();
          fd.append("file", blob, file.name.replace(/\.(heic|heif|png|webp)$/i, ".jpg"));
          const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
          const j = await res.json();
          if (!res.ok) throw new Error(j.error || "올리기 실패");
          update(id, { state: "done", path: j.path });
        } catch (e) {
          update(id, { state: "error", error: e instanceof Error ? e.message : "올리기 실패" });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  const move = (i: number, d: -1 | 1) =>
    setPhotos((ps) => {
      const j = i + d;
      if (j < 0 || j >= ps.length) return ps;
      const next = [...ps];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const uploading = photos.some((p) => p.state === "uploading");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setMsg(null);
    start(async () => {
      const r = await submitDraft({
        title: String(f.get("title") ?? ""),
        location: String(f.get("location") ?? ""),
        visitedAt: String(f.get("visitedAt") ?? ""),
        category: String(f.get("category") ?? ""),
        text: String(f.get("text") ?? ""),
        note: String(f.get("note") ?? ""),
        photos: photos.filter((p) => p.state === "done" && p.path).map((p) => ({ path: p.path!, caption: p.caption })),
      });
      if (r.ok) {
        formRef.current?.reset();
        photos.forEach((p) => URL.revokeObjectURL(p.preview));
        setPhotos([]);
        setMsg({ ok: true, text: "보냈어요! 고메블이 확인하고 다듬을게요." });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setMsg({ ok: false, text: r.error });
    });
  }

  const field = "w-full h-11 px-3 border border-ink/20 bg-white/60 outline-none focus:border-ink text-[15px]";

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-10 space-y-8">
      {msg && (
        <p className={`rounded-lg px-4 py-3 text-[14px] ${msg.ok ? "bg-green/10 text-green" : "bg-red-50 text-red-700"}`}>{msg.text}</p>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        <label className="block md:col-span-2">
          <span className="text-[13px] text-ink/60">식당·와인 이름 *</span>
          <input name="title" required placeholder="예: 스시사카바 산" className={`${field} mt-1.5`} />
        </label>
        <label className="block">
          <span className="text-[13px] text-ink/60">지역</span>
          <input name="location" placeholder="예: 서울 신사" className={`${field} mt-1.5`} />
        </label>
        <label className="block">
          <span className="text-[13px] text-ink/60">방문일</span>
          <input name="visitedAt" type="date" className={`${field} mt-1.5`} />
        </label>
        <label className="block">
          <span className="text-[13px] text-ink/60">종류</span>
          <select name="category" defaultValue="fine-dining" className={`${field} mt-1.5`}>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <p className="text-[13px] text-ink/60">사진</p>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            addFiles(e.dataTransfer.files);
          }}
          onClick={() => fileRef.current?.click()}
          className={`mt-1.5 border border-dashed rounded-xl px-6 py-10 text-center cursor-pointer transition-colors ${
            drag ? "border-green bg-green/5" : "border-ink/25 hover:border-ink/50"
          }`}
        >
          <p className="text-[15px]">사진을 여기로 끌어다 놓거나 눌러서 고르세요</p>
          <p className="text-[12px] text-ink/45 mt-1.5">여러 장 한꺼번에 가능 · 순서는 아래에서 바꿀 수 있어요 · 첫 장이 대표 사진</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {photos.length > 0 && (
          <ul className="mt-4 space-y-3">
            {photos.map((p, i) => (
              <li key={p.id} className="flex gap-3 items-start border border-ink/10 rounded-lg p-2.5 bg-white/50">
                <div className="relative w-24 h-24 shrink-0 bg-ink/5 rounded overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="" className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 text-[10px] bg-ink text-paper px-1.5 py-0.5 rounded">대표</span>}
                  {p.state === "uploading" && (
                    <span className="absolute inset-0 bg-paper/70 flex items-center justify-center text-[11px]">올리는 중…</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <textarea
                    value={p.caption}
                    onChange={(e) => update(p.id, { caption: e.target.value })}
                    placeholder="이 사진 설명 (요리 이름, 맛, 페어링 등 · 비워도 돼요)"
                    rows={3}
                    className="w-full px-3 py-2 border border-ink/15 bg-transparent outline-none focus:border-ink text-[14px] resize-y"
                  />
                  {p.state === "error" && <p className="text-[12px] text-red-700 mt-1">{p.error}</p>}
                </div>
                <div className="flex flex-col gap-1 text-[13px] text-ink/50">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-2 py-1 hover:text-ink disabled:opacity-30" aria-label="위로">
                    ↑
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} className="px-2 py-1 hover:text-ink disabled:opacity-30" aria-label="아래로">
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(p.preview);
                      setPhotos((ps) => ps.filter((x) => x.id !== p.id));
                    }}
                    className="px-2 py-1 hover:text-red-700"
                    aria-label="빼기"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="block">
        <span className="text-[13px] text-ink/60">글 초안</span>
        <textarea
          name="text"
          rows={16}
          placeholder={"자유롭게 적어주세요. 문단은 빈 줄로 나눠주면 돼요.\n\n분위기, 코스 흐름, 인상 깊었던 요리, 와인 페어링, 가격, 총평 등"}
          className="mt-1.5 w-full px-4 py-3 border border-ink/20 bg-white/60 outline-none focus:border-ink text-[15px] leading-relaxed resize-y"
        />
      </label>

      <label className="block">
        <span className="text-[13px] text-ink/60">고메블에게 메모 (사이트에 안 보여요)</span>
        <textarea name="note" rows={3} placeholder="예약 팁, 같이 간 사람, 확인 필요한 내용 등" className="mt-1.5 w-full px-4 py-3 border border-ink/20 bg-white/60 outline-none focus:border-ink text-[14px] resize-y" />
      </label>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || uploading}
          className="h-12 px-8 bg-ink text-paper text-[14px] disabled:opacity-40"
        >
          {pending ? "보내는 중…" : uploading ? "사진 올리는 중…" : "초안 보내기"}
        </button>
        {photos.some((p) => p.state === "error") && <p className="text-[12px] text-red-700">빨간 표시 사진은 빠진 채로 보내져요</p>}
      </div>
    </form>
  );
}
