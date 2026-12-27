# 노뜨하우스 (nottehouse)

생활소품 브랜드 "노뜨하우스"의 자사 쇼핑몰입니다. 쇼핑몰 솔루션 없이 상품 진열부터 장바구니, 주문, 토스 결제, 취소·반품, 관리자 화면까지 직접 만들었습니다.

- 기간: 2026.11 ~ 진행 중 (오픈 준비 중)
- 역할: 기획, 디자인, 프론트엔드, 백엔드 (개인 프로젝트)
- 화면의 상품 사진은 실물 사진을 찍기 전의 임시 사진입니다.

## 화면

| 첫 화면 | 상품 상세 |
| --- | --- |
| ![첫 화면](docs/images/home-pc.png) | ![상품 상세](docs/images/product-pc.png) |
| **장바구니** | **주문서** |
| ![장바구니](docs/images/cart-pc.png) | ![주문서](docs/images/checkout-pc.png) |

| 폰 첫 화면 | 폰 상품 상세 | 폰 주문서 | 폰 쿠폰함 |
| --- | --- | --- | --- |
| <img src="docs/images/home-m.png" width="200" alt="폰 첫 화면"> | <img src="docs/images/product-m.png" width="200" alt="폰 상품 상세"> | <img src="docs/images/checkout-m.png" width="200" alt="폰 주문서"> | <img src="docs/images/coupons-m.png" width="200" alt="폰 쿠폰함"> |

관리자 주문 목록 (지어낸 이름의 테스트 주문입니다)

![관리자 주문 목록](docs/images/admin-orders.png)

## 주요 기능

**손님**
- 집 모양 첫 화면: 카테고리를 층으로 나눠 보여 주고, 추천 상품 슬라이드와 팝업을 띄웁니다.
- 상품 상세: 옵션 선택, 옵션·상품별 품절, 할인 표시, 주문 제작 안내, 상품 정보 고시
- 검색, 카테고리, 찜하기
- 장바구니: 브라우저에 상품·옵션·수량만 저장하고, 가격과 품절은 들어올 때마다 서버에서 다시 받습니다.
- 주문서와 토스페이먼츠 결제위젯 결제 (회원·비회원)
- 회원: 아이디 가입, 카카오·네이버 로그인, 아이디 찾기, 마이페이지, 회원 탈퇴
- 쿠폰: 쿠폰함, 코드 등록, 가입하면 바로 지급되는 쿠폰, 주문서에서 쿠폰 적용 (정액 할인·무료배송)
- 비회원 주문 조회, 취소 신청, 반품·교환 신청 (사진 첨부)

**관리자**
- 주문 목록·상세, 상태 변경, 송장 입력, 취소 승인, 반품·교환 처리
- 처리할 일(발송 준비, 취소 요청, 반품·교환) 건수를 주문 화면 맨 위에 보여 줍니다.
- 상품 등록·수정·삭제와 사진 올리기, 카테고리, 첫 화면 팝업, 배송비 설정
- 쿠폰 만들기·중지, 받은 수와 쓴 수 확인

**준비 중**: 리뷰, 상품 문의, 비밀번호 재설정 메일

## 기술

| 영역 | 사용 기술 |
| --- | --- |
| 프론트엔드 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui (관리자 화면) |
| 백엔드 | Java 21, Spring Boot 4.2, Spring Security, Spring Data JPA, Flyway |
| DB·저장소 | PostgreSQL 15, S3 호환 저장소 (상품·반품 사진) |
| 외부 서비스 | 토스페이먼츠 결제위젯, 카카오·네이버 로그인, 카카오 우편번호 |
| 운영 | AWS Lightsail·S3, Docker Compose, Caddy (HTTPS), nginx, GitHub Actions (CI·배포) |

## 구조

```
손님 브라우저
   │ HTTPS (Caddy)
 nginx ─┬─ /api, /images ──▶ Spring Boot ──▶ PostgreSQL
        │                        │
        │                        ├──▶ S3 (사진)
        │                        └──▶ 토스페이먼츠, 카카오·네이버
        └─ 나머지 ────────────▶ Next.js
```

프론트와 백엔드는 코드를 공유하지 않고, 요청·응답 형태를 [docs/api.md](docs/api.md) 한 곳에 약속해 두고 맞춥니다.

## 신경 쓴 부분

**결제는 서버만 믿습니다**
- 주문 금액은 요청에 담긴 값이 아니라 DB의 가격으로 계산합니다. 화면의 합계는 참고용입니다.
- 결제 승인 전에 저장해 둔 주문 금액과 토스가 넘겨준 금액을 대조하고, 다르면 승인하지 않습니다. 승인 뒤에도 토스가 알려준 승인 금액을 주문 금액과 다시 대조합니다.
- 같은 주문이 두 번 승인되지 않도록 `where status = :from` 조건을 단 업데이트로 상태를 바꿉니다. 버튼 연타나 새로고침이 와도 한 요청만 통과합니다.
- 주문서마다 고유 키를 발급해 같은 키로는 주문이 하나만 만들어집니다.
- 승인 요청의 응답이 끊기면 주문을 "결제 확인 중"으로 두고, 주기적으로 토스에 결제 결과를 조회해 확정합니다.
- 쿠폰 사용 처리는 주문 상태 변경과 같은 트랜잭션에서 합니다. 같은 쿠폰을 쓴 두 주문이 동시에 승인돼도 하나만 통과합니다.

