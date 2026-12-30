import { client } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ArticleContent from "@/components/article/ArticleContent";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 3600;

// Params 타입 정의
interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;

  // Sanity Query
  const query = `*[_type == "article" && slug.current == "${slug}"][0] {
    _id,
    title,
    subtitle,
    mainImage,
    categories,
    publishedAt,
    content,
    author
  }`;

  const article = await client.fetch(query);

  // 더미 데이터 (데이터가 없을 경우 보여줄 예시)
  const dummyArticle = {
    title: "The Art of Fermentation",
    subtitle: "시간이 빚어내는 미각의 깊이에 대하여",
    categories: ["Essay"],
    publishedAt: "2024-03-15T09:00:00.000Z",
    author: "Gourmevel",
    mainImage: null, // Image 컴포넌트에서 처리
    content: [ // 새로운 구조의 더미 데이터
      {
        _key: "1",
        layout: "top",
        text: [
          {
            _type: "block",
            style: "normal",
            children: [{ _type: "span", text: "진정한 맛은 시간 속에서 완성됩니다. 우리는 종종 빠름을 미덕으로 여기는 세상에 살고 있지만, 미식의 세계에서만큼은 기다림이 곧 예술이 되기도 합니다." }]
          }
        ]
      },
      {
        _key: "2",
        layout: "top",
        text: [
           {
            _type: "block",
            style: "h3",
            children: [{ _type: "span", text: "기다림의 미학" }]
          },
          {
            _type: "block",
            style: "normal",
            children: [{ _type: "span", text: "발효는 단순히 식재료를 보존하는 기술을 넘어, 새로운 차원의 맛을 창조하는 과정입니다." }]
          }
        ]
      }
    ]
  };

  // 실제 데이터가 없으면 더미 데이터 사용 (개발 중 편의를 위해)
  // 실제 배포 시에는 if (!article) return notFound(); 로 변경 권장
  const data = article || (slug.includes("dummy") || slug.includes("art") ? dummyArticle : null);

  if (!data) return notFound();

  const getImageUrl = (image: any) => {
    if (!image) return "https://images.unsplash.com/photo-1542129202-e2c72b216124?q=80&w=2692&auto=format&fit=crop";
    if (image.asset?.url) return image.asset.url;
    return urlFor(image).width(1920).url();
  };

  const date = data.publishedAt ? new Date(data.publishedAt) : null;
  const dateLabel =
    date && !isNaN(date.getTime())
      ? `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`
      : "";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header back />

      <main>
        <header className="px-6 pt-24 md:pt-32 pb-8 md:pb-10 text-center">
          <p className="kicker text-ink/60 tabular-nums">
            <span className="text-green mr-3">{data.categories?.[0] || "Story"}</span>
            {dateLabel}
          </p>
          <h1 className="font-display text-[28px] md:text-[40px] leading-[1.25] max-w-3xl mx-auto mt-3 md:mt-4 text-balance break-keep">
            {data.title}
          </h1>
          {data.subtitle && (
            <p className="font-serif text-[17px] md:text-lg text-ink/65 leading-[1.9] max-w-xl mx-auto mt-3 md:mt-4 break-keep">
              {data.subtitle}
            </p>
          )}
          <p className="kicker text-ink/55 mt-4 md:mt-5">By {data.author || "Gourmevel Editor"}</p>
        </header>

        <figure className="px-6 md:px-10">
          <div className="relative max-w-screen-xl mx-auto aspect-[4/5] md:aspect-[16/8] overflow-hidden bg-ink/[0.05]">
            <Image src={getImageUrl(data.mainImage)} alt={data.title} fill sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" priority />
          </div>
        </figure>

        <article className="max-w-[680px] mx-auto px-6 py-20 md:py-28">
          <ArticleContent content={data.content || data.body} />

          <div className="mt-24 pt-10 border-t border-ink/10 text-center">
            <p className="nav-label text-ink/60 mb-8">Thanks for reading</p>
            <Link
              href="/reviews"
              className="inline-block nav-label !text-[12px] border border-ink/25 px-9 py-4 hover:bg-ink hover:text-paper hover:border-ink transition-colors duration-700 ease-calm"
            >
              Back to Reviews
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
