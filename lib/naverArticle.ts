// 네이버 블로그 글 본문을 가져와 사이트용 블록 구조로 변환
// (SmartEditor ONE 마크업: .se-main-container > .se-component.se-{text|image|imageGroup|quotation|horizontalLine|placesMap})

import { parse, HTMLElement } from "node-html-parser";
import { NAVER_BLOG_ID, NAVER_BLOG_URL } from "@/sanity/lib/naver";

export type Run = { text: string; bold?: boolean };
export type Img = { src: string; width: number; height: number; caption?: string };
export type Place = {
  name: string;
  address?: string;
  tel?: string;
  latitude?: number;
  longitude?: number;
  placeUrl?: string;
  bookingUrl?: string;
};

export type Block =
  | { type: "p"; lines: Run[][] }
  | { type: "h"; level: 2 | 3; text: string }
  | { type: "img"; image: Img }
  | { type: "gallery"; images: Img[] }
  | { type: "quote"; text: string; cite?: string }
  | { type: "hr" }
  | { type: "place"; place: Place }
  /** "와인명: … / 빈티지: …" 같은 정보 목록 (사진이 앞에 있으면 함께) */
  | { type: "spec"; image?: Img; rows: [string, string][] }
  /** 테이스팅 노트: 굵은 항목명(Appearance, Nose…)과 설명 */
  | { type: "notes"; items: { label: string; lines: Run[][] }[] }
  /** 굵게 따로 적은 "시음 적기 : 2027 - 2032" 같은 한 줄 */
  | { type: "stat"; items: { label: string; value: string }[] }
  /** 글 앞쪽 "가게 이름 (원어 이름) + 주소 :" 묶음 */
  | { type: "venue"; name: string; sub?: string; address?: string }
  /** 코스 글의 "사진 + 굵은 요리명 + 설명" 묶음 */
  | { type: "dish"; kind: "dish" | "pairing"; drink?: Drink; no?: number; name: string; sub?: string; images: Img[]; lines: Run[][] };

export interface NaverArticle {
  id: string;
  title: string;
  category?: string;
  publishedAt?: string;
  cover?: string;
  blocks: Block[];
  place?: Place;
  /** "총평" 섹션의 글 — 요약 박스와 검색 설명에 사용 */
  verdict?: string;
  /** 글 끝 해시태그 — 본문에서 빼고 검색 키워드로 사용 */
  tags: string[];
  /** 코스로 나오는 집인지 (파인다이닝·오마카세). 아니면 단품 */
  course: boolean;
  description: string;
  naverUrl: string;
}

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; GourmevelSite/1.0)",
  Referer: `https://m.blog.naver.com/${NAVER_BLOG_ID}`,
};

const squash = (s: string) => s.replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ").trim();

/** 네이버 이미지 크기 프리셋으로 교체 (w966이 가장 큰 공개 프리셋) */
export const naverImage = (src: string, w = "w966") =>
  src.replace(/\?type=[^&]*$/, "") + `?type=${w}`;

/** 화면 가득 쓰는 큰 사진(2000px): postfiles 도메인에서만 제공, 리퍼러 없이 불러야 함 */
export const naverLarge = (src: string) =>
  src.replace(/^https:\/\/[^/]+/, "https://postfiles.pstatic.net").replace(/\?type=[^&]*$/, "") + "?type=w2000";

