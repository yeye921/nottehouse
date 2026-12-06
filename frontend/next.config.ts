import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
