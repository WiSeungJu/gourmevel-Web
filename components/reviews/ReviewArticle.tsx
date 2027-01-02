/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { NAVER_BLOG_URL } from "@/sanity/lib/naver";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ReviewHero from "@/components/reviews/ReviewHero";
import ReadComplete from "@/components/analytics/ReadComplete";
import "@/components/reviews/review-hero.css";
import DishReveal from "@/components/reviews/DishReveal";
import "@/components/reviews/dish-reveal.css";
import ReviewToc, { ReviewTocSheet, type TocItem } from "@/components/reviews/ReviewToc";
import {
  fetchNaverArticle,
  naverLarge,
  type Block,
  type Img,
  type NaverArticle,
  type Run,
} from "@/lib/naverArticle";
import {
  LOCALE_INFO,
  loadTranslation,
  translateArticle,
  type AnyLocale,
} from "@/lib/articleI18n";
import { reviewPath, translatedLangs } from "@/lib/reviewLangs";
import { SITE } from "@/lib/seo";

/** 와인 글인지: 블로그 와인 게시판의 글. "[12월 …행사]" 처럼 한 병을 다루지 않는 글은 뺀다 */
const isWineReview = (a: NaverArticle) =>
  /^(wine|red|white|ros[eé]|sparkling|champagne|sweet|dessert|fortified)\b/i.test(a.category ?? "") && !a.title.startsWith("[");

/** 리뷰한 와인. schema.org 에 와인 유형이 없어 Product 로 적는다 */
function wineLd(a: NaverArticle) {
  const spec = a.blocks.find((b): b is Extract<Block, { type: "spec" }> => b.type === "spec");
  return {
    "@type": "Product",
    name: a.title,
    category: "Wine",
    image: a.cover,
    additionalProperty: spec?.rows.map(([name, value]) => ({
      "@type": "PropertyValue",
      name: name.replace(/^[•·\s]+/, ""),
      value,
    })),
  };
}

/** 글 화면에 쓰는 고정 문구 */
const UI = {
  ko: { naverMap: "네이버 지도", googleMap: "구글 지도", book: "예약", comment: "네이버 블로그에서 댓글 남기기", more: "다른 리뷰 보기", note: "" },
  en: { naverMap: "Naver Map", googleMap: "Google Maps", book: "Reservations", comment: "Read the original in Korean", more: "More reviews", note: "Translated from the original Korean review." },
  ja: { naverMap: "NAVER地図", googleMap: "Googleマップ", book: "予約", comment: "韓国語の原文を読む", more: "ほかのレビュー", note: "韓国語の原文レビューを翻訳したものです。" },
  zh: { naverMap: "Naver地图", googleMap: "谷歌地图", book: "预订", comment: "阅读韩文原文", more: "更多点评", note: "本文译自韩文原版点评。" },
} as const;
type UiText = (typeof UI)[AnyLocale];

/** 블로그 글을 읽고, 다른 언어면 번역을 입힌다. 번역이 없으면 null */
async function loadReview(id: string, lang: AnyLocale): Promise<NaverArticle | null> {
  const a = await fetchNaverArticle(id);
  if (!a || lang === "ko") return a;
  const tr = await loadTranslation(lang, id);
  return tr ? translateArticle(a, tr.t) : null;
}

export async function reviewMetadata(id: string, lang: AnyLocale): Promise<Metadata> {
  const a = await loadReview(id, lang);
  if (!a) return {};
  const langs = translatedLangs(id);
  const url = reviewPath(id, lang);
  return {
    title: `${a.title} | Gourmevel`,
    description: a.description,
    keywords: a.tags.length ? a.tags : undefined,
    alternates: {
      canonical: url,
      languages: Object.fromEntries([
        ["ko", reviewPath(id, "ko")],
        ...langs.map((l) => [LOCALE_INFO[l].html, reviewPath(id, l)]),
        ["x-default", reviewPath(id, "ko")],
      ]),
    },
    openGraph: {
      type: "article",
      title: a.title,
      description: a.description,
      url,
      locale: LOCALE_INFO[lang].og,
      publishedTime: a.publishedAt,
      images: a.cover ? [{ url: a.cover }] : undefined,
    },
  };
}

