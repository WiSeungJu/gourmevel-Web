// 어떤 글이 어떤 언어로 번역돼 있는지 (content/i18n/index.json, 번역을 넣을 때 함께 갱신)
import index from "@/content/i18n/index.json";
import { LOCALES, type AnyLocale, type Locale } from "@/lib/articleI18n";

const AVAILABLE = index as Record<Locale, string[]>;

export function translatedLangs(id: string): Locale[] {
  return LOCALES.filter((l) => AVAILABLE[l]?.includes(id));
}

export function reviewPath(id: string, lang: AnyLocale): string {
  return lang === "ko" ? `/reviews/${id}` : `/${lang}/reviews/${id}`;
}
