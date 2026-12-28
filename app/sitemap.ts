import { MetadataRoute } from 'next';
import { client } from '@/sanity/lib/client';
import { groq } from 'next-sanity';
import { fetchAllNaverPosts, naverPostHref } from '@/sanity/lib/naver';
import { LOCALE_INFO } from '@/lib/articleI18n';
import { reviewPath, translatedLangs } from '@/lib/reviewLangs';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://gourmevel.com';

  // 1. 고정된 정적 페이지들
  const staticRoutes = [
    '',
    '/about',
    '/gourmet',
    '/gourmet/omakase',
    '/gourmet/fine-dining',
    '/gourmet/restaurant',
    '/wine',
    '/stories',
    '/reviews',
    '/photography',
    '/contact',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  // 2. Sanity에서 Article 게시글 동적으로 가져오기
  const query = groq`*[_type == "article" && defined(slug.current)] {
    "slug": slug.current,
    publishedAt
  }`;

  const articles = await client.fetch(query);

  const articleRoutes = articles.map((article: any) => ({
    url: `${baseUrl}/article/${article.slug}`,
    lastModified: new Date(article.publishedAt || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // 3. 네이버 블로그 글 → 사이트 안 글 페이지 (/reviews/글번호)
  const naverPosts = await fetchAllNaverPosts().catch(() => []);
  const naverRoutes = naverPosts
    .map((post) => ({ post, href: naverPostHref(post) }))
    .filter(({ href }) => href.startsWith('/reviews/'))
    .flatMap(({ post, href }) => {
      // 번역본(/en·/ja·/zh)도 함께 싣고, 서로 다른 언어판임을 표시
      const id = href.slice('/reviews/'.length);
      const langs = translatedLangs(id);
      const languages = langs.length
        ? Object.fromEntries([
            ['ko', `${baseUrl}${href}`],
            ...langs.map((l) => [LOCALE_INFO[l].html, `${baseUrl}${reviewPath(id, l)}`]),
          ])
        : undefined;
      const base = {
        lastModified: post.pubDate ? new Date(post.pubDate) : new Date(),
        changeFrequency: 'monthly' as const,
        alternates: languages ? { languages } : undefined,
      };
      return [
        { url: `${baseUrl}${href}`, priority: 0.7, ...base },
        ...langs.map((l) => ({ url: `${baseUrl}${reviewPath(id, l)}`, priority: 0.6, ...base })),
      ];
    });

  return [...staticRoutes, ...articleRoutes, ...naverRoutes];
}