const dateLabel = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
};

function jsonLd(a: NaverArticle, lang: AnyLocale) {
  const url = `${SITE}${reviewPath(a.id, lang)}`;
  const inLanguage = lang === "ko" ? "ko-KR" : LOCALE_INFO[lang].html;
  const org = { "@type": "Organization", name: "Gourmevel", url: SITE };
  const post = {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: a.title,
    description: a.description,
    datePublished: a.publishedAt,
    image: a.cover ? [a.cover] : undefined,
    author: org,
    publisher: org,
    mainEntityOfPage: url,
    inLanguage,
    articleSection: a.category,
    keywords: a.tags.length ? a.tags.join(", ") : undefined,
  };
  const wine = isWineReview(a);
  const p = a.place;
  if (!wine && !p) return { "@context": "https://schema.org", ...post };
  return {
    "@context": "https://schema.org",
    "@graph": [
      post,
      {
        "@type": "Review",
        "@id": `${url}#review`,
        url,
        name: a.title,
        reviewBody: lang === "ko" ? a.verdict : a.description,
        datePublished: a.publishedAt,
        author: org,
        publisher: org,
        inLanguage,
        itemReviewed: wine || !p ? wineLd(a) : {
          "@type": "Restaurant",
          name: p.name,
          address: p.address,
          telephone: p.tel,
          geo:
            p.latitude && p.longitude
              ? {
                  "@type": "GeoCoordinates",
                  latitude: p.latitude,
                  longitude: p.longitude,
                }
              : undefined,
          hasMap: p.placeUrl,
          image: a.cover,
        },
      },
    ],
  };
}

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) =>
        r.bold ? (
          <strong key={i} className="font-semibold text-ink">
            {r.text}
          </strong>
        ) : (
          <span key={i}>{r.text}</span>
        ),
      )}
    </>
  );
}

/** 빈 줄로 단락을 나누고, 단락 안의 줄바꿈은 유지 */
function Paragraphs({ lines, compact }: { lines: Run[][]; compact?: boolean }) {
  const paras: Run[][][] = [[]];
  for (const l of lines) {
    if (l.length) paras[paras.length - 1].push(l);
    else if (paras[paras.length - 1].length) paras.push([]);
  }
  return (
    <>
      {paras
        .filter((p) => p.length)
        .map((p, i) => (
          <p
            key={i}
            className={
              compact
                ? "text-[15.5px] leading-[1.9] text-ink/80 break-keep mt-4 first:mt-0"
                : "text-[16.5px] md:text-[17px] leading-[1.95] text-ink/85 break-keep my-6"
            }
          >
            {p.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Runs runs={l} />
              </span>
            ))}
          </p>
        ))}
    </>
  );
}

function Photo({ img, alt, wide }: { img: Img; alt: string; wide?: boolean }) {
  return (
    <figure className={wide ? "my-10 md:my-12 -mx-6 md:-mx-24" : "my-4"}>
      <img
        src={img.src}
        alt={img.caption || alt}
        width={img.width}
        height={img.height}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="w-full h-auto bg-ink/[0.05]"
      />
      {img.caption && (
        <figcaption className="mt-3 text-[13px] text-ink/55 text-center break-keep">
          {img.caption}
        </figcaption>
      )}
    </figure>
  );
}

type Dish = Extract<Block, { type: "dish" }>;
const DRINK_LABEL = { wine: "Wine", beer: "Beer", sake: "Sake", spirits: "Drink" } as const;