**남의 정보에 닿지 않게**
- 주문과 찜은 주인을 확인한 뒤에만 보여 줍니다. 남의 주문을 조회하면 "없는 주문"과 같은 응답을 돌려줘 주문이 있는지도 드러내지 않습니다.
- 로그인, 주문 조회, 아이디 찾기 같은 요청은 IP별로 횟수를 제한하고, 로그인은 5회 연속 실패하면 10분간 잠급니다.
- 비밀값(결제 키, 소셜 로그인 키, DB 비밀번호)은 코드에 두지 않고 환경 변수로만 받습니다.

**프론트와 백엔드를 따로 개발할 수 있게**
- 환경 변수 하나(`NEXT_PUBLIC_USE_MOCK`)로 가짜 데이터와 실제 서버를 바꿉니다. 가짜 데이터는 API 약속과 똑같은 형태라 백엔드가 준비되기 전에도 화면을 끝까지 만들 수 있었습니다.
- 서버를 부르는 코드는 `frontend/src/lib/api/` 한 곳에만 둡니다.

**테스트**
- 백엔드 API 테스트 224개. 결제·취소·반품은 가짜 토스 클라이언트로 바꿔 끼워 금액 위변조, 동시에 들어온 승인 요청, 응답 유실, 승인 직전 품절 같은 경우를 확인합니다.
- AI와 만든 코드를 결제 금액 조작, 중복 승인, 권한, 인증, 오류 응답, 비밀값 기준으로 다시 점검한 기록은 [VERIFICATION.md](VERIFICATION.md)에 있습니다. 찾은 문제는 실패하는 재현 테스트를 먼저 커밋하고 고쳤습니다.
- DB 구조는 Flyway 마이그레이션으로 관리합니다.

## AI와 함께 개발한 방식

