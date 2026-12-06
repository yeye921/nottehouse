import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

// 영문 로고용
const fraunces = Fraunces({
  weight: "500",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: site.brandName,
  description: site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={fraunces.variable}>
      <head>
        {/* 본문·제목 글꼴 Pretendard. 화면에 쓰인 글자 묶음만 받아 오도록 나눠진 파일을 씁니다. */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
