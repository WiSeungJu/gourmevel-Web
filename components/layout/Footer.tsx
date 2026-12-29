import Link from "next/link";

const SOCIAL = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/gourmevel/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-[18px] h-[18px]" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Naver Blog",
    href: "https://blog.naver.com/gourmevel",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]" aria-hidden>
        <path d="M4 3h5.6l4.9 7.3V3H20v18h-5.6l-4.9-7.3V21H4z" />
      </svg>
    ),
  },
];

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
    title: "Info",
    links: [
      { label: "개인정보처리방침", href: "/privacy" },
      { label: "이용약관", href: "/terms" },
      { label: "Media Kit", href: "/files/Gourmevel-MediaKit.pdf", external: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-green text-paper">
      <div className="max-w-screen-xl mx-auto px-6 md:px-10 pt-12 md:pt-20 pb-8 md:pb-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-8 md:gap-y-14">
          <div className="col-span-2 md:col-span-6">
            <span className="wordmark w-32 md:w-40 text-paper" aria-label="Gourmevel" />
            <p className="nav-label text-paper/80 mt-5 md:mt-8">Taste the Extraordinary</p>
            <p className="text-[13px] md:text-[14px] text-paper/65 mt-2 md:mt-3 leading-relaxed break-keep">
              평범한 일상 속 특별한 미식 경험을 찾는 당신을 위한 가이드
            </p>
            <div className="flex gap-2.5 mt-5 md:mt-7">
              {SOCIAL.map((x) => (
                <a
                  key={x.label}
                  href={x.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={x.label}
                  title={x.label}
                  className="w-10 h-10 rounded-full border border-paper/25 flex items-center justify-center text-paper/85 hover:bg-paper hover:text-green transition-colors duration-300"
                >
                  {x.icon}
                </a>
              ))}
            </div>
          </div>

          {COLS.map((col) => (
            <div key={col.title} className="md:col-span-3">
              <p className="nav-label !text-[12px] text-paper/60 mb-3 md:mb-5">{col.title}</p>
              <ul className="space-y-2 md:space-y-2.5 text-[14px] md:text-[15px] text-paper/85">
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

        <div className="mt-10 md:mt-20 pt-5 md:pt-6 border-t border-paper/15 flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-4 text-[11px] md:text-[12px] leading-relaxed text-paper/60">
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
