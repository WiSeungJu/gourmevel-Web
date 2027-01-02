import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { FadeIn } from "@/components/ui/editorial";
import Polaroid from "@/components/about/Polaroid";
import { script } from "@/components/about/script";
import "@/components/about/note.css";
import Cloth from "@/components/table/Cloth";
import Embroidery from "@/components/table/Embroidery";
import Thread from "@/components/table/Thread";
import { NEXT, PAST } from "@/components/table/sample";

export default function TablePage() {
  return (
    <div className="bg-paper text-ink table-root">
      <Header overlay club />
      <main>
        <Cloth className="shared">
          <div className="shared-body">
            <h1><Embroidery text="Tables We Shared" narrow={["Tables", "We Shared"]} /></h1>
            <p>함께 먹고 마신 날들</p>
            <Link href="/table/next" className="place-card">
              <span>다음 모임</span>
              <strong>{NEXT.title}</strong>
              <span>{NEXT.date}, {NEXT.seats - NEXT.takenSeats.length}자리 남음</span>
            </Link>
          </div>
        </Cloth>

        <div className="album">
          <Thread
            d="M50 0 C50 6 27 5 27 14 S73 34 73 47 S27 67 27 80 S50 94 50 100"
            narrow="M50 0 C50 3 50 4 50 6 S4 10 4 20 S4 85 4 92 S50 97 50 100"
          />
          {PAST.map((m) => (
            <article key={m.title} className="past">
              <div className="past-photo">
                <Polaroid src={m.photo} alt={m.alt} />
                <span className={`past-pen ${script.className}`} aria-hidden>{m.pen}</span>
              </div>
              <FadeIn className="past-text">
                <p className="past-date">{m.date}, {m.people}</p>
                <h2>{m.title}</h2>
                <p className="past-note">{m.note}</p>
                <dl className="past-menu">
                  <div><dt>{m.kind === "와인" ? "곁들인 것" : "먹은 것"}</dt>{m.course.map((c) => <dd key={c}>{c}</dd>)}</div>
                  <div><dt>마신 것</dt>{m.wine.map((c) => <dd key={c}>{c}</dd>)}</div>
                </dl>
              </FadeIn>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
