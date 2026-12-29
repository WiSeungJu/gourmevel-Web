"use server";

import { revalidatePath } from "next/cache";
import { contributorName, whoami } from "@/lib/admin/auth";
import { createDraft, type DraftInput } from "@/lib/admin/drafts";

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitDraft(input: DraftInput): Promise<SubmitResult> {
  const who = await whoami();
  if (!who) return { ok: false, error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  if (!input.title?.trim()) return { ok: false, error: "식당(글) 이름을 적어주세요." };
  if (!input.text?.trim() && !input.photos?.length) return { ok: false, error: "글이나 사진을 하나 이상 넣어주세요." };
  if (input.photos.length > 80) return { ok: false, error: "사진은 한 번에 80장까지예요." };
  try {
    await createDraft(input, who === "contributor" ? contributorName() : "Gourmevel");
    revalidatePath("/admin/submit");
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "저장하지 못했어요" };
  }
}
