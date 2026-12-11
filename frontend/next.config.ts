import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE_STRING } from "next/dist/shared/lib/router/utils/is-bot";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 링크 미리보기 수집기에는 미리보기 정보(og:image 등)를 페이지 머리에 바로 넣어 보냅니다.
  // Next 기본 목록에 카카오톡(kakaotalk-scrap)이 없어 더합니다. 네이버(Yeti)는 기본 목록에 있습니다.
  htmlLimitedBots: new RegExp(`${HTML_LIMITED_BOT_UA_RE_STRING}|kakaotalk-scrap`, "i"),
  // 서버에 올리는 이미지에는 실행에 필요한 파일만 담습니다. (deploy/frontend.Dockerfile)
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // PC 개발에서만 /api 와 /images 를 백엔드로 넘깁니다. 서버에서는 nginx 가 넘깁니다. (docs/api.md 서버를 부르는 방식)
  // public 폴더의 파일(가짜 데이터 사진 /images/mock/...)을 먼저 찾고, 없을 때만 넘깁니다.
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const backend = process.env.BACKEND_ORIGIN ?? "http://127.0.0.1:8080";
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/images/:path*", destination: `${backend}/images/:path*` },
    ];
  },
};

export default nextConfig;
