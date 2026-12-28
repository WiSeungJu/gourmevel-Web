"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export default function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-paper text-ink">
      <form action={action} className="w-full max-w-[340px]">
        <p className="kicker text-ink/45">Gourmevel</p>
        <h1 className="text-[26px] mt-2 mb-8">Admin</h1>
        {configured ? (
          <>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="비밀번호"
              required
              autoFocus
              className="w-full h-12 px-4 border border-ink/20 bg-transparent outline-none focus:border-ink"
            />
            {state.error && <p className="mt-3 text-[13px] text-red-700">{state.error}</p>}
            <button
              type="submit"
              disabled={pending}
              className="w-full h-12 mt-4 bg-ink text-paper text-[14px] disabled:opacity-50"
            >
              {pending ? "확인 중…" : "들어가기"}
            </button>
          </>
        ) : (
          <p className="text-[14px] leading-relaxed text-ink/70">
            아직 어드민 비밀번호가 설정되지 않았어요. Vercel 환경 변수에 <code>ADMIN_PASSWORD</code>(12자 이상)를 넣고
            다시 배포하면 열립니다.
          </p>
        )}
      </form>
    </div>
  );
}
