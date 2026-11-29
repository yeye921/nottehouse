# 노뜨룸 자사몰

3D 프린터 생활소품 브랜드 "노뜨룸"의 자사 쇼핑몰입니다. (notteroom.co.kr)

## 문서

- 기능명세: [docs/spec.md](docs/spec.md)
- API 약속: [docs/api.md](docs/api.md)
- 작업 규칙: [CLAUDE.md](CLAUDE.md)

## 폴더 구조

```
NOTTEROOM_SHOP/
├── docs/        # 기능명세, API 약속
├── deploy/      # nginx 설정, 서버 실행·백업 스크립트 (예정)
├── frontend/    # Next.js
└── backend/     # Spring Boot (예정)
```

## 프론트엔드

Next.js(App Router), TypeScript, Tailwind CSS, npm을 씁니다.

### 준비물

- Node.js 20.9 이상 (22 또는 24 LTS 권장)
- npm (Node.js와 함께 설치됩니다)

### 설치

```bash
cd frontend
npm install
cp .env.example .env.local
```

`.env.local`은 저장소에 올라가지 않습니다. 필요한 값만 고쳐 씁니다.

| 환경 변수 | 설명 | 예시 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | 백엔드 주소. 뒤에 `/api/...`를 붙여 호출합니다. | `http://localhost:8080` |
| `NEXT_PUBLIC_IMAGE_BASE_URL` | 이미지 서버 주소. `/images/...` 경로 앞에 붙입니다. | `http://localhost:8080` |
| `NEXT_PUBLIC_USE_MOCK` | `true`면 서버를 부르지 않고 가짜 데이터를 씁니다. 백엔드가 준비되면 `false`로 바꿉니다. | `true` |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 토스페이먼츠 결제위젯 연동 키의 클라이언트 키. 시크릿 키는 넣지 않습니다. | `test_gck_...` |

### 실행

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

### 그 밖의 명령

| 명령 | 설명 |
| --- | --- |
| `npm run build` | 운영용 빌드 |
| `npm run start` | 빌드한 결과물 실행 (3000번) |
| `npm run lint` | 코드 검사 |
