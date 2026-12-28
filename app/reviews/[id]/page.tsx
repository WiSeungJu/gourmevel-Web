import type { Metadata } from "next";
import ReviewArticle, { reviewMetadata } from "@/components/reviews/ReviewArticle";

export const revalidate = 3600;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return reviewMetadata(id, "ko");
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <ReviewArticle id={id} lang="ko" />;
}
