# 리뷰 번역 (en / ja / zh)

번역본은 `content/i18n/{lang}/{글번호}.json` 에 "한국어 문장 → 번역" 사전으로 들어 있다.
사이트는 블로그 글을 실시간으로 읽고, 문장마다 사전에서 번역을 찾아 끼운다.
사전에 없는 문장(새 글, 블로그에서 고친 문장)은 한국어로 보인다.

새 글을 올렸거나 글을 고쳤을 때:

1. `npx -y tsx --tsconfig tsconfig.json scripts/i18n/extract.ts` → 번역이 필요한 문장만 `scripts/i18n/work/src/` 에 생김
2. `scripts/i18n/GUIDE.md` 대로 번역해 `scripts/i18n/work/out/{en,ja,zh}/{id}.json` 에 저장 (Claude에게 "새 글 번역해줘")
3. `python3 scripts/i18n/import.py` → 사전에 합치고 `content/i18n/index.json` 갱신