/** 코스 한 접시(또는 페어링 한 잔): 사진과 이름·설명을 한 장의 카드로, 좌우를 번갈아 배치 */
function DishCard({
  id,
  d,
  flip,
  title,
  course,
}: {
  id: string;
  d: Dish;
  flip: boolean;
  title: string;
  course: boolean;
}) {
  const [main, ...more] = d.images;
  const alt = `${d.name} — ${title}`;
  return (
    <div
      id={id}
      data-dish=""
      className="scroll-mt-28 my-14 md:my-20 md:-mx-40 min-[1400px]:-mx-32 grid md:grid-cols-2 gap-7 md:gap-14 md:items-center"
    >
      <div className={`-mx-6 md:mx-0 ${flip ? "md:order-2" : ""}`}>
        <img
          src={main.src}
          alt={alt}
          width={main.width}
          height={main.height}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full aspect-[4/3] object-cover bg-ink/[0.05]"
        />
        {more.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {more.map((img, j) => (
              <img
                key={j}
                src={img.src}
                alt={alt}
                width={img.width}
                height={img.height}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover bg-ink/[0.05]"
              />
            ))}
          </div>
        )}
      </div>
      <div>
        <p className="kicker tabular-nums">
          {d.kind === "pairing" ? (
            <span className="text-green">{course ? "Pairing" : DRINK_LABEL[d.drink ?? "wine"]}</span>
          ) : (
            <span className="text-ink/45">
              {course ? "Course" : "Dish"} {String(d.no).padStart(2, "0")}
            </span>
          )}
        </p>
        <h3 className="text-[22px] md:text-[26px] leading-snug mt-3 break-keep">
          {d.name}
        </h3>
        {d.sub && (
          <p className="text-[14px] text-ink/50 mt-1.5 break-keep">{d.sub}</p>
        )}
        <span aria-hidden className="block w-8 h-px bg-ink/25 my-6" />
        <Paragraphs lines={d.lines} compact />
      </div>
    </div>
  );
}

