/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { NaverPost, naverPostHref } from "@/sanity/lib/naver";
import { FadeIn, ImagePlaceholder, fmtDate } from "@/components/ui/editorial";

export default function NaverCard({
  post,
  delay = 0,
}: {
  post: NaverPost;
  delay?: number;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <FadeIn delay={delay}>
      <Link href={naverPostHref(post)} className="group block" data-ga="post_click" data-ga-post-title={post.title}>
        <div className="relative aspect-[4/3] overflow-hidden bg-ink/[0.05]">
          {post.thumbnail && !failed ? (
            <img
              src={post.thumbnail}
              alt={post.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className="absolute inset-0 w-full h-full object-cover img-soft"
            />
          ) : (
            <ImagePlaceholder />
          )}
        </div>
        <div className="pt-3 md:pt-5 text-center">
          <p className="kicker text-ink/60 tabular-nums !text-[10px] md:!text-[11px]">
            {post.category ? <span className="text-green block md:inline md:mr-3">{post.category}</span> : null}
            {fmtDate(post.pubDate)}
          </p>
          <h3 className="font-serif font-medium text-[14.5px] md:text-[19px] leading-[1.5] md:leading-[1.55] mt-2 md:mt-3 line-clamp-2 break-keep transition-colors duration-500 group-hover:text-green">
            {post.title}
          </h3>
        </div>
      </Link>
    </FadeIn>
  );
}
