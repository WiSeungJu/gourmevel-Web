"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

type Provider = "kakao" | "google";
type Step = "login" | "form" | "sent";

/** 시안용: 로그인하면 받아 오는 값. 카카오는 심사 전에는 실명을 주지 않아 빈칸으로 둔다 */
const ACCOUNT: Record<Provider, { label: string; name: string; email: string }> = {
  kakao: { label: "카카오", name: "", email: "hong@example.com" },
  google: { label: "구글", name: "홍길동", email: "hong@example.com" },
};

type Key = "name" | "phone" | "email" | "referrer" | "meal";

/** 숫자만 남겨 010-0000-0000 으로. +82 10… 으로 붙여 넣은 번호도 받는다 */
function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^82(?=10)/, "0").slice(0, 11);
  return [d.slice(0, 3), d.slice(3, 7), d.slice(7)].filter(Boolean).join("-");
}

const CHECK: Partial<Record<Key, (v: string) => boolean>> = {
  name: (v) => v.trim().length > 0,
  phone: (v) => /^010-\d{4}-\d{4}$/.test(v),
  email: (v) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(v.trim()),
  referrer: (v) => v.trim().length > 0,
};
const ERROR: Partial<Record<Key, string>> = {
  phone: "010으로 시작하는 번호 11자리를 적어 주세요.",
  email: "이메일 주소를 다시 확인해 주세요.",
};

export default function InviteForm() {
  const [step, setStep] = useState<Step>("login");
  const [provider, setProvider] = useState<Provider>("kakao");
  const title = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const [values, setValues] = useState<Record<Key, string>>({ name: "", phone: "", email: "", referrer: "", meal: "" });
  const [left, setLeft] = useState<Partial<Record<Key, boolean>>>({});
  const ready = (Object.keys(CHECK) as Key[]).every((k) => CHECK[k]!(values[k]));

  // 단계가 바뀌면 화면 낭독기가 새 제목부터 읽게
  useEffect(() => {
    if (first.current) first.current = false;
    else title.current?.focus({ preventScroll: true });
  }, [step]);

  const login = (p: Provider) => {
    setProvider(p);
    setValues((v) => ({ ...v, name: ACCOUNT[p].name, email: ACCOUNT[p].email }));
    setLeft({});
    setStep("form");
  };

  const set = (k: Key, v: string) => setValues((p) => ({ ...p, [k]: v }));
  const onPhone = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const v = formatPhone(el.value);
    // 가운데를 고칠 때 커서가 끝으로 튀지 않게, 앞에 있던 숫자 개수만큼의 자리로 돌려놓는다
    const caret = el.selectionStart ?? el.value.length;
    const atEnd = caret === el.value.length;
    const before = el.value.slice(0, caret).replace(/\D/g, "").length;
    set("phone", v);
    if (atEnd) return;
    requestAnimationFrame(() => {
      let pos = 0;
      for (let n = 0; pos < v.length && n < before; pos++) if (v[pos] !== "-") n++;
      el.setSelectionRange(pos, pos);
    });
  };

  const field = (k: Key) => {
    const bad = !!left[k] && !!values[k] && !!ERROR[k] && !CHECK[k]!(values[k]);
    return {
      bad,
      props: {
        id: `invite-${k}`,
        name: k,
        value: values[k],
        onBlur: () => setLeft((p) => ({ ...p, [k]: true })),
        "aria-invalid": bad || undefined,
        "aria-describedby": bad ? `invite-${k}-error` : undefined,
      },
    };
  };
  const text = (k: Key, label: string, input: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const { bad, props } = field(k);
    return (
      <div className="reply-field">
        <label htmlFor={props.id}>{label} <span className="reply-must">필수</span></label>
        <input required onChange={(e) => set(k, e.target.value)} {...props} {...input} />
        {bad && <p id={`invite-${k}-error`} className="reply-error">{ERROR[k]}</p>}
      </div>
    );
  };

  return (
    <section className="reply-card">
      {step === "login" && (
        <>
          <h2 ref={title} tabIndex={-1}>함께하기</h2>
          <p>고메블 다이닝 클럽에 관심 가져 주셔서 감사합니다.<br />카카오나 구글 계정으로 간편하게 가입해 주세요.</p>
          <div className="login-buttons">
            <button type="button" className="login-kakao" onClick={() => login("kakao")}>
              <svg viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 3.500C6.500 3.500 2 7 2 11.300c0 2.800 1.900 5.200 4.700 6.600l-1 3.500c-.1.300.300.600.500.400l4.200-2.800c.5.100 1.100.100 1.600.100 5.500 0 10-3.500 10-7.800S17.500 3.500 12 3.500Z" /></svg>
              카카오로 시작하기
            </button>
            <button type="button" className="login-google" onClick={() => login("google")}>
              <svg viewBox="0 0 48 48" aria-hidden>
                <path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" />
                <path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" />
                <path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" />
                <path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" />
              </svg>
              구글로 시작하기
            </button>
          </div>
        </>
      )}
      {step === "form" && (
        <>
          <h2 ref={title} tabIndex={-1}>거의 다 됐어요</h2>
          <p>아래 내용만 확인해 주시면 오픈채팅방으로 초대해 드릴게요.</p>
          <p className="login-as">
            {ACCOUNT[provider].label} 계정으로 로그인했어요.
            <button type="button" onClick={() => setStep("login")}>다른 계정으로 하기</button>
          </p>
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (ready) setStep("sent"); }}>
            {text("name", "이름", { autoComplete: "name" })}
            {text("email", "이메일", { type: "email", autoComplete: "email", autoCapitalize: "none" })}
            {text("phone", "전화번호", { type: "tel", inputMode: "numeric", autoComplete: "tel", placeholder: "010-0000-0000", onChange: onPhone })}
            {text("referrer", "추천해 주신 분")}
            <div className="reply-field">
              <label htmlFor="invite-meal">최근에 맛있게 드신 곳 <span>선택</span></label>
              <textarea rows={2} onChange={(e) => set("meal", e.target.value)} {...field("meal").props} />
            </div>
            <button type="submit" className="label-button" disabled={!ready}>가입 신청하기</button>
          </form>
        </>
      )}
      {step === "sent" && (
        <>
          <h2 ref={title} tabIndex={-1}>감사합니다</h2>
          <p>확인하고 이메일로 연락드릴게요.</p>
          <p className="invite-small">시안이라 실제로 전송되지는 않았습니다.</p>
        </>
      )}
    </section>
  );
}
