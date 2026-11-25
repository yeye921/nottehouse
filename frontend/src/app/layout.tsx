import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "노뜨룸",
  description: "3D 프린터 생활소품 브랜드 노뜨룸",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
