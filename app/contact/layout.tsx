import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// 푸터 연도가 배포 시점에 굳지 않게 하루 한 번 새로 만든다
export const revalidate = 86400;

// page.tsx 는 문의 양식 때문에 클라이언트 컴포넌트라 metadata 를 여기서 내보낸다
export const metadata: Metadata = pageMetadata("contact");

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
