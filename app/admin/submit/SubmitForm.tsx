"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { DISH_TAGS, RESTAURANT_TYPES, TEMPLATES, composeText, type Block, type Kind, type SectionDef } from "@/lib/admin/template";
import { submitDraft } from "./actions";

type Upload = { preview: string; state: "uploading" | "done" | "error"; path?: string; error?: string };
type Dish = { id: string; tag: string; name: string; text: string; photo?: string };

// 임시저장: 이 브라우저에 자동 저장 (사진은 이미 저장소에 올라간 것의 경로만 기억)
const SAVE_KEY = "gv-draft-autosave-v1";
type Saved = {
  kind: Kind;
  type: string;
  title: string;
  visitedAt: string;
  info: Record<string, string>;
  texts: Record<string, string>;
  secPhotos: Record<string, string[]>;
  dishes: Dish[];
  note: string;
  photos: Record<string, string>; // id → 저장소 경로
  at: number;
};
const photoSrc = (path: string) => `/api/admin/photo?p=${encodeURIComponent(path)}`;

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

const drink = (tag: string) => tag === "주류" || tag === "페어링";
const isImage = (f: File) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name);
const grow = (t: HTMLTextAreaElement, min: number) => {
  t.style.height = "auto";
  t.style.height = `${Math.max(t.scrollHeight, min)}px`;
};

