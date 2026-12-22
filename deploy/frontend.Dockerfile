# nottehouse 프론트 이미지. frontend/ 폴더를 기준으로 만듭니다.
#   docker build -f deploy/frontend.Dockerfile frontend
# 개발·운영 서버가 같은 이미지를 씁니다. 서버마다 다른 값(토스 클라이언트 키, 백엔드 주소)은 실행할 때 환경 변수로 받습니다.
FROM node:22.23.5-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# 가짜 데이터가 아니라 실제 서버를 쓰는 화면으로 만듭니다.
RUN npm run lint && BUILD_STANDALONE=1 NEXT_PUBLIC_USE_MOCK=false npm run build

FROM node:22.23.5-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=1000:1000 /app/.next/standalone/ ./
COPY --from=build --chown=1000:1000 /app/.next/static/ ./.next/static/
COPY --from=build --chown=1000:1000 /app/public/ ./public/
USER 1000:1000
EXPOSE 3000
CMD ["node", "server.js"]
