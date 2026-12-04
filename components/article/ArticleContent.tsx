"use client";

import { PortableText, PortableTextComponents } from "next-sanity";
import { urlFor } from "@/sanity/lib/image";
import Image from "next/image";

// 커스텀 스타일 정의
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => (
      <p className="font-serif text-[17px] md:text-[19px] leading-[2.05] text-ink/80 mb-8 break-keep">
        {children}
      </p>
    ),
    h2: ({ children }) => (
      <h2 className="font-serif font-medium text-2xl md:text-[32px] leading-[1.5] mt-16 mb-6">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="font-serif font-medium text-xl md:text-2xl leading-[1.5] mt-12 mb-5">
        {children}
      </h3>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-14 py-2 text-center font-serif text-xl md:text-2xl leading-[1.8] text-green break-keep">
        {children}
      </blockquote>
    ),
  },
  types: {
    image: ({ value }) => {
      return (
        <div className="relative w-full aspect-[16/10] my-14 bg-ink/[0.05]">
          <Image
            src={urlFor(value).url()}
            alt={value.alt || "Article Image"}
            fill
            className="object-cover"
          />
          {value.caption && (
            <p className="absolute -bottom-8 left-0 w-full text-center kicker text-ink/55">
              {value.caption}
            </p>
          )}
        </div>
      );
    },
  },
  marks: {
    link: ({ children, value }) => {
      const rel = !value.href.startsWith("/") ? "noreferrer noopener" : undefined;
      return (
        <a 
          href={value.href} 
          rel={rel} 
          className="text-green underline underline-offset-4 decoration-green/40 hover:decoration-green transition-colors"
        >
          {children}
        </a>
      );
    },
  },
};

export default function ArticleContent({ content }: { content: any }) {
  if (!content || !Array.isArray(content)) return null;

  // 기존 PortableText 방식인지 확인 (첫 번째 요소가 block이거나 image인 경우)
  const isLegacyBody = content[0]?._type === 'block' || content[0]?._type === 'image';

  if (isLegacyBody) {
    return (
      <div className="max-w-none">
        <PortableText value={content} components={components} />
      </div>
    );
  }

  // 새로운 섹션 기반 레이아웃 (사진 + 글 고정 틀)
  return (
    <div className="flex flex-col gap-24">
      {content.map((section: any) => {
        // layout에 따라 클래스 조정 가능 (현재는 기본 상하 배치)
        return (
          <section key={section._key} className="flex flex-col gap-8">
            {/* 이미지 영역 */}
            {section.image && (
              <figure className="relative w-full aspect-[16/10] bg-ink/[0.05] overflow-hidden">
                <Image
                  src={urlFor(section.image).url()}
                  alt={section.image.alt || ""}
                  fill
                  className="object-cover"
                />
              </figure>
            )}
            
            {/* 텍스트 영역 */}
            {section.text && (
              <div className="max-w-none">
                <PortableText value={section.text} components={components} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