export default function SubmitForm() {
  const [kind, setKind] = useState<Kind>("restaurant");
  const [type, setType] = useState("fine-dining");
  const [title, setTitle] = useState("");
  const [visitedAt, setVisitedAt] = useState("");
  const [info, setInfo] = useState<Record<string, string>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [secPhotos, setSecPhotos] = useState<Record<string, string[]>>({});
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [note, setNote] = useState("");
  const [uploads, setUploads] = useState<Record<string, Upload>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const restored = useRef(false);
  const [clearArm, setClearArm] = useState(false);

  // 처음 열 때 임시저장 불러오기
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const v = JSON.parse(raw) as Saved;
        const known = new Set(Object.keys(v.photos));
        setKind(v.kind);
        setType(v.type);
        setTitle(v.title);
        setVisitedAt(v.visitedAt);
        setInfo(v.info);
        setTexts(v.texts);
        setSecPhotos(Object.fromEntries(Object.entries(v.secPhotos).map(([k, ids]) => [k, ids.filter((id) => known.has(id))])));
        setDishes(v.dishes.map((d) => (d.photo && !known.has(d.photo) ? { ...d, photo: undefined } : d)));
        setNote(v.note);
        setUploads(Object.fromEntries(Object.entries(v.photos).map(([id, path]) => [id, { preview: photoSrc(path), state: "done" as const, path }])));
        setSavedAt(v.at);
      }
    } catch {
      localStorage.removeItem(SAVE_KEY);
    }
    restored.current = true;
  }, []);

  const tpl = TEMPLATES[kind];
  const setUp = (id: string, patch: Partial<Upload>) => setUploads((u) => ({ ...u, [id]: { ...u[id], ...patch } }));

  /** 사진들을 받아 업로드를 시작하고, 각 사진의 id 를 돌려준다 (3장씩 동시에) */
  function upload(files: File[]): string[] {
    const list = files.filter(isImage);
    const ids = list.map(() => crypto.randomUUID());
    setUploads((u) => {
      const next = { ...u };
      list.forEach((f, i) => (next[ids[i]] = { preview: URL.createObjectURL(f), state: "uploading" }));
      return next;
    });
    const queue = list.map((f, i) => [f, ids[i]] as const);
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const [file, id] = job;
        try {
          const blob = await shrink(file);
          if (blob.size > MAX_BYTES) throw new Error("용량 초과");
          const fd = new FormData();
          fd.append("file", blob, file.name.replace(/\.(heic|heif|png|webp)$/i, ".jpg"));
          const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
          const j = await res.json();
          if (!res.ok) throw new Error(j.error || "업로드 실패");
          setUp(id, { state: "done", path: j.path });
        } catch (e) {
          setUp(id, { state: "error", error: e instanceof Error ? e.message : "업로드 실패" });
        }
      }
    };
    Promise.all([worker(), worker(), worker()]);
    return ids;
  }

  const addSectionPhotos = (key: string, files: File[]) => {
    const ids = upload(files);
    setSecPhotos((s) => ({ ...s, [key]: [...(s[key] ?? []), ...ids] }));
  };
  const addDishPhotos = (files: File[]) => {
    const ids = upload(files);
    setDishes((d) => [...d, ...ids.map((photo) => ({ id: crypto.randomUUID(), tag: lastTag(), name: "", text: "", photo }))]);
  };
  // 새 꼭지는 바로 앞 꼭지와 같은 종류로 시작 (코스 요리가 이어지는 경우가 많다)
  const lastTag = () => dishes.at(-1)?.tag ?? DISH_TAGS[0];
  const setDish = (id: string, patch: Partial<Dish>) => setDishes((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const [dragId, setDragId] = useState<string | null>(null);
  const [grab, setGrab] = useState<string | null>(null);
  const moveDishTo = (from: string, to: string) =>
    setDishes((ds) => {
      const i = ds.findIndex((x) => x.id === from);
      const j = ds.findIndex((x) => x.id === to);
      if (i < 0 || j < 0 || i === j) return ds;
      const n = [...ds];
      n.splice(j, 0, n.splice(i, 1)[0]);
      return n;
    });

  const allIds = [...Object.values(secPhotos).flat(), ...dishes.map((d) => d.photo).filter((x): x is string => !!x)];
  const uploading = allIds.some((id) => uploads[id]?.state === "uploading");
  const failed = allIds.some((id) => uploads[id]?.state === "error");

  // 입력이 멈추고 0.8초 뒤 자동 저장
  useEffect(() => {
    if (!restored.current) return;
    const t = setTimeout(() => {
      const photos = Object.fromEntries(Object.entries(uploads).flatMap(([id, u]) => (u.state === "done" && u.path ? [[id, u.path]] : [])));
      const empty = !title.trim() && !note.trim() && !dishes.length && !Object.keys(photos).length && !Object.values(texts).some((x) => x.trim()) && !Object.values(info).some((x) => x.trim());
      if (empty) {
        localStorage.removeItem(SAVE_KEY);
        setSavedAt(null);
        return;
      }
      const at = Date.now();
      const v: Saved = { kind, type, title, visitedAt, info, texts, secPhotos, dishes, note, photos, at };
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(v));
        setSavedAt(at);
      } catch {
        /* 저장 공간 부족 등: 무시 */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [kind, type, title, visitedAt, info, texts, secPhotos, dishes, note, uploads]);

  function reset() {
    localStorage.removeItem(SAVE_KEY);
    setSavedAt(null);
    Object.values(uploads).forEach((u) => URL.revokeObjectURL(u.preview));
    setTitle("");
    setVisitedAt("");
    setInfo({});
    setTexts({});
    setSecPhotos({});
    setDishes([]);
    setNote("");
    setUploads({});
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const pic = (id?: string) => (id && uploads[id]?.state === "done" && uploads[id].path ? [{ path: uploads[id].path!, caption: "" }] : []);
    const blocks: Block[] = [];
    for (const s of tpl.sections) {
      if (s.dishes) {
        for (const d of dishes) blocks.push({ key: "dish", tag: d.tag, title: d.name.trim(), text: d.text, photos: pic(d.photo) });
      } else {
        blocks.push({ key: s.key, title: s.title, text: texts[s.key] ?? "", photos: (secPhotos[s.key] ?? []).flatMap(pic) });
      }
    }
    const cleanInfo = Object.fromEntries(tpl.info.map((f) => [f.key, (info[f.key] ?? "").trim()]).filter(([, v]) => v));
    const fullTitle = kind === "restaurant" && cleanInfo.original ? `${title.trim()} (${cleanInfo.original})` : title.trim();
    setMsg(null);
    start(async () => {
      const r = await submitDraft({
        kind,
        title: title.trim(),
        location: cleanInfo.location ?? cleanInfo.region ?? "",
        visitedAt,
        category: kind === "wine" ? "wine" : type,
        info: cleanInfo,
        blocks,
        text: composeText(kind, fullTitle, cleanInfo, blocks),
        note,
        photos: blocks.flatMap((b) => b.photos),
      });
      if (r.ok) {
        reset();
        setMsg({ ok: true, text: "전송 완료" });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setMsg({ ok: false, text: r.error });
    });
  }

  const filled = (s: SectionDef) => (s.dishes ? dishes.length > 0 : !!(texts[s.key]?.trim() || secPhotos[s.key]?.length));
  const line = "w-full h-10 bg-transparent border-b border-ink/15 outline-none focus:border-ink text-[15px] transition-colors placeholder:text-ink/25";
  const small = "block text-[12px] text-ink/45";
  const card = "bg-white/70 border border-ink/10 rounded-2xl";

  return (
    <form onSubmit={onSubmit} className="mt-8 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-8 lg:gap-12 items-start">
      <div className="space-y-5 min-w-0">
        {/* 기본 정보 */}
        <section className={`${card} px-6 md:px-10 py-8`}>
          <div className="flex flex-wrap gap-2">
            {[...RESTAURANT_TYPES, { value: "wine", label: "와인" }].map((c) => {
              const on = c.value === "wine" ? kind === "wine" : kind === "restaurant" && type === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => {
                    if (c.value === "wine") setKind("wine");
                    else {
                      setKind("restaurant");
                      setType(c.value);
                    }
                  }}
                  className={`h-8 px-3.5 rounded-full text-[13px] border transition-colors ${
                    on ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/60 hover:border-ink/40"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder={tpl.titleLabel}
            className="mt-7 w-full bg-transparent outline-none font-display text-[28px] md:text-[34px] leading-tight placeholder:text-ink/25"
          />

          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-5">
            {tpl.info.map((f) => (
              <label key={f.key} className={f.wide ? "col-span-2" : ""}>
                <span className={small}>{f.label}</span>
                <input value={info[f.key] ?? ""} onChange={(e) => setInfo((x) => ({ ...x, [f.key]: e.target.value }))} className={line} />
              </label>
            ))}
            <label>
              <span className={small}>{kind === "wine" ? "시음일" : "방문일"}</span>
              <input type="date" value={visitedAt} onChange={(e) => setVisitedAt(e.target.value)} className={`${line} text-ink/80`} />
            </label>
          </div>
        </section>

        {/* 블로그 글 구성대로의 칸 */}
        {tpl.sections.map((s) => (
          <section key={s.key} id={`sec-${s.key}`} className={`${card} px-6 md:px-10 py-7 scroll-mt-24`}>
            <h3 className="text-[15px] font-medium">{s.title}</h3>

            {s.dishes ? (
              <>
                {dishes.length > 0 && (
                  <ol className="mt-5 space-y-3">
                    {dishes.map((d, i) => (
                      <li
                        key={d.id}
                        // 입력칸이 아닌 곳(사진·여백)을 잡고 끌어서 순서를 바꾼다
                        draggable={grab === d.id}
                        onMouseDown={(e) => setGrab((e.target as HTMLElement).closest("input,textarea,button") ? null : d.id)}
                        onMouseUp={() => setGrab(null)}
                        onDragStart={(e) => {
                          setDragId(d.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", d.id);
                        }}
                        onDragOver={(e) => {
                          if (!dragId) return;
                          e.preventDefault();
                          if (dragId !== d.id) moveDishTo(dragId, d.id);
                        }}
                        onDrop={(e) => dragId && e.preventDefault()}
                        onDragEnd={() => {
                          setDragId(null);
                          setGrab(null);
                        }}
                        className={`relative flex items-stretch rounded-xl border bg-paper/60 overflow-hidden transition-[border-color,opacity] ${
                          dragId === d.id ? "opacity-40 border-ink/30" : "border-ink/10 focus-within:border-ink/30"
                        } ${grab === d.id ? "cursor-grabbing" : "cursor-grab"}`}
                      >
                        <div className="relative shrink-0 w-28 md:w-40">
                          {d.photo ? (
                            <Thumb u={uploads[d.photo]} className="absolute inset-0 !rounded-none pointer-events-none" />
                          ) : (
                            <div className="absolute inset-0 bg-ink/[0.04]" />
                          )}
                          <span className="absolute left-2 top-2 min-w-[22px] h-[22px] px-1.5 rounded-full bg-paper/90 text-[11px] leading-[22px] text-center tabular-nums shadow-sm">
                            {i + 1}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 min-h-[112px] md:min-h-[150px] pl-4 md:pl-5 pr-10 py-3">
                          <div className="flex flex-wrap gap-1.5 mb-1.5">
                            {DISH_TAGS.map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setDish(d.id, { tag: t })}
                                className={`h-6 px-2.5 rounded-full text-[12px] border transition-colors ${
                                  d.tag === t ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/50 hover:border-ink/40"
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                          <input
                            value={d.name}
                            onChange={(e) => setDish(d.id, { name: e.target.value })}
                            placeholder={drink(d.tag) ? "주류명" : "메뉴명"}
                            className={`${line} font-medium cursor-text`}
                          />
                          <textarea
                            value={d.text}
                            onChange={(e) => {
                              setDish(d.id, { text: e.target.value });
                              grow(e.currentTarget, 64);
                            }}
                            placeholder={drink(d.tag) ? "생산자 · 산지 · 음식과의 조화" : "조리 방식 · 식감 · 맛"}
                            rows={2}
                            className="mt-2 w-full bg-transparent outline-none text-[15px] leading-[1.8] resize-none cursor-text placeholder:text-ink/25"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setDishes((ds) => ds.filter((x) => x.id !== d.id))}
                          className="absolute right-2 top-2 w-7 h-7 rounded-full text-[12px] text-ink/35 hover:text-red-700 hover:bg-ink/5"
                          aria-label="빼기"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
                <div className="mt-5 flex gap-3">
                  <Drop onFiles={addDishPhotos} big={!dishes.length} label="사진 추가 · 여러 장 선택" />
                  <button
                    type="button"
                    onClick={() => setDishes((ds) => [...ds, { id: crypto.randomUUID(), tag: lastTag(), name: "", text: "" }])}
                    className="shrink-0 px-4 rounded-xl border border-ink/15 text-[13px] text-ink/60 hover:border-ink/40"
                  >
                    ＋ 메뉴 추가
                  </button>
                </div>
              </>
            ) : (
              <>
                {s.short ? (
                  <input
                    value={texts[s.key] ?? ""}
                    onChange={(e) => setTexts((x) => ({ ...x, [s.key]: e.target.value }))}
                    placeholder={s.placeholder}
                    className={`${line} mt-3`}
                  />
                ) : (
                  <textarea
                    value={texts[s.key] ?? ""}
                    onChange={(e) => {
                      setTexts((x) => ({ ...x, [s.key]: e.target.value }));
                      grow(e.currentTarget, 120);
                    }}
                    placeholder={s.placeholder}
                    className="mt-3 w-full min-h-[120px] bg-transparent outline-none text-[15px] leading-[1.9] resize-none placeholder:text-ink/25"
                  />
                )}
                {s.photos && (
                  <div className="mt-4">
                    {!!secPhotos[s.key]?.length && (
                      <ul className="mb-3 grid grid-cols-3 md:grid-cols-5 gap-2.5">
                        {secPhotos[s.key].map((id) => (
                          <li key={id} className="relative group">
                            <Thumb u={uploads[id]} className="w-full aspect-square" />
                            <button
                              type="button"
                              onClick={() => setSecPhotos((x) => ({ ...x, [s.key]: x[s.key].filter((y) => y !== id) }))}
                              className="absolute right-1.5 top-1.5 w-6 h-6 rounded-full bg-paper/90 text-[11px] shadow opacity-0 group-hover:opacity-100"
                              aria-label="빼기"
                            >
                              ✕
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Drop onFiles={(f) => addSectionPhotos(s.key, f)} label="사진 추가" />
                  </div>
                )}
              </>
            )}
          </section>
        ))}
      </div>

      {/* 오른쪽: 진행 · 메모 · 보내기 */}
      <aside className="lg:sticky lg:top-24 space-y-4">
        <nav className={`${card} p-5 hidden lg:block`}>
          <ol className="space-y-2.5 text-[14px]">
            {tpl.sections.map((s) => (
              <li key={s.key}>
                <a href={`#sec-${s.key}`} className="flex items-center justify-between text-ink/60 hover:text-ink">
                  <span>{s.title}</span>
                  <span className={`w-2 h-2 rounded-full ${filled(s) ? "bg-green" : "bg-ink/10"}`} />
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <label className={`${card} block p-5`}>
          <span className="text-[14px] font-medium">메모</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="mt-2 w-full bg-transparent outline-none text-[14px] leading-relaxed resize-none" />
        </label>
        {msg && <p className={`rounded-xl px-4 py-3 text-[14px] ${msg.ok ? "bg-green/10 text-green" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        {failed && <p className="text-[12px] text-red-700">업로드 실패한 사진은 제외됨</p>}
        <div className="flex items-center justify-between text-[12px] text-ink/40 px-1">
          <span>{savedAt ? `임시저장 ${new Date(savedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })}` : ""}</span>
          {savedAt && (
            <button type="button" onClick={() => (clearArm ? (reset(), setClearArm(false)) : setClearArm(true))} className={clearArm ? "text-red-700" : "hover:text-ink"}>
              {clearArm ? "한 번 더 누르면 비움" : "비우기"}
            </button>
          )}
        </div>
        <button type="submit" disabled={pending || uploading} className="w-full h-12 rounded-xl bg-ink text-paper text-[14px] disabled:opacity-40">
          {pending ? "전송 중…" : uploading ? "사진 업로드 중…" : "보내기"}
        </button>
      </aside>
    </form>
  );
}

function Thumb({ u, className = "" }: { u?: Upload; className?: string }) {
  return (
    <div className={`relative shrink-0 rounded-lg overflow-hidden bg-ink/5 ${className}`}>
      {u && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={u.preview} alt="" className="w-full h-full object-cover" />
      )}
      {u?.state === "uploading" && <span className="absolute inset-0 bg-paper/60 animate-pulse" />}
      {u?.state === "error" && (
        <span className="absolute inset-0 bg-red-700/70 text-paper text-[11px] flex items-center justify-center text-center px-1">{u.error}</span>
      )}
    </div>
  );
}

function Drop({ onFiles, label, big = false }: { onFiles: (f: File[]) => void; label: string; big?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
      onClick={() => ref.current?.click()}
      className={`flex-1 rounded-xl border border-dashed text-center cursor-pointer transition-colors text-[13px] ${big ? "py-10" : "py-3.5"} ${
        over ? "border-green bg-green/5" : "border-ink/20 text-ink/60 hover:border-ink/45 hover:text-ink"
      }`}
    >
      ＋ {label}
      <input
        ref={ref}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
