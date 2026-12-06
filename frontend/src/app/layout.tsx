import type { Metadata } from "next";
import { Fraunces, Gowun_Batang } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

// 제목용 한글 명조. 한글은 글자가 많아 미리 불러오지 않고, 쓰는 글자 묶음만 받게 둡니다.
const gowunBatang = Gowun_Batang({
  weight: "400",
  subsets: ["latin"],
  preload: false,
  display: "swap",
  variable: "--font-gowun-batang",
});

// 영문 로고·작은 영문 제목용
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
    <html lang="ko" className={`${gowunBatang.variable} ${fraunces.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
