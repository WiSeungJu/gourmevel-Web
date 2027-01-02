import type { Metadata } from "next";
import { GOURMET, WINE } from "@/lib/categories";

export const SITE = "https://gourmevel.com";
export const INSTAGRAM_URL = "https://www.instagram.com/gourmevel/";
export const CONTACT_EMAIL = "sean@gourmevel.com";

export const SITE_DESCRIPTION =
  "고메블(Gourmevel)은 직접 다녀온 파인다이닝·오마카세·레스토랑과 마셔 본 와인을 기록하는 미식 매거진입니다.";

/** 목록·고정 페이지의 검색 제목과 설명 (sitemap, llms.txt 도 이 경로를 따른다) */
export const PAGES = {
  home: { path: "/", title: "Gourmevel 고메블 | 파인다이닝·오마카세·와인 리뷰", description: SITE_DESCRIPTION },
  reviews: {
    path: "/reviews",
    title: "Reviews 전체 리뷰 | Gourmevel",
    description: "고메블이 직접 다녀온 파인다이닝, 오마카세, 레스토랑과 마셔 본 와인 리뷰를 최신순으로 모았습니다.",
  },
  gourmet: {
    path: "/gourmet",
    title: "Gourmet 맛집 리뷰 | Gourmevel",
    description: "오마카세, 파인다이닝, 레스토랑까지 고메블이 직접 방문해 기록한 미식 리뷰 모음입니다.",
  },
  omakase: {
    path: "/gourmet/omakase",
    title: "Omakase 오마카세 리뷰 | Gourmevel",
    description: "스시와 야키토리 등 고메블이 직접 방문한 국내외 오마카세 리뷰입니다. 코스 구성과 맛을 한 접시씩 기록합니다.",
  },
  "fine-dining": {
    path: "/gourmet/fine-dining",
    title: "Fine Dining 파인다이닝 리뷰 | Gourmevel",
    description: "고메블이 직접 방문한 파인다이닝 리뷰입니다. 코스 구성과 맛, 페어링과 총평을 기록합니다.",
  },
  restaurant: {
    path: "/gourmet/restaurant",
    title: "Restaurant 레스토랑 리뷰 | Gourmevel",
    description: "고메블이 직접 방문한 레스토랑과 맛집 리뷰입니다. 메뉴와 맛, 위치와 총평을 기록합니다.",
  },
  wine: {
    path: "/wine",
    title: "Wine 와인 리뷰 | Gourmevel",
    description: "고메블이 직접 마셔 본 와인과 샴페인 리뷰입니다. 빈티지와 산지, 품종, 테이스팅 노트를 기록합니다.",
  },
  about: {
    path: "/about",
    title: "About 고메블 소개 | Gourmevel",
    description: "미식(Gourmet)과 여행(Travel)의 경계에서 한 접시에 담긴 이야기를 기록하는 고메블과 디렉터 위승주를 소개합니다.",
  },
  contact: {
    path: "/contact",
    title: "Contact 문의 | Gourmevel",
    description: "레스토랑 초대, 협업 제안, 보도 및 미디어 문의를 고메블에 보내 주세요. 미디어 키트도 내려받을 수 있습니다.",
  },
  privacy: { path: "/privacy", title: "개인정보 처리방침 | Gourmevel", description: "고메블(Gourmevel) 웹사이트의 개인정보 처리방침입니다." },
  terms: { path: "/terms", title: "이용약관 | Gourmevel", description: "고메블(Gourmevel) 웹사이트의 이용약관입니다." },
} as const;

export type PageKey = keyof typeof PAGES;
export const isPageKey = (s: string): s is PageKey => Object.hasOwn(PAGES, s);

export function pageMetadata(key: PageKey): Metadata {
  const { path, title, description } = PAGES[key];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Gourmevel",
      locale: "ko_KR",
      url: path,
      title,
      description,
      // openGraph 는 통째로 덮어써지므로 기본 이미지도 다시 적는다
      images: [{ url: "/gourmevel_logo.png", width: 1200, height: 630, alt: "Gourmevel" }],
    },
  };
}

/** 홈에 싣는 사이트·브랜드 구조화 데이터 */
export const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "Gourmevel",
      alternateName: "고메블",
      url: SITE,
      logo: `${SITE}/gourmevel_logo.png`,
      email: CONTACT_EMAIL,
      description: SITE_DESCRIPTION,
      sameAs: [INSTAGRAM_URL, "https://blog.naver.com/gourmevel"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: "Gourmevel",
      alternateName: "고메블",
      url: SITE,
      inLanguage: "ko-KR",
      publisher: { "@id": `${SITE}/#organization` },
    },
  ],
};

export const LIST_PAGES: { key: PageKey; label: string }[] = [
  { key: "reviews", label: "Reviews" },
  { key: "gourmet", label: GOURMET.label },
  ...GOURMET.subs.flatMap((s) => (isPageKey(s.slug) ? [{ key: s.slug, label: s.label }] : [])),
  { key: "wine", label: WINE.label },
];
