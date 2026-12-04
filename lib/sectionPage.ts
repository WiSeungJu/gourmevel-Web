import { fetchAllNaverPosts, fetchNaverCategories } from "@/sanity/lib/naver";
import { Section, SubCategory, postsInSection, postsInSub, sectionHref, subHref } from "@/lib/categories";
import type { CategoryTab } from "@/components/category/CategoryClient";

/** 섹션/하위 카테고리 페이지 데이터 (서버 전용) */
export async function loadSection(section: Section, active?: SubCategory) {
  const [all, categories] = await Promise.all([fetchAllNaverPosts(), fetchNaverCategories()]);
  const sectionPosts = postsInSection(all, section, categories);

  const tabs: CategoryTab[] =
    section.subs.length > 0
      ? [
          { label: "All", href: sectionHref(section), count: sectionPosts.length, active: !active },
          ...section.subs.map((sub) => ({
            label: sub.label,
            href: subHref(section, sub),
            count: postsInSub(sectionPosts, sub).length,
            active: active?.slug === sub.slug,
          })),
        ]
      : [];

  return { tabs, posts: active ? postsInSub(sectionPosts, active) : sectionPosts };
}
