import type { Metadata } from "next";
import { Bodoni_Moda, Cormorant_Garamond, Libre_Baskerville, Noto_Serif_KR } from "next/font/google";
import localFont from "next/font/local";
import SmoothScroll from "@/components/ui/SmoothScroll";
import RightClickGuard from "@/components/ui/RightClickGuard";
import TableIntro from "@/components/intro/TableIntro";
import { INTRO_SCRIPT } from "@/components/intro/introScript";
import "./globals.css";
import "@/components/intro/intro.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

// Editorial display serif (nav, headings)
const baskerville = Libre_Baskerville({
  variable: "--font-baskerville",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

// Nav / small labels: fine serif caps
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

// Body / UI text (Korean + Latin)
const pretendard = localFont({
  src: "../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

const notoSerifKR = Noto_Serif_KR({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const viewport = {
  themeColor: "#F2F1ED",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://gourmevel.com"),
  title: "Gourmevel",
  description: "Taste The Extraordinary.",
  keywords: ["Gourmevel", "고메블", "미식", "파인다이닝", "위승주"],
  authors: [{ name: "위승주" }],
  icons: {
    icon: "/gourmevel_logo.png",
    apple: "/gourmevel_logo.png",
  },
  openGraph: {
    title: "Gourmevel",
    description: "Taste The Extraordinary.",
    type: "website",
    images: [
      {
        url: "/gourmevel_logo.png",
        width: 1200,
        height: 630,
        alt: "Gourmevel",
      },
    ],
  },
  verification: {
    other: {
      "naver-site-verification": "59ea525151e88c1507257d5c36a5ff3822b2d5e1",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${bodoni.variable} ${baskerville.variable} ${cormorant.variable} ${pretendard.variable} ${notoSerifKR.variable}`}
    >
      <body
        className="antialiased bg-paper text-ink overflow-x-hidden"
      >
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <RightClickGuard />
        <SmoothScroll />
        <TableIntro>{children}</TableIntro>
      </body>
    </html>
  );
}
