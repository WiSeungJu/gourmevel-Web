// 초안 입력 칸 = 고메블 블로그 글 구성 (식당 글 / 와인 글)
// 화면(SubmitForm)과 초안 보기(drafts/[id])가 같이 쓴다. 서버 전용 아님.

export type Kind = "restaurant" | "wine";

export type InfoField = { key: string; label: string; wide?: boolean };
export type SectionDef = {
  key: string;
  title: string;
  placeholder: string;
  photos?: boolean;
  dishes?: boolean; // 맛 리뷰: 사진 한 장 = 접시 한 꼭지
  short?: boolean; // 한 줄짜리
};

export const TEMPLATES: Record<Kind, { titleLabel: string; info: InfoField[]; sections: SectionDef[] }> = {
  restaurant: {
    titleLabel: "상호",
    info: [
      { key: "original", label: "원어 상호" },
      { key: "location", label: "지역" },
      { key: "address", label: "주소", wide: true },
    ],
    sections: [
      { key: "intro", title: "도입", placeholder: "방문 계기 · 셰프 이력 · 업장 배경" },
      { key: "place", title: "위치 및 업장 소개", placeholder: "위치 · 외관 · 실내 · 좌석 구성", photos: true },
      { key: "menu", title: "메뉴", placeholder: "코스 구성 · 가격 · 주류 리스트 · 콜키지", photos: true },
      { key: "dishes", title: "맛 리뷰", placeholder: "", dishes: true },
      { key: "verdict", title: "총평", placeholder: "전체 평가 · 인상 깊은 점 · 재방문 의사" },
    ],
  },
  wine: {
    titleLabel: "와인명",
    info: [
      { key: "producer", label: "생산자" },
      { key: "vintage", label: "빈티지" },
      { key: "region", label: "생산지", wide: true },
      { key: "grade", label: "등급" },
      { key: "grape", label: "품종" },
      { key: "where", label: "시음 장소" },
    ],
    sections: [
      { key: "intro", title: "도입", placeholder: "시음 계기 · 자리" },
      { key: "about", title: "와인 정보", placeholder: "생산자 · 포도밭 · 빈티지 특징", photos: true },
      { key: "appearance", title: "Appearance", placeholder: "색상 · 농도" },
      { key: "nose", title: "Nose", placeholder: "첫 향 · 시간에 따른 변화" },
      { key: "palate", title: "Palate", placeholder: "바디 · 산미 · 타닌 · 피니시" },
      { key: "verdict", title: "총평", placeholder: "추천 페어링 · 현재 상태 · 숙성 전망" },
      { key: "window", title: "시음 적기", placeholder: "2028 - 2040", short: true },
    ],
  },
};

export const RESTAURANT_TYPES = [
  { value: "fine-dining", label: "파인다이닝" },
  { value: "omakase", label: "오마카세" },
  { value: "restaurant", label: "레스토랑" },
  { value: "etc", label: "기타" },
];

export type DraftPhoto = { path: string; caption: string };
/** 맛 리뷰 꼭지의 종류 */
export const DISH_TAGS = ["코스", "단품", "주류", "페어링"] as const;

export type Block = { key: string; title: string; text: string; photos: DraftPhoto[]; tag?: string };

/** 블로그에 붙여넣기 좋은 순서의 글 */
export function composeText(kind: Kind, title: string, info: Record<string, string>, blocks: Block[]) {
  const t = TEMPLATES[kind];
  const out: string[] = [title];
  const infoLines = t.info.filter((f) => info[f.key]?.trim()).map((f) => `${f.label} : ${info[f.key].trim()}`);
  if (infoLines.length) out.push("", ...infoLines);
  let photoNo = 0;
  let inDishes = false;
  for (const b of blocks) {
    const isDish = b.key === "dish";
    if (isDish && !inDishes) out.push("", "", "맛 리뷰");
    inDishes = isDish;
    if (!b.text.trim() && !b.photos.length && !(isDish && b.title.trim())) continue;
    const pics = b.photos.map(() => `[사진 ${++photoNo}]`).join(" ");
    if (isDish) out.push("", [pics, b.title.trim()].filter(Boolean).join(" "), b.text.trim());
    else if (b.key === "intro") out.push("", pics, b.text.trim()); // 도입은 소제목 없이
    else out.push("", "", b.title, pics, b.text.trim());
  }
  return out
    .join("\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}
