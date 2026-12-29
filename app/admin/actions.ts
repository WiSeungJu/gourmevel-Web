"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  OWNER_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  CONTRIB_COOKIE,
  checkContributorPassword,
  checkPassword,
  contributorToken,
  clearFails,
  loginBlocked,
  recordFail,
  sessionToken,
} from "@/lib/admin/auth";

export type LoginState = { error?: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (loginBlocked(ip)) return { error: "여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 시도하세요." };

  const pw = String(form.get("password") ?? "");
  const secure = process.env.NODE_ENV === "production";
  if (!checkPassword(pw) && checkContributorPassword(pw)) {
    // 기고자: 대시보드(통계)와 초안 보내기만
    clearFails(ip);
    const jar = await cookies();
    jar.set(CONTRIB_COOKIE, contributorToken(), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
    // 같이 일하는 사람의 사이트 방문도 GA 집계에서 뺀다
    jar.set(OWNER_COOKIE, "1", { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
    redirect("/admin");
  }
  if (!checkPassword(pw)) {
    recordFail(ip);
    await new Promise((r) => setTimeout(r, 800));
    return { error: "비밀번호가 맞지 않아요." };
  }
  clearFails(ip);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, sessionToken(), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
  // 이 브라우저의 사이트 방문은 GA 집계에서 뺀다
  jar.set(OWNER_COOKIE, "1", { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/admin");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CONTRIB_COOKIE);
  redirect("/admin");
}
