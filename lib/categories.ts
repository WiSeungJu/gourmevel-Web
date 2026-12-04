import type { NaverCategory, NaverPost } from "@/sanity/lib/naver";

/**
 * 사이트 카테고리 ↔ 네이버 블로그 카테고리(categoryNo) 매핑.
 * 네이버에서 하위 카테고리를 새로 만들면 아래 subs 에 한 줄 추가하면 된다.
 * (subs 에 없는 하위 카테고리 글도 parentCategoryNo 로 상위 섹션에는 자동 포함)
 */
export interface SubCategory {
  slug: string;
  label: string;
  categoryNo: number;
}

export interface Section {
  slug: string;
  label: string;
  categoryNo: number;
  /** 네이버 쪽 하위 카테고리 번호 — 카테고리 API 실패 시에도 섹션에 포함되도록 */
  childNos: number[];
  subs: SubCategory[];
}

export const GOURMET: Section = {
  slug: "gourmet",
  label: "Gourmet",
  categoryNo: 1,
  childNos: [11, 12, 13, 14, 25],
  subs: [
    { slug: "omakase", label: "Omakase", categoryNo: 11 },
    { slug: "fine-dining", label: "Fine Dining", categoryNo: 12 },
    { slug: "restaurant", label: "Restaurant", categoryNo: 13 },
  ],
};

export const WINE: Section = {
  slug: "wine",
  label: "Wine",
  categoryNo: 26,
  childNos: [27, 28, 29, 30, 31],
  subs: [],
};

export const SECTIONS = [GOURMET, WINE];

export const sectionHref = (s: Section) => `/${s.slug}`;
export const subHref = (s: Section, sub: SubCategory) => `/${s.slug}/${sub.slug}`;

/** 섹션(상위 + 모든 하위)에 속한 글 */
export function postsInSection(posts: NaverPost[], section: Section, categories: NaverCategory[] = []): NaverPost[] {
  const nos = new Set<number>([section.categoryNo, ...section.childNos]);
  for (const c of categories) if (c.parentCategoryNo === section.categoryNo) nos.add(c.categoryNo);
  return posts.filter((p) => p.categoryNo !== undefined && nos.has(p.categoryNo));
}

export function postsInSub(posts: NaverPost[], sub: SubCategory): NaverPost[] {
  return posts.filter((p) => p.categoryNo === sub.categoryNo);
}

/* ── Monthly "New Post" ───────────────────────────── */

const MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];

/** KST 기준 YYYY-MM */
function monthKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
}

/**
 * 이번 달(KST) 발행 글. 이번 달 글이 아직 없으면 가장 최근에 글이 올라온 달로 대체.
 * label 은 실제 보여주는 글의 달 기준 (예: "Nov.").
 */
export function monthlyPosts(posts: NaverPost[], now = new Date()): { label: string; year: string; posts: NaverPost[] } | null {
  const dated = posts.filter((p) => p.pubDate && !isNaN(new Date(p.pubDate).getTime()));
  if (dated.length === 0) return null;

  let key = monthKey(now);
  let inMonth = dated.filter((p) => monthKey(new Date(p.pubDate)) === key);
  if (inMonth.length === 0) {
    key = monthKey(new Date(dated[0].pubDate)); // posts 는 최신순
    inMonth = dated.filter((p) => monthKey(new Date(p.pubDate)) === key);
  }
  const [year, month] = key.split("-");
  return { label: MONTHS[Number(month) - 1], year, posts: inMonth };
}
