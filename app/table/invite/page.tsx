import Footer from "@/components/layout/Footer";
import Signature from "@/components/about/Signature";
import "@/components/about/note.css";
import ClubMark from "@/components/table/ClubMark";
import Cloth from "@/components/table/Cloth";
import Embroidery from "@/components/table/Embroidery";
import InviteForm from "@/components/table/InviteForm";
import Pin from "@/components/table/Pin";
import Thread from "@/components/table/Thread";

const SEATS = [
  ["Table", "테이블", "예약이 어렵거나 여럿이 가야 하는 곳에 함께 가요."],
  ["Wine", "와인", "마시고 싶은 와인을 한 병씩 가져와서 나눠 마셔요."],
  ["Private", "대관", "레스토랑을 빌려서 셰프의 스페셜 코스를 함께 즐겨요."],
];

export default function InvitePage() {
  return (
    <>
      <main className="invite table-root">
        <Cloth className="invite-cover">
          <span className="invite-logo" role="img" aria-label="Gourmevel Dining Club"><ClubMark /></span>
          <div className="invite-body">
            <h1><Embroidery text="A Seat for You" narrow={["A Seat", "for You"]} sewYou /></h1>
            <p className="invite-only">By Invitation Only</p>
            <p className="invite-lead">고메블 다이닝 클럽에 초대합니다.</p>
          </div>
          <span className="invite-tail"><Thread d="M50 0 L50 100" afterTitle /></span>
        </Cloth>

        <Pin hold={0.45}>
          <Thread d="M50 0 L50 100" />
          <section className="letter" data-veil>
            <p>안녕하세요, 고메블 매거진 위승주입니다.</p>
            <p>고메블 다이닝 클럽은 미식을 좋아하는 분들과 좋은 시간과 경험을 나누고 싶어서 만들었습니다. 그래서 미식에 진심인 분들만 추천을 받아 한 분씩 초대하고 있습니다.</p>
            <p>예약이 어려운 다이닝에 함께 가고, 여러 와인을 비교하며 마시고, 편하게 이야기 나누면서 미식을 더 다채롭게 즐겨요.</p>
            <p>함께할 날을 기다리고 있겠습니다. 감사합니다.</p>
            <div className="letter-sign"><Signature text="Seungju Wi" /><span>위승주 드림</span></div>
          </section>

        </Pin>
        <Pin hold={0.75}>
          <Thread d="M50 0 L50 100" narrow="M50 0 C50 6 6 3 6 10 L6 100" around=".kinds-head" />
          <section className="kinds">
            <header className="kinds-head">
              <h2>이런 시간을 함께해요</h2>
              <p>고메블 다이닝 클럽에서는 크게 세 가지 모임을 열어요.</p>
            </header>
            {SEATS.map(([en, ko, text]) => (
              <div key={en} className="kind">
                <Embroidery text={en} />
                <div>
                  <h3>{ko}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </section>
        </Pin>

        <Cloth className="invite-reply">
          <div className="reply">
            <InviteForm />
          </div>
        </Cloth>
      </main>
      <Footer />
    </>
  );
}