이 프로젝트는 [Claude Code](https://claude.com/claude-code)와 함께 개발했습니다. AI가 일관되게 작업하도록 규칙과 약속을 문서로 먼저 정해 두고, 그 문서를 기준으로 작업을 시켰습니다.

- [CLAUDE.md](CLAUDE.md): 작업 규칙. 금액 계산은 백엔드에서만, 디자인 기준값만 쓰기, 기능 ID 범위만 작업, 브랜치·커밋 규칙, 비밀값 다루는 법
- [docs/spec.md](docs/spec.md): 기능명세. 기능마다 ID(P-01, PAY-02 등)를 붙여 작업과 커밋을 기능 단위로 추적합니다.
- [docs/api.md](docs/api.md): 프론트와 백엔드가 함께 지키는 API 약속
- [docs/design.md](docs/design.md): 고객 화면 디자인 기준. 모서리, 글씨 크기, 부품 크기를 정해 두고 화면마다 임의의 값을 쓰지 않게 합니다.

기획, 디자인 방향, 기능 범위는 직접 정하고, 결과물은 화면과 테스트로 확인한 뒤 반영했습니다. AI와 함께 만든 커밋에는 `Co-Authored-By`가 남아 있습니다.

## 폴더 구조

```
nottehouse/
├── docs/        # 기능명세, API 약속, 디자인 기준, README 화면
├── deploy/      # 이미지 만드는 설정, nginx 설정
├── frontend/    # Next.js
└── backend/     # Spring Boot
```

## 실행 방법

### 프론트엔드

Next.js(App Router), TypeScript, Tailwind CSS, npm을 씁니다.

#### 준비물

- Node.js 20.9 이상 (22 또는 24 LTS 권장)
- npm (Node.js와 함께 설치됩니다)

#### 설치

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

#### 실행

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

#### 그 밖의 명령

| 명령 | 설명 |
| --- | --- |
| `npm run build` | 운영용 빌드 |
| `npm run start` | 빌드한 결과물 실행 (3000번) |
| `npm run lint` | 코드 검사 |

### 백엔드

Java, Spring Boot, Gradle, Spring Data JPA, PostgreSQL을 씁니다.

#### 준비물

- Java 21 (`java -version`으로 확인. 다른 버전이 기본이어도 21이 설치되어 있으면 Gradle이 찾아 씁니다)
- Docker Desktop (개발용 PostgreSQL을 띄우는 데 씁니다)
- Gradle은 따로 설치하지 않습니다. 폴더에 들어 있는 `gradlew`를 씁니다.

#### 처음 한 번

`backend/.env.example`을 `backend/.env`로 복사한 뒤 값을 채웁니다. `.env`는 저장소에 올리지 않습니다.

- `DB_PASSWORD`: 개발용 DB를 처음 만들 때 이 값이 비밀번호가 됩니다. DB를 만든 뒤에는 이 값만 바꾸면 접속이 안 됩니다. 바꾸려면 DB 계정의 비밀번호도 함께 바꿔야 합니다.
- `TOSS_SECRET_KEY`: 토스페이먼츠 개발자센터의 결제위젯 연동 키 중 시크릿 키(`test_gsk_`로 시작)를 넣습니다. `frontend/.env.local`의 클라이언트 키와 짝이 맞아야 결제가 승인됩니다.
- `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`: 첫 관리자 계정의 아이디와 비밀번호(10자 이상)입니다. 관리자가 한 명도 없을 때 서버가 켜지면서 이 값으로 계정을 만듭니다.

#### 실행

Docker Desktop을 켠 뒤 `backend/`에서 실행합니다.

```bash
docker compose up -d     # 개발용 DB 켜기
./gradlew bootRun        # 서버 켜기 (8080번)
```

- 확인: http://localhost:8080/api/products
- 서버를 켤 때 Flyway가 `src/main/resources/db/migration`의 SQL로 테이블을 만들고, `db/dev`의 테스트 상품(클리커 A~D)을 넣습니다.
- 프론트를 이 서버에 연결하려면 `frontend/.env.local`의 `NEXT_PUBLIC_USE_MOCK`을 `false`로 바꾸고 프론트 개발 서버를 다시 켭니다.

#### 테스트

```bash
./gradlew test
```

개발용 DB가 켜져 있어야 합니다. 테스트는 같은 DB 안의 `test` 스키마만 쓰므로 개발용 데이터를 건드리지 않습니다. 실제 토스를 부르지 않고 가짜 토스로 바꿔 끼워 돌립니다.

#### 관리자 화면

백엔드와 프론트를 켠 뒤 http://localhost:3000/admin 에서 `ADMIN_INITIAL_USERNAME`과 `ADMIN_INITIAL_PASSWORD`로 로그인합니다. 주문 확인·상태 변경·송장 입력, 상품 등록·수정과 사진 올리기, 쿠폰, 배송비 설정을 할 수 있습니다. 관리자 화면은 `NEXT_PUBLIC_USE_MOCK`과 상관없이 항상 실제 서버를 씁니다.

- 비밀번호를 5회 연속 틀리면 10분 동안 잠깁니다.
- 올린 사진은 `backend/uploads`에 저장되며 저장소에 올라가지 않습니다.

#### 테스트 결제 해 보기

1. 백엔드와 프론트를 모두 켭니다. 프론트는 `NEXT_PUBLIC_USE_MOCK=false`여야 합니다.
2. 상품을 골라 주문서에서 "결제하기"를 누르고 토스 테스트 결제창에서 결제를 마칩니다.
3. "주문이 완료되었습니다" 화면이 나오면 승인까지 된 것입니다. `orders` 테이블의 `status`가 `PAID`, `payment` 테이블의 `status`가 `DONE`인지 DBeaver 등으로 확인할 수 있습니다.

테스트 키로는 실제 돈이 빠져나가지 않습니다.

#### 그 밖의 명령

| 명령 | 설명 |
| --- | --- |
| `docker compose down` | 개발용 DB 끄기 (데이터는 남습니다) |
| `docker compose down -v` | 개발용 DB를 데이터까지 지우기 |
| `./gradlew bootJar` | 운영용 실행 파일 만들기 (`build/libs/`) |

#### 설정

| 환경 변수 | 설명 | 쓰는 곳 |
| --- | --- | --- |
| `DB_PASSWORD` | DB 계정 `nottehouse`의 비밀번호 | 개발(`backend/.env`), 운영 |
| `TOSS_SECRET_KEY` | 토스페이먼츠 시크릿 키. 결제 승인에 씁니다 | 개발(`backend/.env`), 운영 |
| `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD` | 첫 관리자 계정. 계정이 생긴 뒤에는 쓰이지 않습니다 | 개발(`backend/.env`), 운영 (처음 한 번) |
| `SPRING_PROFILES_ACTIVE` | `server`로 두면 서버용 설정을 씁니다. 테스트 상품을 넣지 않고, 사진을 S3에 저장합니다 | 서버 |
| `DB_URL`, `DB_USERNAME`, `FLYWAY_URL` | DB 주소와 계정. `FLYWAY_URL`은 테이블 변경만 다른 주소로 붙을 때 씁니다 | 서버 |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | 사진 저장소(S3) | 서버 |

DB 이름(`nottehouse_dev`), 계정(`nottehouse`), PostgreSQL 버전(15)은 PC 개발용 값입니다. 서버에서는 DB 주소와 계정을 위 표의 환경 변수로 받습니다. ([deploy/README.md](deploy/README.md))

### 서버 배포

AWS Lightsail 서버 한 대에 Docker Compose로 올립니다. main에 올리면 GitHub Actions가 검사하고 이미지를 만들며, 배포는 Deploy를 손으로 실행합니다. 서버 준비부터 배포, 백업까지의 순서는 [deploy/README.md](deploy/README.md)에 있습니다.
