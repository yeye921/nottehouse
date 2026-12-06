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
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
