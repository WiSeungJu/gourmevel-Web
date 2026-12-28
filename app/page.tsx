import { client } from "@/sanity/lib/client";
import { projectId } from "@/sanity/env";
import { fetchAllNaverPosts, fetchNaverCategories } from "@/sanity/lib/naver";
import { GOURMET, WINE, monthlyPosts, postsInSection, postsInSub } from "@/lib/categories";
import HomeClient from "@/components/home/HomeClient";
import Landing from "@/components/home/Landing";
import { LANDING_SCRIPT } from "@/components/home/landingScript";

// Revalidate data every hour
export const revalidate = 3600;

export default async function Home() {
  let recentArticle = null;
  let topArticles = [];
  let allArticles = [];
  let instaPosts = [];
  let photos = [];

  if (projectId) {
    try {
      // 1. Recent Article (가장 최신 1개)
      const recentQuery = `*[_type == "article"] | order(publishedAt desc)[0] {
        _id,
        title,
        subtitle,
        slug,
        mainImage,
        categories,
        publishedAt,
        externalUrl
      }`;
      recentArticle = await client.fetch(recentQuery);

      // 2. Top Articles (isTop 체크된 것 중 3개, Recent와 중복 제외)
      // Recent가 있으면 해당 ID 제외하고 쿼리
      const excludeId = recentArticle?._id ? `&& _id != "${recentArticle._id}"` : "";
      
      const topQuery = `*[_type == "article" && isTop == true ${excludeId}] | order(publishedAt desc)[0...3] {
        _id,
        title,
        subtitle,
        slug,
        mainImage,
        categories,
        publishedAt,
        externalUrl
      }`;
      topArticles = await client.fetch(topQuery);

      // 3. All Articles (나머지, Recent와 Top에 포함된 것 제외)
      // Top Articles ID들도 제외 목록에 추가
      const topIds = topArticles.map((a: any) => a._id);
      const excludeIds = recentArticle ? [recentArticle._id, ...topIds] : [...topIds];
      const excludeFilter = excludeIds.length > 0 ? `&& !(_id in [${excludeIds.map((id: string) => `"${id}"`).join(',')}])` : "";

      const allQuery = `*[_type == "article" ${excludeFilter}] | order(publishedAt desc)[0...10] {
        _id,
        title,
        subtitle,
        slug,
        mainImage,
        categories,
        publishedAt,
        externalUrl
      }`;
      allArticles = await client.fetch(allQuery);

      // 4. Instagram (큐레이션, 최신 8개)
      const instaQuery = `*[_type == "instagramPost"] | order(postedAt desc)[0...8] {
        _id,
        caption,
        permalink,
        image,
        postedAt
      }`;
      instaPosts = await client.fetch(instaQuery);

      // 5. Photography (최신/대표 8개)
      const photosQuery = `*[_type == "photo"] | order(isFeatured desc, publishedAt desc)[0...8] {
        _id,
        place,
        caption,
        category,
        orientation,
        image
      }`;
      photos = await client.fetch(photosQuery);

    } catch (error) {
      console.warn("Failed to fetch data from Sanity:", error);
    }
  }

  // 네이버 블로그: 이번 달 새 글 + 카테고리 커버
  const [naverAll, naverCategories] = await Promise.all([fetchAllNaverPosts(), fetchNaverCategories()]);
  const monthly = monthlyPosts(naverAll);
  const coverOf = (posts: typeof naverAll) => posts.find((p) => p.thumbnail)?.thumbnail;
  const covers: Record<string, string | undefined> = {
    ...Object.fromEntries(GOURMET.subs.map((sub) => [sub.slug, coverOf(postsInSub(naverAll, sub))])),
    wine: coverOf(postsInSection(naverAll, WINE, naverCategories)),
  };

  // 첫 화면 사진 벽: 그동안 올린 포스트 썸네일
  const wall = naverAll.flatMap((p) => (p.thumbnail ? [p.thumbnail] : [])).slice(0, 42);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: LANDING_SCRIPT }} />
      {wall.length > 0 && <Landing images={wall} />}
      <HomeClient
      recentArticle={recentArticle}
      topArticles={topArticles}
      allArticles={allArticles}
      instaPosts={instaPosts}
      monthly={monthly}
      covers={covers}
      photos={photos}
    />
    </>
  );
}
