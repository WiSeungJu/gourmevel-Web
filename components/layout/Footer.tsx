import Link from "next/link";

const COLS = [
  {
    title: "Explore",
    links: [
      { label: "Gourmet", href: "/gourmet" },
      { label: "Wine", href: "/wine" },
      { label: "Stories", href: "/stories" },
      { label: "Photography", href: "/photography" },
      { label: "About", href: "/about" },
    ],
  },
  {
    title: "Social",
    links: [
      { label: "Instagram", href: "https://www.instagram.com/gourmevel/", external: true },
      { label: "Naver Blog", href: "https://blog.naver.com/gourmevel", external: true },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "개인정보처리방침", href: "/privacy" },
      { label: "이용약관", href: "/terms" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "sean@gourmevel.com", href: "mailto:sean@gourmevel.com", external: true },
      { label: "Media Kit", href: "/files/Gourmevel-MediaKit.pdf", external: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-green text-paper">
      <div className="max-w-screen-xl mx-auto px-6 md:px-10 pt-20 pb-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-14">
          <div className="col-span-2 md:col-span-4">
            <span className="wordmark w-40 text-paper" aria-label="Gourmevel" />
            <p className="nav-serif text-paper/80 mt-8">Taste the Extraordinary</p>
            <p className="text-[14px] text-paper/65 mt-3 leading-relaxed break-keep">
              평범한 일상 속 특별한 미식 경험을 찾는 당신을 위한 가이드.
            </p>
          </div>

          {COLS.map((col) => (
            <div key={col.title} className="md:col-span-2">
              <p className="nav-serif !text-[12px] text-paper/60 mb-5">{col.title}</p>
              <ul className="space-y-2.5 text-[15px] text-paper/85">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {"external" in l && l.external ? (
                      <a
                        href={l.href}
                        target={l.href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className="u-line hover:text-paper"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="u-line hover:text-paper">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-20 pt-6 border-t border-paper/15 flex flex-col md:flex-row md:items-end justify-between gap-4 text-[12px] leading-relaxed text-paper/60">
          <div>
            <p>385, Namgajwa-dong, Seodaemun-gu, Seoul</p>
            <p>Business Registration Number : 342-15-02376</p>
            <p>CEO: Seungju WI</p>
            <p>Contact: sean@gourmevel.com</p>
          </div>
          <p className="kicker !text-[10px]">© {new Date().getFullYear()} Gourmevel</p>
        </div>
      </div>
    </footer>
  );
}
