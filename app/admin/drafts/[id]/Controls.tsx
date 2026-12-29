"use client";

import { useState, useTransition } from "react";
import { markDone, removeDraft } from "./actions";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="text-[13px] border border-ink/20 px-3 py-1.5 hover:bg-ink hover:text-paper transition-colors"
    >
      {done ? "복사했어요" : label}
    </button>
  );
}

export function StatusControls({ id, done }: { id: string; done: boolean }) {
  const [pending, start] = useTransition();
  const [arm, setArm] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => markDone(id, !done))}
        className={`h-10 px-5 text-[13px] disabled:opacity-50 ${done ? "border border-ink/20" : "bg-ink text-paper"}`}
      >
        {done ? "다시 '검토 중'으로" : "블로그에 올렸어요 (완료 표시)"}
      </button>
      {/* 실수로 지우지 않게 두 번 눌러야 지워진다 */}
      <button
        type="button"
        disabled={pending}
        onClick={() => (arm ? start(() => removeDraft(id)) : setArm(true))}
        onBlur={() => setArm(false)}
        className={`h-10 px-4 text-[13px] disabled:opacity-50 ${arm ? "bg-red-700 text-white" : "text-red-700/80 hover:text-red-700"}`}
      >
        {arm ? "정말 지울까요? 한 번 더 누르면 사진까지 삭제" : "초안 삭제"}
      </button>
    </div>
  );
}
