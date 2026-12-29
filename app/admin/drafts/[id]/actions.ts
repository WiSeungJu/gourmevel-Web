"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import { deleteDraft, setStatus } from "@/lib/admin/drafts";

export async function markDone(id: string, done: boolean) {
  if (!(await isAdmin())) throw new Error("권한이 없어요");
  await setStatus(id, done ? "done" : "new");
  revalidatePath(`/admin/drafts/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/submit");
}

export async function removeDraft(id: string) {
  if (!(await isAdmin())) throw new Error("권한이 없어요");
  await deleteDraft(id);
  revalidatePath("/admin");
  revalidatePath("/admin/submit");
  redirect("/admin/submit");
}
