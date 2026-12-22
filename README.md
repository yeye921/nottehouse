# 노뜨룸 자사몰

3D 프린터 생활소품 브랜드 "노뜨룸"의 자사 쇼핑몰입니다. (notteroom.delete.team)

## 문서

- 기능명세: [docs/spec.md](docs/spec.md)
- API 약속: [docs/api.md](docs/api.md)
- 작업 규칙: [CLAUDE.md](CLAUDE.md)

## 폴더 구조

```
NOTTEROOM_SHOP/
├── docs/        # 기능명세, API 약속
├── deploy/      # 이미지 만드는 설정, 쿠버네티스 설정, 자동 배포 스크립트
├── frontend/    # Next.js
└── backend/     # Spring Boot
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
```

`.env.example`을 `.env.local`로 복사한 뒤 값을 채웁니다. `.env.local`은 저장소에 올리지 않습니다.

| 환경 변수 | 설명 | 예시 |
| --- | --- | --- |
| `NEXT_PUBLIC_USE_MOCK` | `true`면 서버를 부르지 않고 가짜 데이터를 씁니다. 백엔드를 켜고 확인할 때는 `false`로 둡니다. | `true` |
| `TOSS_CLIENT_KEY` | 토스페이먼츠 결제위젯 연동 키의 클라이언트 키. 시크릿 키는 넣지 않습니다. 예전 이름 `NEXT_PUBLIC_TOSS_CLIENT_KEY`도 받습니다. | `test_gck_...` |
| `BACKEND_ORIGIN` | (선택) 개발 서버가 `/api`, `/images`를 넘길 백엔드 주소 | `http://127.0.0.1:8080` |
| `API_INTERNAL_URL` | (선택) Next 서버가 상품 목록·상세를 부를 백엔드 주소 | `http://127.0.0.1:8080` |
| `NEXT_PUBLIC_IMAGE_BASE_URL` | (선택) 이미지 주소 앞에 붙일 주소. 비우면 화면과 같은 주소 | 비움 |

브라우저는 화면과 같은 주소(`localhost:3000`)의 `/api`를 부르고, 개발 서버가 백엔드로 넘겨줍니다. 예전에 쓰던 `NEXT_PUBLIC_API_BASE_URL`은 더 이상 쓰지 않으니 지워도 됩니다.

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

## 백엔드

Java, Spring Boot, Gradle, Spring Data JPA, PostgreSQL을 씁니다.

### 준비물

- Java 21 (`java -version`으로 확인. 다른 버전이 기본이어도 21이 설치되어 있으면 Gradle이 찾아 씁니다)
- Docker Desktop (개발용 PostgreSQL을 띄우는 데 씁니다)
- Gradle은 따로 설치하지 않습니다. 폴더에 들어 있는 `gradlew`를 씁니다.

### 처음 한 번

`backend/.env.example`을 `backend/.env`로 복사한 뒤 값을 채웁니다. `.env`는 저장소에 올리지 않습니다.

- `DB_PASSWORD`: 개발용 DB를 처음 만들 때 이 값이 비밀번호가 됩니다. 이미 DB를 만든 뒤에 바꾸면 접속이 안 되니 바꾸지 않습니다.
- `TOSS_SECRET_KEY`: 토스페이먼츠 개발자센터의 결제위젯 연동 키 중 시크릿 키(`test_gsk_`로 시작)를 넣습니다. `frontend/.env.local`의 클라이언트 키와 짝이 맞아야 결제가 승인됩니다.
- `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`: 첫 관리자 계정의 아이디와 비밀번호(10자 이상)입니다. 관리자가 한 명도 없을 때 서버가 켜지면서 이 값으로 계정을 만듭니다.

### 실행

Docker Desktop을 켠 뒤 `backend/`에서 실행합니다.

```bash
docker compose up -d     # 개발용 DB 켜기
./gradlew bootRun        # 서버 켜기 (8080번)
```

