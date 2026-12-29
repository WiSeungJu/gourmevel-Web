// 기고자 초안 보관함 (Vercel Blob, 비공개 저장소)
//   drafts/{id}.json        : 초안 내용
//   drafts/photos/{uuid}.jpg : 사진 (어드민 로그인한 사람만 /api/admin/photo 로 볼 수 있다)
// 사이트에는 올라가지 않는다. 대표님이 보고 다듬어서 네이버 블로그에 올리면, 사이트는 원래대로 블로그 글을 가져온다.
import "server-only";
import { randomUUID } from "crypto";
import { del, get, list, put } from "@vercel/blob";
import { RESTAURANT_TYPES, type Block, type DraftPhoto, type Kind } from "./template";

export const blobConfigured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export const CATEGORIES = [...RESTAURANT_TYPES, { value: "wine", label: "와인" }];
export const categoryLabel = (v: string) => CATEGORIES.find((c) => c.value === v)?.label ?? v;

export type DraftInput = {
  kind: Kind;
  title: string;
  location: string;
  visitedAt: string;
  category: string;
  /** 정보 칸 (원어 상호, 주소, 빈티지 …) */
  info: Record<string, string>;
  /** 템플릿 순서대로의 칸. 맛 리뷰 접시는 key "dish" */
  blocks: Block[];
  /** blocks 를 블로그 순서로 이어 붙인 글 (복사용) */
  text: string;
  note: string;
  /** 모든 사진, 글 순서대로 (내려받기·삭제용) */
  photos: DraftPhoto[];
};

export type Draft = DraftInput & {
  id: string;
  contributor: string;
  createdAt: string;
  /** new: 새로 들어옴 / done: 블로그에 올림 */
  status: "new" | "done";
};

export const PHOTO_PREFIX = "drafts/photos/";
const jsonPath = (id: string) => `drafts/${id}.json`;
const validId = (id: string) => /^[0-9a-f-]{36}$/.test(id);

export async function savePhoto(file: Blob, contentType: string) {
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const r = await put(`${PHOTO_PREFIX}${randomUUID()}.${ext}`, file, { access: "private", contentType });
  return r.pathname;
}

export async function createDraft(input: DraftInput, contributor: string) {
  const ok = (p: DraftPhoto) => typeof p?.path === "string" && p.path.startsWith(PHOTO_PREFIX);
  const draft: Draft = {
    ...input,
    title: input.title.trim(),
    photos: input.photos.filter(ok),
    blocks: (input.blocks ?? []).map((b) => ({ ...b, photos: b.photos.filter(ok) })),
    id: randomUUID(),
    contributor,
    createdAt: new Date().toISOString(),
    status: "new",
  };
  await put(jsonPath(draft.id), JSON.stringify(draft), { access: "private", contentType: "application/json" });
  return draft.id;
}

export async function getDraft(id: string): Promise<Draft | null> {
  if (!validId(id)) return null;
  const r = await get(jsonPath(id), { access: "private", useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text()) as Draft;
}

export async function listDrafts(contributor?: string): Promise<Draft[]> {
  if (!blobConfigured()) return [];
  const { blobs } = await list({ prefix: "drafts/", limit: 1000 });
  const ids = blobs
    .map((b) => b.pathname.match(/^drafts\/([0-9a-f-]{36})\.json$/)?.[1])
    .filter((x): x is string => !!x);
  const all = (await Promise.all(ids.map(getDraft))).filter((d): d is Draft => !!d);
  return all
    .filter((d) => !contributor || d.contributor === contributor)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function setStatus(id: string, status: Draft["status"]) {
  const d = await getDraft(id);
  if (!d) throw new Error("초안을 찾을 수 없어요");
  await put(jsonPath(id), JSON.stringify({ ...d, status }), {
    access: "private",
    contentType: "application/json",
    allowOverwrite: true,
  });
}

export async function deleteDraft(id: string) {
  const d = await getDraft(id);
  if (!d) return;
  await del([jsonPath(id), ...d.photos.map((p) => p.path)]);
}
