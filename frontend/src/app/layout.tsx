import type { Metadata } from "next";
import { Fredoka } from "next/font/google";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Suspense } from "react";
import { site } from "@/config/site";
import "./globals.css";

// 영문 로고용. 굵기를 550처럼 중간값으로 쓰려고 가변 글꼴(300~700)로 불러옵니다.
const fredoka = Fredoka({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fredoka",
});

/**
 * 카카오톡 등 링크 미리보기는 사진 주소를 https:// 부터 적어야 해서 기준 주소(metadataBase)가 필요합니다.
 * 개발·운영 서버가 같은 이미지를 써서 주소를 빌드할 때 정할 수 없으므로, nginx 가 넘겨 주는 접속 주소로 정합니다.
 */
export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title: site.homeTitle,
    description: site.description,
    openGraph: {
      type: "website",
      siteName: site.brandName,
      title: site.homeTitle,
      description: site.description,
      locale: "ko_KR",
      // 지붕과 로고 그림(1200×630). 상품 상세는 그 상품의 대표 사진으로 바꿉니다.
      images: [{ url: "/og.png", width: 1200, height: 630, alt: site.brandName }],
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={fredoka.variable}>
      <head>
        {/* 메타데이터는 요청마다 만들어 본문 뒤에 붙으므로, 탭 아이콘은 처음 받는 head 에 바로 둡니다. */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {/* 본문·제목 글꼴 Pretendard. 화면에 쓰인 글자 묶음만 받아 오도록 나눠진 파일을 씁니다. */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        {children}
        {/* 미리보기 기준 주소를 요청마다 읽으므로(generateMetadata) 모든 화면에 요청 때 정하는 자리를 하나 둡니다. 화면 나머지는 그대로 미리 만듭니다. */}
        <Suspense>
          <RequestTimeMarker />
        </Suspense>
      </body>
    </html>
  );
}

async function RequestTimeMarker() {
  await connection();
  return null;
}