function json<T>(raw?: string): T | undefined {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function fontSize(el: HTMLElement): number {
  let max = 0;
  for (const span of el.querySelectorAll("span")) {
    const m = span.getAttribute("class")?.match(/se-fs-fs(\d+)/);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

function image(mod: HTMLElement): Img | undefined {
  const link = mod.querySelector("a.__se_image_link");
  const data = json<{ src?: string; originalWidth?: string; originalHeight?: string }>(link?.getAttribute("data-linkdata"));
  const img = mod.querySelector("img");
  const src = data?.src || img?.getAttribute("data-lazy-src") || img?.getAttribute("src");
  if (!src) return undefined;
  return {
    src: naverImage(src),
    width: Number(data?.originalWidth || img?.getAttribute("data-width")) || 1200,
    height: Number(data?.originalHeight || img?.getAttribute("data-height")) || 800,
  };
}

function caption(comp: HTMLElement): string | undefined {
  const c = squash(comp.querySelector(".se-caption")?.text || "");
  return c || undefined;
}

function runsOf(p: HTMLElement): Run[] {
  const runs: Run[] = [];
  for (const span of p.querySelectorAll("span")) {
    if (span.querySelector("span")) continue;
    const text = span.text.replace(/[\u200b\ufeff]/g, "");
    if (!text) continue;
    const bold =
      !!span.closest("b") || !!span.querySelector("b") || /font-weight:\s*(bold|[6-9]00)/.test(span.getAttribute("style") || "");
    runs.push(bold ? { text, bold } : { text });
  }
  return runs;
}

/** 한 텍스트 컴포넌트 안에 소제목 줄과 본문 줄이 섞여 있을 수 있어, 줄 단위로 나눠 담는다 */
function textBlocks(comp: HTMLElement): Block[] {
  const out: Block[] = [];
  let lines: Run[][] = [];
  const flush = () => {
    while (lines.length && !lines[0].length) lines.shift();
    while (lines.length && !lines[lines.length - 1].length) lines.pop();
    if (lines.length) out.push({ type: "p", lines });
    lines = [];
  };
  for (const p of comp.querySelectorAll("p.se-text-paragraph")) {
    const runs = runsOf(p);
    const flat = squash(runs.map((r) => r.text).join(""));
    const size = fontSize(p);
    if (flat && size >= 19 && flat.length < 60) {
      flush();
      out.push({ type: "h", level: size >= 24 ? 2 : 3, text: flat });
    } else {
      lines.push(flat ? runs : []);
    }
  }
  flush();
  return out;
}

function placeFrom(comp: HTMLElement): Place | undefined {
  const d = json<Record<string, string>>(comp.querySelector("a.se-map-info")?.getAttribute("data-linkdata"));
  if (!d?.name) return undefined;
  return {
    name: d.name,
    address: d.address || undefined,
    tel: d.tel || undefined,
    latitude: d.latitude ? Number(d.latitude) : undefined,
    longitude: d.longitude ? Number(d.longitude) : undefined,
    placeUrl: d.placeId ? `https://m.place.naver.com/place/${d.placeId}` : undefined,
    bookingUrl: d.bookingUrl || undefined,
  };
}

/** 문서 안 가장 큰 소제목을 h2로, 그보다 작은 소제목을 h3로 맞춘다 (와인 글은 19pt가 최대) */
function normalizeHeadings(blocks: Block[]) {
  const hs = blocks.filter((b): b is Extract<Block, { type: "h" }> => b.type === "h");
  if (hs.length && hs.every((h) => h.level === 3)) hs.forEach((h) => (h.level = 2));
}

/** 본문 첫 소제목 앞의 "가게 이름 (원어명)" 같은 장식용 제목 줄은 h1과 겹치므로 버린다 */
const KV = /^([^:：]{1,12}?)\s*[:：]\s*(.+)$/;

/** 정보 목록 · 테이스팅 노트 · 굵은 한 줄 수치를 알아본다 */
const NOTE_SECTION = /테이스팅|tasting|시음\s*노트/i;
const NOTE_WORD = /^(appearance|colou?r|nose|aroma|palate|taste|finish|overall|conclusion|외관|색|향|맛|피니시|여운|총평)$/i;

function structureBlocks(blocks: Block[], inNotes = false): Block[] {
  const out: Block[] = [];
  let noteSection = inNotes;
  for (const b of blocks) {
    if (b.type === "h" && b.level === 2) noteSection = NOTE_SECTION.test(b.text);
    if (b.type !== "p") {
      out.push(b);
      continue;
    }
    const lines = trimLines(b.lines);

    // 1) "항목: 값" 줄이 3줄 이상 이어지면 → 정보 목록 (앞뒤 글은 그대로)
    const isKV = (l: Run[]) => l.length > 0 && KV.test(lineText(l)) && !isBoldLine(l) && lineText(l).length <= 80;
    let s0 = -1;
    let k = 0;
    for (let i = 0; i < lines.length; i++) {
      let j = i;
      while (j < lines.length && isKV(lines[j])) j++;
      if (j - i >= 3) {
        s0 = i;
        k = j;
        break;
      }
    }
    if (s0 >= 0) {
      const rows = lines.slice(s0, k).map((l) => {
        const m = lineText(l).match(KV)!;
        return [m[1].trim(), m[2].trim()] as [string, string];
      });
      const pre = trimLines(lines.slice(0, s0));
      if (pre.length) out.push({ type: "p", lines: pre });
      const prev = out[out.length - 1];
      const image = !pre.length && prev?.type === "img" ? (out.pop() as Extract<Block, { type: "img" }>).image : undefined;
      out.push({ type: "spec", image, rows });
      const rest = trimLines(lines.slice(k));
      if (rest.length) out.push(...structureBlocks([{ type: "p", lines: rest }], noteSection));
      continue;
    }

    // 2) 짧은 굵은 줄이 2개 이상 항목 제목처럼 쓰였으면 → 테이스팅 노트
    const isLabel = (i: number) =>
      isBoldLine(lines[i]) && lineText(lines[i]).length <= 24 && !KV.test(lineText(lines[i])) && !!lines[i + 1]?.length;
    const labels = lines.map((_, i) => i).filter(isLabel);
    if (labels.length >= 2 && (noteSection || labels.every((i) => NOTE_WORD.test(lineText(lines[i]))))) {
      const pre = trimLines(lines.slice(0, labels[0]));
      if (pre.length) out.push({ type: "p", lines: pre });
      const items = labels.map((li, j) => ({
        label: lineText(lines[li]),
        lines: trimLines(lines.slice(li + 1, labels[j + 1] ?? lines.length)),
      }));
      out.push({ type: "notes", items });
      continue;
    }

    // 3) 굵은 "항목 : 값" 한 줄 → 강조 수치, 앞뒤 글은 그대로
    let cur: Run[][] = [];
    let split = false;
    for (const l of lines) {
      const t = lineText(l);
      const m = isBoldLine(l) ? t.match(KV) : null;
      if (m && m[2].length <= 30) {
        if (trimLines(cur).length) out.push({ type: "p", lines: trimLines(cur) });
        const item = { label: m[1].trim(), value: m[2].trim() };
        const last = out[out.length - 1];
        // 연달아 나오는 수치(런치/디너 가격 등)는 한 상자로
        if (last?.type === "stat" && !trimLines(cur).length) last.items.push(item);
        else out.push({ type: "stat", items: [item] });
        cur = [];
        split = true;
      } else cur.push(l);
    }
    if (!split) out.push(b);
    else if (trimLines(cur).length) out.push({ type: "p", lines: trimLines(cur) });
  }
  return out;
}

/** 소제목 바로 뒤에 "주소 :" 줄이 오면 가게 이름표로 묶는다 */
function venueBlocks(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const next = blocks[i + 1];
    if (b.type === "h" && next?.type === "p") {
      const lines = trimLines(next.lines);
      const addr = lines.length ? lineText(lines[0]).match(/^주소\s*[:：]\s*(.+)$/) : null;
      if (addr) {
        // "오프닝 (OPNNG)" · "사토시 - さとし" · "라벤더 Lavender" → 이름과 원어 이름
        const t = b.text.trim();
        const m =
          t.match(/^(.*?)\s*\(([^)]+)\)\s*$/) ||
          t.match(/^(.+?)\s+[-–—]\s+(.+)$/) ||
          t.match(/^([가-힣0-9][가-힣0-9\s&]*?)\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9\s'’&.]*)$/);
        out.push({ type: "venue", name: m?.[1]?.trim() || t, sub: m?.[2]?.trim(), address: addr[1] });
        const rest = trimLines(lines.slice(1));
        if (rest.length) out.push({ type: "p", lines: rest });
        i++;
        // 이름표 자체에 위아래 선이 있으므로 바로 뒤 구분선은 생략
        if (!rest.length && blocks[i + 1]?.type === "hr") i++;
        continue;
      }
    }
    out.push(b);
  }
  return out;
}

function dropLeadTitle(blocks: Block[]): Block[] {
  const firstH2 = blocks.findIndex((b) => b.type === "h" && b.level === 2);
  return blocks.filter((b, i) => !(b.type === "h" && b.level === 3 && (firstH2 < 0 || i < firstH2)));
}

const lineText = (l: Run[]) => squash(l.map((r) => r.text).join(""));
const isBoldLine = (l: Run[]) => l.length > 0 && l.every((r) => r.bold || !r.text.trim());
const trimLines = (lines: Run[][]) => {
  const out = [...lines];
  while (out.length && !out[0].length) out.shift();
  while (out.length && !out[out.length - 1].length) out.pop();
  return out;
};
/** 요리 카드로 묶을 소제목 (메뉴판·위치 소개 섹션은 제외) */
const TASTING = /(맛|음식|요리|메뉴)\s*리뷰|코스|Course|Tasting/i;
export type Drink = "wine" | "beer" | "sake" | "spirits";
/** 술 종류: 목차·카드 표시에 사용 */
function drinkOf(t: string): Drink {
  if (/맥주|비어|\b(beer|ale|lager|IPA)\b/i.test(t)) return "beer";
  if (/사케|준마이|긴조|혼조조|니혼슈|日本酒|純米|吟醸|本醸造|\bsake\b/i.test(t)) return "sake";
  if (/위스키|\bwhisk|브랜디|[코꼬]냑|진토닉|\b(cognac|gin|rum)\b|소주|칵테일|하이볼/i.test(t)) return "spirits";
  return "wine";
}
/**
 * 술 이름에만 나오는 말. 외국어 이름이 붙었다는 것만으로는 술로 보지 않는다 (Antipasto, Steak Frites 도 외국어다).
 * 여기 안 걸리는 술은 요리로 나오므로, 그런 술이 생기면 품종·산지를 더한다.
 */
const DRINK =
  /\b(19|20)\d{2}\b|\bNV\b|맥주|사케|준마이|긴조|긴죠|샴페인|와인|위스키|칵테일|하이볼|소주|막걸리|크뤼|브뤼|샤르도네|샤도네이|피노\s*누아|리슬링|소비뇽|알바리뇨|토카이|\b(brut|cru|chardonnay|pinot|riesling|sauvignon|albari[nñ]o|tokaj|champagne)\b/i;
/** 연도가 붙어도 술이 아닌 것 (수확 연도를 적은 올리브 오일) */
const NOT_DRINK = /오일|\b(oil|olio)\b/i;
const isDrink = (t: string) => DRINK.test(t) && !NOT_DRINK.test(t);

/**
 * 사진 다음에 "굵은 첫 줄(요리명)"으로 시작하는 단락이 오면 하나의 요리 카드로 묶는다.
 * 바로 이어지는 사진 + 굵지 않은 긴 단락은 같은 요리의 추가 사진·설명으로 본다.
 */
function groupDishes(blocks: Block[]): Block[] {
  const out: Block[] = [];
  let n = 0;
  let tasting = false;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const next = blocks[i + 1];
    if (b.type === "h" && b.level === 2) tasting = TASTING.test(b.text);
    // 사진 아래 한 줄짜리 메모("스시 시작", "참돔 하나 더")는 사진 캡션으로
    if (tasting && b.type === "img" && next?.type === "p" && !b.image.caption) {
      const ls = trimLines(next.lines);
      if (ls.length === 1 && !isBoldLine(ls[0]) && lineText(ls[0]).length <= 24) {
        out.push({ type: "img", image: { ...b.image, caption: lineText(ls[0]) } });
        i++;
        continue;
      }
    }
    if (tasting && b.type === "img" && next?.type === "p") {
      const lines = trimLines(next.lines);
      if (lines.length && isBoldLine(lines[0])) {
        let name = lineText(lines[0]);
        let rest = lines.slice(1);
        let sub: string | undefined;
        const inline = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
        if (inline && inline[1]) [name, sub] = [inline[1], inline[2]];
        else if (rest[0]?.length && /^\(.*\)$/.test(lineText(rest[0]))) {
          sub = lineText(rest[0]).slice(1, -1);
          rest = rest.slice(1);
        }
        const dish: Extract<Block, { type: "dish" }> = {
          type: "dish",
          kind: isDrink(`${name} ${sub ?? ""}`) ? "pairing" : "dish",
          name,
          sub,
          images: [b.image],
          lines: trimLines(rest),
        };
        if (dish.kind === "dish") dish.no = ++n;
        else dish.drink = drinkOf(`${name} ${sub ?? ""}`);
        i++;
        // 같은 요리의 추가 사진 + 설명
        while (blocks[i + 1]?.type === "img" && blocks[i + 2]?.type === "p") {
          const more = trimLines((blocks[i + 2] as Extract<Block, { type: "p" }>).lines);
          const text = more.map(lineText).join(" ");
          if (!more.length || isBoldLine(more[0]) || text.length < 40) break;
          dish.images.push((blocks[i + 1] as Extract<Block, { type: "img" }>).image);
          dish.lines.push([], ...more);
          i += 2;
        }
        out.push(dish);
        continue;
      }
    }
    out.push(b);
  }
  return out;
}

function verdictOf(blocks: Block[]): string | undefined {
  const i = blocks.findIndex((b) => b.type === "h" && /총평/.test(b.text));
  if (i < 0) return undefined;
  const out: string[] = [];
  for (const b of blocks.slice(i + 1)) {
    if (b.type === "h" || b.type === "hr") break;
    if (b.type === "p") out.push(squash(b.lines.map((l) => l.map((r) => r.text).join("")).join(" ")));
  }
  return out.join(" ").trim() || undefined;
}

function parseDate(s?: string): string | undefined {
  const m = s?.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.(?:\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return undefined;
  const [, y, mo, d, h = "0", mi = "0"] = m;
  // 네이버 표기는 한국 시간
  return new Date(Date.UTC(+y, +mo - 1, +d, +h - 9, +mi)).toISOString();
}

export function parseNaverArticle(id: string, html: string): NaverArticle | null {
  const root = parse(html);
  const main = root.querySelector(".se-main-container");
  if (!main) return null;

  const title = squash(root.querySelector(".se-title-text")?.text || "");
  if (!title) return null;

  let blocks: Block[] = [];
  for (const comp of main.querySelectorAll(":scope > .se-component")) {
    const cls = comp.getAttribute("class") || "";
    if (cls.includes("se-text")) {
      blocks.push(...textBlocks(comp));
    } else if (cls.includes("se-imageGroup")) {
      const images = comp.querySelectorAll(".se-module-image").map(image).filter((x): x is Img => !!x);
      if (images.length) blocks.push({ type: "gallery", images });
    } else if (cls.includes("se-image")) {
      const img = image(comp);
      if (img) blocks.push({ type: "img", image: { ...img, caption: caption(comp) } });
    } else if (cls.includes("se-quotation")) {
      const text = squash(comp.querySelector(".se-quote")?.text || "");
      const cite = squash(comp.querySelector(".se-cite")?.text || "");
      if (text) blocks.push({ type: "quote", text, cite: cite || undefined });
    } else if (cls.includes("se-horizontalLine")) {
      if (blocks.length && blocks[blocks.length - 1].type !== "hr") blocks.push({ type: "hr" });
    } else if (cls.includes("se-placesMap")) {
      const place = placeFrom(comp);
      if (place) blocks.push({ type: "place", place });
    }
  }

  // 글 끝의 "-" 와 "#태그#태그" 줄은 본문에서 떼어 키워드로
  const tags: string[] = [];
  const plain = (b: Block) => (b.type === "p" ? squash(b.lines.map((l) => l.map((r) => r.text).join("")).join(" ")) : "");
  const isTail = (t: string) => /^[-–—·.\s]*$/.test(t) || /^(#[^#\s]+\s*)+$/.test(t);
  while (blocks.length) {
    const last = blocks[blocks.length - 1];
    if (last.type === "hr") {
      blocks.pop();
      continue;
    }
    if (last.type !== "p") break;
    // 단락 안 마지막 줄들이 태그/구분선이면 줄 단위로 떼어낸다
    while (last.lines.length) {
      const t = squash(last.lines[last.lines.length - 1].map((r) => r.text).join(""));
      if (!isTail(t)) break;
      tags.unshift(...(t.match(/#[^#\s]+/g) || []).map((x) => x.slice(1)));
      last.lines.pop();
    }
    if (plain(last)) break;
    blocks.pop();
  }

  normalizeHeadings(blocks);
  blocks = groupDishes(structureBlocks(dropLeadTitle(venueBlocks(blocks))));
  while (blocks[0]?.type === "hr") blocks.shift();
  while (blocks[blocks.length - 1]?.type === "hr") blocks.pop();

  // 코스로 나오는 집(파인다이닝·오마카세)은 사이트에서 "맛 리뷰"를 "코스 리뷰"로 보여준다
  const category = squash(root.querySelector(".blog_category")?.text || "");
  const course = /fine\s*dining|omakase|파인\s*다이닝|오마카세/i.test(category);
  if (course) {
    for (const b of blocks) if (b.type === "h" && /^맛\s*리뷰$/.test(b.text)) b.text = "코스 리뷰";
  }

  const place = blocks.find((b): b is Extract<Block, { type: "place" }> => b.type === "place")?.place;
  const verdict = verdictOf(blocks);
  const firstText = blocks.find((b): b is Extract<Block, { type: "p" }> => b.type === "p");
  const lead = firstText ? squash(firstText.lines.map((l) => l.map((r) => r.text).join("")).join(" ")) : "";
  // 블로그에서 지정한 대표사진(og:image)을 먼저, 없으면 제목 커버 → 첫 사진
  const ogImage = root.querySelector('meta[property="og:image"]')?.getAttribute("content");
  const repImage = ogImage ? ogImage.replace(/^https:\/\/[^/]+/, "https://mblogthumb-phinf.pstatic.net") : undefined;
  const coverAttr = repImage || root.querySelector(".se-title-cover img")?.getAttribute("src");
  const firstImg = blocks.find((b) => b.type === "img") as Extract<Block, { type: "img" }> | undefined;

  return {
    id,
    title,
    category: squash(root.querySelector(".blog_category")?.text || "") || undefined,
    publishedAt: parseDate(root.querySelector(".blog_date")?.text),
    cover: coverAttr ? naverImage(coverAttr) : firstImg?.image.src,
    blocks,
    place,
    verdict,
    tags: [...new Set(tags)],
    course,
    description: (verdict || lead).slice(0, 155),
    naverUrl: `${NAVER_BLOG_URL}/${id}`,
  };
}

export async function fetchNaverArticle(id: string): Promise<NaverArticle | null> {
  if (!/^\d{6,}$/.test(id)) return null;
  try {
    const res = await fetch(`https://m.blog.naver.com/PostView.naver?blogId=${NAVER_BLOG_ID}&logNo=${id}`, {
      headers: HEADERS,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return parseNaverArticle(id, await res.text());
  } catch {
    return null;
  }
}