- 확인: http://localhost:8080/api/products
- 서버를 켤 때 Flyway가 `src/main/resources/db/migration`의 SQL로 테이블을 만들고, `db/dev`의 테스트 상품(클리커 A~D)을 넣습니다.
- 프론트를 이 서버에 연결하려면 `frontend/.env.local`의 `NEXT_PUBLIC_USE_MOCK`을 `false`로 바꾸고 프론트 개발 서버를 다시 켭니다.

### 테스트

```bash
./gradlew test
```

개발용 DB가 켜져 있어야 합니다. 테스트는 같은 DB 안의 `test` 스키마만 쓰므로 개발용 데이터를 건드리지 않습니다. 실제 토스를 부르지 않고 가짜 토스로 바꿔 끼워 돌립니다.

### 관리자 화면

백엔드와 프론트를 켠 뒤 http://localhost:3000/admin 에서 `ADMIN_INITIAL_USERNAME`과 `ADMIN_INITIAL_PASSWORD`로 로그인합니다. 주문 확인·상태 변경·송장 입력, 상품 등록·수정과 사진 올리기, 배송비 설정을 할 수 있습니다. 관리자 화면은 `NEXT_PUBLIC_USE_MOCK`과 상관없이 항상 실제 서버를 씁니다.

- 비밀번호를 5회 연속 틀리면 10분 동안 잠깁니다.
- 올린 사진은 `backend/uploads`에 저장되며 저장소에 올라가지 않습니다.

### 테스트 결제 해 보기

1. 백엔드와 프론트를 모두 켭니다. 프론트는 `NEXT_PUBLIC_USE_MOCK=false`여야 합니다.
2. 상품을 골라 주문서에서 "결제하기"를 누르고 토스 테스트 결제창에서 결제를 마칩니다.
3. "주문이 완료되었습니다" 화면이 나오면 승인까지 된 것입니다. `orders` 테이블의 `status`가 `PAID`, `payment` 테이블의 `status`가 `DONE`인지 DBeaver 등으로 확인할 수 있습니다.

테스트 키로는 실제 돈이 빠져나가지 않습니다.

### 그 밖의 명령

| 명령 | 설명 |
| --- | --- |
| `docker compose down` | 개발용 DB 끄기 (데이터는 남습니다) |
| `docker compose down -v` | 개발용 DB를 데이터까지 지우기 |
| `./gradlew bootJar` | 운영용 실행 파일 만들기 (`build/libs/`) |

### 설정

| 환경 변수 | 설명 | 쓰는 곳 |
| --- | --- | --- |
| `DB_PASSWORD` | DB 계정 `notteroom`의 비밀번호 | 개발(`backend/.env`), 운영 |
| `TOSS_SECRET_KEY` | 토스페이먼츠 시크릿 키. 결제 승인에 씁니다 | 개발(`backend/.env`), 운영 |
| `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD` | 첫 관리자 계정. 계정이 생긴 뒤에는 쓰이지 않습니다 | 개발(`backend/.env`), 운영 (처음 한 번) |
| `SPRING_PROFILES_ACTIVE` | `server`로 두면 사내 서버 설정을 씁니다. 테스트 상품을 넣지 않고, 사진을 S3에 저장합니다 | 서버 |
| `DB_URL`, `DB_USERNAME`, `FLYWAY_URL` | DB 주소와 계정. `FLYWAY_URL`은 테이블 변경만 다른 주소로 붙을 때 씁니다 | 서버 |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | 사진 저장소(S3) | 서버 |

DB 이름(`notteroom_dev`), 계정(`notteroom`), PostgreSQL 버전(15)은 사내 서버에 맞춘 값입니다. 사내 서버에서는 DB 주소와 계정을 위 표의 환경 변수로 받습니다. ([deploy/README.md](deploy/README.md))

## 서버 배포

사내 서버(쿠버네티스)에 개발 서버와 운영 서버를 올리는 방법은 [deploy/README.md](deploy/README.md)에 있습니다. main에 합치면 개발 서버에 자동으로 올라가고, 운영 서버는 GitLab에서 버튼으로 올립니다.
