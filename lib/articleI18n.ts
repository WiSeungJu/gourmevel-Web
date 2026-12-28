// 리뷰 글 번역: 글마다 "한국어 원문 → 번역" 사전 파일(content/i18n/{lang}/{id}.json)을 두고,
// 블로그에서 실시간으로 읽은 글의 문장을 사전으로 바꿔 끼운다.
// 사전에 없는 문장(블로그에서 새로 고친 문장 등)은 한국어 그대로 남는다.

import type { Block, NaverArticle, Run } from "@/lib/naverArticle";

export const LOCALES = ["en", "ja", "zh"] as const;
export type Locale = (typeof LOCALES)[number];
export type AnyLocale = Locale | "ko";

export const LOCALE_INFO: Record<AnyLocale, { label: string; html: string; og: string }> = {
  ko: { label: "한국어", html: "ko", og: "ko_KR" },
  en: { label: "English", html: "en", og: "en_US" },
  ja: { label: "日本語", html: "ja", og: "ja_JP" },
  zh: { label: "简体中文", html: "zh-Hans", og: "zh_CN" },
};

export const isLocale = (s: string): s is Locale => (LOCALES as readonly string[]).includes(s);

export type Dict = Record<string, string>;
export type TranslationFile = { id: string; title?: string; t: Dict };

const HANGUL = /[가-힣]/;

/** 굵은 글씨는 **…**, 줄바꿈은 \n 으로 적은 한 덩어리 글 */
export function linesToText(lines: Run[][]): string {
  return lines
    .map((l) =>
      l
        .map((r) => (r.bold && r.text.trim() ? `**${r.text}**` : r.text))
        .join("")
        .replace(/\*\*\*\*/g, ""),
    )
    .join("\n");
}

export function textToLines(s: string): Run[][] {
  return s.split("\n").map((line) => {
    if (!line.trim()) return [];
    const runs: Run[] = [];
    line.split(/(\*\*[^*]+\*\*)/).forEach((part) => {
      if (!part) return;
      const m = part.match(/^\*\*([^*]+)\*\*$/);
      runs.push(m ? { text: m[1], bold: true } : { text: part });
    });
    return runs;
  });
}

/** 번역이 필요한 문장(한글이 들어간 것)만 순서대로 모은다 */
export function articleSegments(a: NaverArticle): string[] {
  const out: string[] = [];
  const add = (s?: string) => {
    if (s && HANGUL.test(s) && !out.includes(s)) out.push(s);
  };
  add(a.title);
  add(a.description);
  const place = (p?: NaverArticle["place"]) => {
    add(p?.name);
    add(p?.address);
  };
  place(a.place);
  for (const b of a.blocks) {
    switch (b.type) {
      case "p":
        add(linesToText(b.lines));
        break;
      case "h":
        add(b.text);
        break;
      case "img":
        add(b.image.caption);
        break;
      case "gallery":
        b.images.forEach((i) => add(i.caption));
        break;
      case "quote":
        add(b.text);
        add(b.cite);
        break;
      case "place":
        place(b.place);
        break;
      case "spec":
        b.rows.forEach(([k, v]) => (add(k), add(v)));
        add(b.image?.caption);
        break;
      case "notes":
        b.items.forEach((it) => (add(it.label), add(linesToText(it.lines))));
        break;
      case "stat":
        b.items.forEach((it) => (add(it.label), add(it.value)));
        break;
      case "venue":
        add(b.name);
        add(b.sub);
        add(b.address);
        break;
      case "dish":
        add(b.name);
        add(b.sub);
        add(linesToText(b.lines));
        b.images.forEach((i) => add(i.caption));
        break;
    }
  }
  return out;
}

/** 사전으로 글 전체를 바꿔 끼운 사본 */
export function translateArticle(a: NaverArticle, dict: Dict): NaverArticle {
  const t = (s?: string) => (s === undefined ? s : (dict[s] ?? s));
  const tl = (lines: Run[][]) => {
    const src = linesToText(lines);
    return dict[src] ? textToLines(dict[src]) : lines;
  };
  const tp = <P extends NaverArticle["place"]>(p: P): P =>
    p ? ({ ...p, name: t(p.name)!, address: t(p.address) } as P) : p;
  const ti = <I extends { caption?: string }>(i: I): I => ({ ...i, caption: t(i.caption) });

  const blocks: Block[] = a.blocks.map((b): Block => {
    switch (b.type) {
      case "p":
        return { ...b, lines: tl(b.lines) };
      case "h":
        return { ...b, text: t(b.text)! };
      case "img":
        return { ...b, image: ti(b.image) };
      case "gallery":
        return { ...b, images: b.images.map(ti) };
      case "quote":
        return { ...b, text: t(b.text)!, cite: t(b.cite) };
      case "place":
        return { ...b, place: tp(b.place) };
      case "spec":
        return { ...b, rows: b.rows.map(([k, v]) => [t(k)!, t(v)!] as [string, string]), image: b.image && ti(b.image) };
      case "notes":
        return { ...b, items: b.items.map((it) => ({ label: t(it.label)!, lines: tl(it.lines) })) };
      case "stat":
        return { ...b, items: b.items.map((it) => ({ label: t(it.label)!, value: t(it.value)! })) };
      case "venue":
        return { ...b, name: t(b.name)!, sub: t(b.sub), address: t(b.address) };
      case "dish":
        return { ...b, name: t(b.name)!, sub: t(b.sub), lines: tl(b.lines), images: b.images.map(ti) };
      default:
        return b;
    }
  });
  return { ...a, title: t(a.title)!, description: t(a.description)!, place: tp(a.place), blocks };
}

/** 번역 파일 읽기 (빌드·서버에서만) */
export async function loadTranslation(lang: Locale, id: string): Promise<TranslationFile | null> {
  if (!/^\d{6,}$/.test(id)) return null;
  try {
    const mod = await import(`@/content/i18n/${lang}/${id}.json`);
    return (mod.default ?? mod) as TranslationFile;
  } catch {
    return null;
  }
}
