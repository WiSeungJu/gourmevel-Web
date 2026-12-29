"use server";

import { revalidatePath } from "next/cache";
import { contributorName, whoami } from "@/lib/admin/auth";
import { createDraft, type DraftInput } from "@/lib/admin/drafts";

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitDraft(input: DraftInput): Promise<SubmitResult> {
  const who = await whoami();
  if (!who) return { ok: false, error: "로그인 만료" };
  if (!input.title?.trim()) return { ok: false, error: "이름 없음" };
  if (!input.text?.trim() && !input.photos?.length) return { ok: false, error: "내용 없음" };
  if (input.photos.length > 120) return { ok: false, error: "사진 최대 120장" };
  try {
    await createDraft(input, who === "contributor" ? contributorName() : "Gourmevel");
    revalidatePath("/admin/submit");
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "저장 실패" };
  }
}
