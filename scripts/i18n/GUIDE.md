# Gourmevel review translation guide

Gourmevel is a Korean fine-dining and wine magazine. Each review was written in Korean by the owner, a food critic. You are translating the reviews for the magazine's website so that foreign readers, search engines and AI search engines can read them.

## Input and output

- Input: `src/{id}.json` = `{ "id", "title", "segments": [string, ...] }`. Each segment is one unit of text: a title, a heading, a paragraph, a dish name, a table cell, an address, and so on.
- Output: `out/{lang}/{id}.json` = `{ "id": "<id>", "tr": [string, ...] }`.
  - `tr` must have exactly the same length and order as `segments`. `tr[i]` is the translation of `segments[i]`.
  - Write valid JSON, escaping `"` and `\n` correctly. Write one file per post, and write it as soon as that post is done.
- Paths are relative to `scripts/i18n/work/`.

## Format rules (must keep)

- `**...**` marks bold text. Keep the markers around the equivalent words in your translation.
- `\n` is a line break and `\n\n` is a paragraph break. Keep the same line and paragraph structure (same number of `\n`) wherever the language allows it.
- Do not add, drop, summarise or explain anything. Translate everything faithfully, including the critic's opinions, criticism and hedges.
- Leave text that is already in a Latin or Japanese script (wine names, `真鯛`, `OPNNG`) unchanged, unless it is mixed with Korean.

## Style

- Write as a polished food and wine magazine would: natural and precise, never word-for-word. Keep the critic's first-person, understated, confident voice. Korean plain-form sentences (`~다`) are declarative statements.
- **en**: natural English as used by an international fine-dining magazine.
- **ja**: Japanese magazine prose in the である/だ style (not です/ます).
- **zh**: Simplified Chinese (简体中文) in a polished magazine register.

## Names and terms

- **Restaurant names**: use the official English or Latin name if the post gives one (for example `오프닝(OPNNG)` → `OPNNG`, `밍글스(Mingles)` → `Mingles`). Otherwise romanise (en), or write it in katakana (ja) or in Chinese (zh, or keep the Latin form). Japanese restaurants keep their Japanese name (`鮨 さん`).
- **Title format**: keep the leading `[City, Area]` bracket, for example `[서울, 논현] 오프닝(OPNNG)`:
  - en → `[Seoul, Nonhyeon] OPNNG`
  - ja → `[ソウル・論峴] OPNNG`
  - zh → `[首尔·论岘] OPNNG`
- **Wine, Champagne and sake names** written in Korean transliteration (for example `필립 파칼레 뷜`): use the producer's original name (`Philippe Pacalet Bulles`) in all three languages. Japanese sake keeps its Japanese name (`而今`).
- **Dish names**: translate them descriptively and briefly. Keep Japanese culinary terms in romaji (en) or in the original kanji or kana (ja, zh), for example `시메` → `shime`.
- **Korean addresses**:
  - en: standard English romanised address, for example `22 Dosan-daero 34-gil, Gangnam-gu, Seoul, B1`
  - ja: `ソウル特別市江南区島山大路34ギル22 B1階`
  - zh: `首尔特别市江南区岛山大路34街22 地下1层`
- **Prices**:
  - `원` → en `KRW 175,000`, ja `175,000ウォン`, zh `175,000韩元`
  - Keep yen as yen (en `JPY 17,600`, ja `17,600円`, zh `17,600日元`).

## Recurring headings

| Korean | en | ja | zh |
|---|---|---|---|
| 위치 및 업장 소개 | Location & Space | 立地と空間 | 位置与空间 |
| 메뉴 | Menu | メニュー | 菜单 |
| 코스 리뷰 | Course Review | コースレビュー | 套餐点评 |
| 맛 리뷰 | Tasting Review | 料理レビュー | 菜品点评 |
| 음식 리뷰 | Food Review | 料理レビュー | 菜品点评 |
| 총평 | Verdict | 総評 | 总评 |
| 와인 정보 | Wine Profile | ワイン情報 | 酒款信息 |
| 테이스팅 노트 | Tasting Notes | テイスティングノート | 品鉴笔记 |
| 시음 적기 / 시음 적정기 | Drinking Window | 飲み頃 | 适饮期 |
| 총평 및 시음 적정기 | Verdict & Drinking Window | 総評と飲み頃 | 总评与适饮期 |

Common table labels:

| Korean | en | ja | zh |
|---|---|---|---|
| 와인명 | Wine | ワイン名 | 酒名 |
| 빈티지 | Vintage | ヴィンテージ | 年份 |
| 생산지 | Region | 産地 | 产区 |
| 품종 | Grape | 品種 | 葡萄品种 |
| 양조 | Winemaking | 醸造 | 酿造 |
| 도수 | ABV | アルコール度数 | 酒精度 |

## Check before you finish

1. Re-read each file you wrote and confirm that it parses as JSON.
2. Confirm that `tr.length === segments.length`.
