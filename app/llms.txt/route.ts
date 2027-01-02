// AI 검색용 안내문. 글 목록은 사이트맵과 같은 블로그 데이터에서 한 시간마다 새로 만든다.
import { fetchAllNaverPosts, fetchNaverCategories, naverPostHref, type NaverPost } from "@/sanity/lib/naver";
import { GOURMET, WINE, postsInSection, postsInSub } from "@/lib/categories";
import { LOCALES, LOCALE_INFO } from "@/lib/articleI18n";
import { translatedLangs } from "@/lib/reviewLangs";
import { CONTACT_EMAIL, INSTAGRAM_URL, LIST_PAGES, PAGES, SITE, SITE_DESCRIPTION } from "@/lib/seo";

export const dynamic = "force-static";
export const revalidate = 3600;

// 제목의 [지역] 이 링크 문법과 섞이지 않게
const escape = (s: string) => s.replace(/[[\]\\]/g, "\\$&");

function reviewLine(post: NaverPost): string[] {
  const href = naverPostHref(post);
  if (!href.startsWith("/reviews/")) return [];
  const langs = ["ko", ...translatedLangs(href.slice("/reviews/".length))].join(", ");
  const date = post.pubDate ? `${post.pubDate.slice(0, 10)}, ` : "";
  return [`- [${escape(post.title)}](${SITE}${href}): ${date}${langs}`];
}

export async function GET() {
  const [posts, categories] = await Promise.all([fetchAllNaverPosts(), fetchNaverCategories()]);

  const gourmet = postsInSection(posts, GOURMET, categories);
  const groups = [
    ...GOURMET.subs.map((sub) => ({ label: sub.label, posts: postsInSub(gourmet, sub) })),
    { label: WINE.label, posts: postsInSection(posts, WINE, categories) },
  ];

  const body = [
    "# Gourmevel (고메블)",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Gourmevel is a Korean food and wine magazine directed by Seungju Wi (위승주). It publishes first-hand reviews of fine dining, omakase, restaurants and wine.",
    "",
    "## Contact",
    "",
    `- Email: ${CONTACT_EMAIL}`,
    `- Instagram: ${INSTAGRAM_URL}`,
    "- Naver Blog (original Korean posts): https://blog.naver.com/gourmevel",
    "",
    "## Pages",
    "",
    ...LIST_PAGES.map(({ key, label }) => `- [${label}](${SITE}${PAGES[key].path}): ${PAGES[key].description}`),
    `- [About](${SITE}${PAGES.about.path}): ${PAGES.about.description}`,
    `- [Contact](${SITE}${PAGES.contact.path}): ${PAGES.contact.description}`,
    `- [Sitemap](${SITE}/sitemap.xml)`,
    "",
    "## Languages",
    "",
    "Reviews are written in Korean and translated. List pages are Korean only. Each review below shows the languages it is available in.",
    "",
    `- ko (${LOCALE_INFO.ko.label}): ${SITE}/reviews/{id}`,
    ...LOCALES.map((l) => `- ${l} (${LOCALE_INFO[l].label}): ${SITE}/${l}/reviews/{id}`),
    ...groups.flatMap((g) => {
      const lines = g.posts.flatMap(reviewLine);
      return lines.length ? ["", `## ${g.label} reviews`, "", ...lines] : [];
    }),
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
