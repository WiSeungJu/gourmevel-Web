// 비공개 저장소의 초안 사진 보여주기·내려받기. 로그인한 사람만.
import { get } from "@vercel/blob";
import { whoami } from "@/lib/admin/auth";
import { PHOTO_PREFIX } from "@/lib/admin/drafts";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await whoami())) return new Response("로그인이 필요해요", { status: 401 });
  const url = new URL(req.url);
  const path = url.searchParams.get("p") ?? "";
  if (!path.startsWith(PHOTO_PREFIX) || path.includes("..")) return new Response("Not found", { status: 404 });

  const r = await get(path, { access: "private" });
  if (!r || r.statusCode !== 200) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": r.blob.contentType,
    "Cache-Control": "private, max-age=3600",
  });
  const name = url.searchParams.get("download");
  if (name) headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
  return new Response(r.stream, { headers });
}