/** 와인 정보 같은 "항목: 값" 목록 — 사진 옆에 정리된 표로 */
function SpecCard({ b, title }: { b: Extract<Block, { type: "spec" }>; title: string }) {
  const isPrice = b.rows.filter(([, v]) => /\d[\d,.]*\s*(원|엔|円|€|\$|달러|usd|krw)|₩/i.test(v)).length >= b.rows.length / 2;
  const enRow = b.rows.find(([k]) => /영문|english/i.test(k));
  const nameRow = b.rows.find((r) => r !== enRow && /명$|^이름$|^name$/i.test(r[0]));
  const rows = b.rows.filter((r) => r !== nameRow && r !== enRow);
  // 영문 이름: "영문명" 항목이 있으면 그것, 없으면 영문으로 된 글 제목에서 빈티지를 뺀 것
  const enTitle = /[가-힣]/.test(title) ? undefined : title.replace(/\s+(19|20)\d{2}$/, "");
  const en = enRow?.[1] || (nameRow && /[가-힣]/.test(nameRow[1]) ? enTitle : undefined);
  return (
    <div className="my-14 md:my-20 md:-mx-24 grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-8 md:gap-12 md:items-center">
      {b.image && (
        <img
          src={b.image.src}
          alt={nameRow?.[1] || title}
          width={b.image.width}
          height={b.image.height}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="-mx-6 md:mx-0 w-[calc(100%+3rem)] max-w-none md:w-full md:max-w-full aspect-[4/5] object-cover bg-ink/[0.05]"
        />
      )}
      <div className={b.image ? undefined : "md:col-span-2"}>
        <p className="kicker text-green">{isPrice ? "Price" : "Profile"}</p>
        {nameRow && <h3 className="text-[24px] md:text-[28px] leading-snug mt-3 break-keep">{nameRow[1]}</h3>}
        {!nameRow && !isPrice && enTitle && (
          <h3 className="text-[24px] md:text-[28px] leading-snug mt-3 break-keep">{enTitle}</h3>
        )}
        {en && <p className="text-[14px] text-ink/50 mt-1.5 tracking-[0.01em] break-keep">{en}</p>}
        <dl className="mt-7 border-t border-ink/15">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className={`grid gap-4 py-3.5 border-b border-ink/10 text-[15px] ${isPrice ? "grid-cols-[1fr_auto]" : "grid-cols-[5.5rem_1fr]"}`}
            >
              <dt className={isPrice ? "text-ink/80 break-keep" : "text-ink/50"}>{k}</dt>
              <dd className={isPrice ? "text-ink/85 tabular-nums text-right whitespace-nowrap" : "text-ink/85 break-keep"}>{v.replace(/\s*>\s*/g, " › ")}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** 테이스팅 노트: 항목명을 왼쪽에, 설명을 오른쪽에 */
function Notes({ b, id }: { b: Extract<Block, { type: "notes" }>; id: string }) {
  return (
    <div className="my-12 border-t border-ink/15">
      {b.items.map((it, j) => (
        <div
          key={j}
          id={`${id}-${j}`}
          className="scroll-mt-28 grid md:grid-cols-[9rem_1fr] gap-3 md:gap-8 py-7 border-b border-ink/10"
        >
          <p className="kicker text-green pt-1.5">{it.label}</p>
          <div>
            <Paragraphs lines={it.lines} compact />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 굵게 따로 적은 한 줄 수치 (시음 적기, 런치·디너 가격 등) — 이어지면 한 상자에 나란히 */
function Stat({ b }: { b: Extract<Block, { type: "stat" }> }) {
  return (
    <div className="my-12 border border-ink/15 flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x divide-ink/10">
      {b.items.map((it, j) => (
        <div key={j} className="flex-1 px-6 py-7 text-center">
          <p className="kicker text-ink/50 break-keep">{it.label}</p>
          <p className="mt-3 text-[22px] md:text-[26px] font-display tabular-nums tracking-tight break-keep">
            {/^\d{4}\s*[-–~]\s*\d{4}$/.test(it.value) ? it.value.replace(/\s*[-–~]\s*/, " – ") : it.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function PlaceCard({ a, ui }: { a: NaverArticle; ui: UiText }) {
  const p = a.place!;
  const q = encodeURIComponent(`${p.name} ${p.address ?? ""}`.trim());
  return (
    <aside className="my-12 border border-ink/15 px-6 py-6 md:px-8">
      <p className="kicker text-green">Place</p>
      <p className="font-display text-[22px] mt-3">{p.name}</p>
      {p.address && (
        <p className="text-[15px] text-ink/70 mt-2 break-keep">{p.address}</p>
      )}
      {p.tel && (
        <p className="text-[15px] text-ink/70 mt-1 tabular-nums">{p.tel}</p>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-[14px]">
        {p.placeUrl && (
          <a
            href={p.placeUrl}
            data-ga="map_click"
            data-ga-type="naver"
            data-ga-post-id={a.id}
            target="_blank"
            rel="noopener noreferrer"
            className="u-line text-ink/80 hover:text-ink"
          >
            {ui.naverMap}
          </a>
        )}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          data-ga="map_click"
          data-ga-type="google"
          data-ga-post-id={a.id}
          target="_blank"
          rel="noopener noreferrer"
          className="u-line text-ink/80 hover:text-ink"
        >
          {ui.googleMap}
        </a>
        {p.bookingUrl && (
          <a
            href={p.bookingUrl}
            data-ga="booking_click"
            data-ga-post-id={a.id}
            target="_blank"
            rel="noopener noreferrer"
            className="u-line text-ink/80 hover:text-ink"
          >
            {ui.book}
          </a>
        )}
      </div>
    </aside>
  );
}

function Body({ a, ui }: { a: NaverArticle; ui: UiText }) {
  let dishes = 0;
  return (
    <>
      {a.blocks.map((b: Block, i) => {
        switch (b.type) {
          case "dish":
            return (
              <DishCard
                key={i}
                id={`b${i}`}
                d={b}
                flip={dishes++ % 2 === 1}
                title={a.title}
                course={a.course}
              />
            );
          case "p":
            return <Paragraphs key={i} lines={b.lines} />;
          case "h":
            return b.level === 2 ? (
              <h2
                key={i}
                id={`b${i}`}
                className="scroll-mt-28 text-[24px] md:text-[28px] leading-snug mt-20 mb-6 break-keep"
              >
                {b.text}
              </h2>
            ) : (
              <h3
                key={i}
                className="text-[19px] leading-snug mt-12 mb-4 break-keep"
              >
                {b.text}
              </h3>
            );
          case "img":
            return <Photo key={i} img={b.image} alt={a.title} wide />;
          case "gallery":
            return (
              <div
                key={i}
                className="my-10 md:my-12 -mx-6 md:-mx-24 grid grid-cols-2 gap-1 md:gap-3"
              >
                {b.images.map((img, j) => (
                  <Photo key={j} img={img} alt={a.title} />
                ))}
              </div>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="my-12 border-l-2 border-green pl-6"
              >
                <p className="text-[20px] leading-relaxed break-keep">
                  {b.text}
                </p>
                {b.cite && <p className="kicker text-ink/55 mt-3">{b.cite}</p>}
              </blockquote>
            );
          case "hr":
            return <hr key={i} className="my-16 mx-auto w-10 border-ink/20" />;
          case "spec":
            return <SpecCard key={i} b={b} title={a.title} />;
          case "notes":
            return <Notes key={i} b={b} id={`b${i}`} />;
          case "stat":
            return <Stat key={i} b={b} />;
          case "venue":
            return (
              <div key={i} className="my-20 py-10 border-y border-ink/15 text-center">
                <p className="font-display text-[28px] md:text-[34px] leading-tight break-keep">{b.name}</p>
                {b.sub && <p className="mt-2 text-[15px] tracking-[0.08em] text-ink/55 break-keep">{b.sub}</p>}
                {b.address && <p className="mt-5 text-[14px] text-ink/65 break-keep">{b.address}</p>}
              </div>
            );
          case "place":
            return <PlaceCard key={i} a={a} ui={ui} />;
        }
      })}
    </>
  );
}

/** 목차: 큰 소제목과 그 아래 코스 요리·페어링 */
function tocOf(a: NaverArticle): TocItem[] {
  const items: TocItem[] = [];
  a.blocks.forEach((b, i) => {
    if (b.type === "h" && b.level === 2)
      items.push({ id: `b${i}`, label: b.text, depth: 0 });
    else if (b.type === "notes")
      b.items.forEach((it, j) => items.push({ id: `b${i}-${j}`, label: it.label, depth: 1 }));
    else if (b.type === "dish")
      items.push({
        id: `b${i}`,
        label: b.name,
        depth: 1,
        tag: b.kind === "pairing" ? DRINK_LABEL[b.drink ?? "wine"] : String(b.no).padStart(2, "0"),
      });
  });
  return items;
}

export default async function ReviewArticle({ id, lang }: { id: string; lang: AnyLocale }) {
  const a = await loadReview(id, lang);
  if (!a) {
    // 번역이 아직 없는 글은 한국어 글로
    if (lang !== "ko" && (await fetchNaverArticle(id))) redirect(reviewPath(id, "ko"));
    // 옛 에디터 글 등 사이트 양식으로 옮기지 못한 글은 블로그 원문으로 보낸다
    if (/^\d{6,}$/.test(id)) redirect(`${NAVER_BLOG_URL}/${id}`);
    notFound();
  }

  const ui = UI[lang];
  const langs = translatedLangs(id);
  const date = dateLabel(a.publishedAt);
  const toc = tocOf(a);
  // "[서울, 논현] 오프닝(OPNNG)" → 지역은 위 작은 글씨로, 이름은 크게
  const m = a.title.match(/^\[([^\]]+)\]\s*(.+)$/);
  const heading = m ? { where: m[1], name: m[2] } : { where: undefined, name: a.title };

  return (
    <div lang={LOCALE_INFO[lang].html} className="min-h-screen bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd(a, lang)).replace(/</g, "\\u003c"),
        }}
      />
      <Header overlay={!!a.cover} back />
      <main>
        {a.cover ? (
          <ReviewHero
            cover={a.cover}
            coverLarge={naverLarge(a.cover)}
            title={heading.name}
            category={[a.category, heading.where].filter(Boolean).join(" · ")}
            date={date}
            place={a.place?.address}
          />
        ) : (
          <header className="px-6 pt-24 md:pt-32 pb-4 text-center">
            <p className="kicker text-ink/60 tabular-nums">
              {a.category && <span className="text-green mr-3">{a.category}</span>}
              {date}
            </p>
            <h1 className="font-display text-[28px] md:text-[40px] leading-[1.25] max-w-3xl mx-auto mt-3 md:mt-4 text-balance break-keep">
              {a.title}
            </h1>
          </header>
        )}

        <div className="review-body">
        <div className="min-[1400px]:grid min-[1400px]:grid-cols-[200px_minmax(0,1fr)_200px] min-[1400px]:px-10 max-w-[1600px] mx-auto">
          <aside className="hidden min-[1400px]:block pt-20 pb-28 pr-6">
            {toc.length > 0 && <ReviewToc items={toc} />}
          </aside>
          <aside className="min-[1400px]:hidden">
            <ReviewTocSheet items={toc} lang={lang} />
          </aside>
          <article className="max-w-[680px] w-full mx-auto px-6 pt-16 md:pt-20 pb-20 md:pb-28">
            {langs.length > 0 && <LangSwitch id={id} lang={lang} langs={langs} note={ui.note} />}
            <Body a={a} ui={ui} />
            <DishReveal key={`${lang}-${id}`} />

            <ReadComplete postId={id} lang={lang} title={a.title} />
            <div data-review-end className="mt-24 pt-10 border-t border-ink/10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href={a.naverUrl}
                data-ga="blog_click"
                data-ga-post-id={a.id}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-label !text-[13px] border border-ink/25 px-8 py-4 hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-700 ease-calm"
              >
                {ui.comment}
              </a>
              <Link
                href="/reviews"
                className="nav-label !text-[13px] px-8 py-4 text-ink/70 hover:text-ink transition-colors duration-500"
              >
                {ui.more}
              </Link>
            </div>
          </article>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

/** 글 위쪽 언어 바꾸기: 한국어 · English · 日本語 · 简体中文 */
function LangSwitch({ id, lang, langs, note }: { id: string; lang: AnyLocale; langs: AnyLocale[]; note: string }) {
  const all: AnyLocale[] = ["ko", ...langs];
  return (
    <div className="mt-8 md:mt-0 mb-12 md:mb-14 text-center">
      <nav aria-label="Language" className="inline-flex flex-wrap justify-center gap-1 text-[12.5px]">
        {all.map((l) => (
          <Link
            key={l}
            href={reviewPath(id, l)}
            // 언어를 바꿔도 뒤로가기는 목록으로
            replace
            data-ga="lang_switch"
            data-ga-from={lang}
            data-ga-to={l}
            data-ga-post-id={id}
            hrefLang={LOCALE_INFO[l].html}
            lang={LOCALE_INFO[l].html}
            aria-current={l === lang ? "page" : undefined}
            className={`px-2.5 py-1 rounded-full transition-colors duration-300 ${
              l === lang ? "bg-ink text-paper" : "text-ink/55 hover:text-ink"
            }`}
          >
            {LOCALE_INFO[l].label}
          </Link>
        ))}
      </nav>
      {note && <p className="mt-3 text-[12px] text-ink/40">{note}</p>}
    </div>
  );
}
