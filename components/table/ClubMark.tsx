/** 고메블 로고 + Dining Club. 로고와 같은 굵고 가는 획의 Bodoni 로 아래에 작게 적는다. 크기는 font-size 로 (로고 폭 = 7.5em) */
export default function ClubMark({ className = "" }: { className?: string }) {
  return (
    <span className={`club-mark ${className}`}>
      <span className="wordmark" />
      <span className="club-mark-name">Dining Club</span>
    </span>
  );
}
