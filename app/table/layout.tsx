import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/table/table.css";

export const metadata: Metadata = { title: "Gourmevel Table (시안)", robots: { index: false, follow: false } };

/** 시안: 예시 내용뿐이라 실제 사이트(gourmevel.com)에서는 404. 로컬과 미리보기 배포에서만 열린다 */
export default function TableLayout({ children }: { children: React.ReactNode }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <>
      {children}
      <p className="table-draft">시안 · 모두 예시 내용입니다</p>
    </>
  );
}
