// 번역할 문장 뽑기: 블로그 글을 읽어, 아직 번역 사전에 없는 문장만 work/src/{id}.json 으로 쓴다.
// usage: npx tsx --tsconfig tsconfig.json scripts/i18n/extract.ts [id ...]
//   id 없이 실행하면 블로그 전체 글을 훑어 새 글·고친 문장만 골라낸다.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { fetchNaverArticle } from "@/lib/naverArticle";
import { articleSegments, LOCALES } from "@/lib/articleI18n";
import { fetchAllNaverPosts, naverPostHref } from "@/sanity/lib/naver";

const OUT = "scripts/i18n/work";

async function main() {
  let ids = process.argv.slice(2);
  if (!ids.length) {
    const posts = await fetchAllNaverPosts();
    ids = posts.map((p) => naverPostHref(p)).filter((h) => h.startsWith("/reviews/")).map((h) => h.slice(9));
  }
  mkdirSync(`${OUT}/src`, { recursive: true });
  let todo = 0;
  for (const id of ids) {
    const a = await fetchNaverArticle(id);
    if (!a) continue;
    const segs = articleSegments(a);
    // 세 언어 중 하나라도 빠진 문장만
    const missing = segs.filter((s) =>
      LOCALES.some((l) => {
        const f = `content/i18n/${l}/${id}.json`;
        return !existsSync(f) || !(s in JSON.parse(readFileSync(f, "utf8")).t);
      }),
    );
    if (!missing.length) continue;
    writeFileSync(`${OUT}/src/${id}.json`, JSON.stringify({ id, title: a.title, segments: missing }, null, 1));
    console.log(id, a.title, `${missing.length}/${segs.length} segments`);
    todo++;
  }
  console.log(todo ? `${todo} posts need translation → ${OUT}/src` : "all translated");
}
main();
