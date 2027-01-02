"use client";

import { useRef, useState } from "react";
import Cloth from "@/components/table/Cloth";
import Embroidery from "@/components/table/Embroidery";
import Ring from "@/components/table/Ring";
import { NEXT } from "@/components/table/sample";

type Step = "open" | "deposit" | "done";
type Lenis = { scrollTo: (el: HTMLElement, o?: { offset?: number }) => void };

export default function Reserve() {
  const [seat, setSeat] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("open");
  const panel = useRef<HTMLDivElement>(null);
  const left = NEXT.seats - NEXT.takenSeats.length;

  const toPanel = () => {
    const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
    if (!panel.current) return;
    if (lenis) lenis.scrollTo(panel.current, { offset: -110 });
    else panel.current.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const reset = () => {
    setStep("open");
    setSeat(null);
  };

  const place = (i: number) => {
    const taken = NEXT.takenSeats.includes(i);
    const mine = seat === i;
    if (taken)
      return (
        <div key={i} className="seat seat-taken" role="img" aria-label={`${i + 1}번 자리, 예약됨`}>
          <Ring kind="taken" />
          <span className="seat-name">예약됨</span>
        </div>
      );
    return (
      <button key={i} type="button" className="seat seat-free" aria-pressed={mine} disabled={step !== "open"} onClick={() => setSeat(mine ? null : i)} aria-label={`${i + 1}번 자리, 비어 있음`}>
        <Ring kind={mine ? "mine" : "free"} />
        <span className="seat-name">{mine ? "내 자리" : "빈자리"}</span>
      </button>
    );
  };

  return (
    <>
      <Cloth className="tabletop">
        <div className="tabletop-body">
          <div className="tabletop-row">{[0, 1, 2, 3].map(place)}</div>
          <div className="tabletop-center">
            <Embroidery text="By the Fire" className="tabletop-script" />
            <h1>{NEXT.title}</h1>
            <p>{NEXT.date}</p>
            <div className="tabletop-action" aria-live="polite">
              {seat === null ? <p>{left}자리 남았어요. 자리를 골라 주세요.</p> : <button type="button" className="label-button" onClick={toPanel}>이 자리로 예약하기</button>}
            </div>
          </div>
          <div className="tabletop-row">{[4, 5, 6, 7].map(place)}</div>
        </div>
      </Cloth>

      <div className="booking">
        <section className="menu-card">
          <h2>그날의 코스</h2>
          <ul>{NEXT.course.map((c) => <li key={c}>{c}</li>)}</ul>
          <p>{NEXT.wine}</p>
        </section>

        <div className="booking-text" ref={panel}>
          <p className="booking-intro">{NEXT.intro}</p>
          <dl>
            <div><dt>장소</dt><dd>{NEXT.place}</dd></div>
            <div><dt>비용</dt><dd>{NEXT.cost}</dd></div>
            <div><dt>예약금</dt><dd>{NEXT.deposit}</dd></div>
          </dl>
          <div aria-live="polite">
            {step === "open" && (
              <>
                <p className="booking-rule">모임 7일 전까지 취소하시면 예약금을 전액 돌려드려요.</p>
                <button type="button" className="label-button" disabled={seat === null} onClick={() => setStep("deposit")}>
                  {seat === null ? "자리를 먼저 골라 주세요" : "예약하기"}
                </button>
              </>
            )}
            {step === "deposit" && (
              <>
                <h2>예약금을 보내 주세요</h2>
                <p>24시간 안에 {NEXT.deposit}을 입금해 주세요. 확인되면 예약이 확정돼요.</p>
                <p className="booking-account">○○은행 000-0000-0000<br />예금주 고메블</p>
                <button type="button" className="label-button" onClick={() => setStep("done")}>입금했습니다</button>
                <button type="button" className="quiet-button" onClick={reset}>신청 취소</button>
              </>
            )}
            {step === "done" && (
              <>
                <h2>예약 신청이 완료됐습니다</h2>
                <p>입금을 확인하고 이메일로 예약 확정 안내를 보내드릴게요.</p>
                <button type="button" className="quiet-button" onClick={reset}>시안 처음으로</button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
