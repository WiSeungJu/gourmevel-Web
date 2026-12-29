// 초안용 사진 한 장 올리기 → 비공개 Blob 저장소. 대표님·기고자만.
// Vercel 함수는 요청 본문이 4.5MB까지라, 브라우저에서 줄여서 한 장씩 보낸다.
import { NextResponse } from "next/server";
import { whoami } from "@/lib/admin/auth";
import { blobConfigured, savePhoto } from "@/lib/admin/drafts";

export const dynamic = "force-dynamic";
const MAX = 4.4 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await whoami())) return NextResponse.json({ error: "로그인이 필요해요" }, { status: 401 });
  if (!blobConfigured()) return NextResponse.json({ error: "사진 저장소가 아직 연결되지 않았어요" }, { status: 503 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "파일이 없어요" }, { status: 400 });
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return NextResponse.json({ error: "JPG·PNG 사진만 올릴 수 있어요" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "사진이 너무 커요 (4MB 이하)" }, { status: 413 });

  try {
    return NextResponse.json({ path: await savePhoto(file, file.type) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "올리기 실패" }, { status: 500 });
  }
}
