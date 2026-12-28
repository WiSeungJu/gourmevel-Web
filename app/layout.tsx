import type { Metadata } from "next";
import { Bodoni_Moda } from "next/font/google";
import localFont from "next/font/local";
import SmoothScroll from "@/components/ui/SmoothScroll";
import RightClickGuard from "@/components/ui/RightClickGuard";
import "./globals.css";
import Analytics from "@/components/analytics/Analytics";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});



// Body / UI text (Korean + Latin)
const pretendard = localFont({
  src: "../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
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
      className={`${bodoni.variable} ${pretendard.variable}`}
    >
      <body
        className="antialiased bg-paper text-ink overflow-x-hidden"
      >
        <RightClickGuard />
        <SmoothScroll />
        <Analytics />
        {children}
      </body>
    </html>
  );
}
