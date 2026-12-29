# 노뜨하우스 (nottehouse)

소품샵 "노뜨하우스"의 자사 쇼핑몰입니다. 쇼핑몰 솔루션 없이 상품 진열부터 장바구니, 주문, 토스 결제, 취소·반품, 관리자 화면까지 직접 만들었습니다.

- 기간: 2026.11 ~ 진행 중
- 역할: 기획, 디자인, 프론트엔드, 백엔드, 배포 (1인 개발)
- 사이트: https://nottehouse.com (테스트 결제만 됩니다)
- 화면의 상품 정보와 주문·회원은 예시 데이터입니다.

<br>

## 화면

사이트에서 바로 보기 어려운 결제 이후와 관리자 화면 위주입니다.

| 첫 화면 | 주문서 (쿠폰 적용, 토스 결제 위젯) |
| --- | --- |
| ![첫 화면](docs/images/home-pc.png) | ![주문서](docs/images/checkout-pc.png) |
| **관리자 주문 목록** | **관리자 주문 상세** (상태 변경, 송장 입력) |
| ![관리자 주문 목록](docs/images/admin-orders.png) | ![관리자 주문 상세](docs/images/admin-order-detail.png) |
| **관리자 상품 등록·수정** | **관리자 쿠폰** |
| ![관리자 상품 수정](docs/images/admin-product.png) | ![관리자 쿠폰](docs/images/admin-coupons.png) |

| 주문 상세 (배송 조회, 반품·교환 신청) | 쿠폰함 |
| --- | --- |
| <img src="docs/images/order-detail-m.png" alt="주문 상세" width="280"> | <img src="docs/images/coupons-m.png" alt="쿠폰함" width="280"> |

<br>

## 주요 기능

**손님**
- 집 모양 첫 화면, 카테고리, 검색, 찜하기, 상품 상세(옵션·품절·할인·주문 제작 안내)
- 장바구니, 주문서와 토스페이먼츠 결제위젯 결제 (회원·비회원)
- 아이디 가입, 카카오·네이버 로그인, 쿠폰(가입 쿠폰, 코드 등록, 주문서 적용)
- 주문 조회, 취소 신청, 반품·교환 신청 (사진 첨부)

**관리자**
- 주문 목록·상세, 상태 변경, 송장 입력, 취소 승인, 반품·교환 처리
- 상품 등록·수정·삭제와 사진 올리기, 카테고리, 첫 화면 팝업, 배송비 설정
- 쿠폰 만들기·중지, 받은 수와 쓴 수 확인

**준비 중**: 리뷰, 상품 문의, 비밀번호 재설정 메일

<br>

## 기술

| 영역 | 사용 기술 |
| --- | --- |
| 프론트엔드 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui (관리자 화면) |
| 백엔드 | Java 21, Spring Boot 4.2, Spring Security, Spring Data JPA, Flyway |
| DB·저장소 | PostgreSQL 15, S3 호환 저장소 (상품·반품 사진) |
| 외부 서비스 | 토스페이먼츠 결제위젯, 카카오·네이버 로그인, 카카오 우편번호 |
| 운영 | AWS Lightsail·S3, Docker Compose, Caddy (HTTPS), nginx, GitHub Actions (CI·배포) |

<br>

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

<br>

## 기술적으로 고민한 부분

- 주문 금액은 서버에서 DB 가격으로 계산합니다. 토스 승인 전과 후에 금액이 맞는지 한 번씩 확인합니다.
- 결제 버튼을 여러 번 누르거나 새로고침해도 승인은 한 번만 됩니다. 상태를 바꿀 때 `where status = :from` 조건을 걸었습니다.
- 결제 도중 응답이 끊기면 "결제 확인 중"으로 두고, 토스에 주기적으로 조회해서 결과를 확정합니다.
- 남의 주문을 조회하면 없는 주문과 똑같이 응답합니다.

<br>

## 테스트

백엔드 API 테스트가 224개 있습니다. 결제 금액 조작, 중복 승인, 권한을 따로 점검한 기록은 [VERIFICATION.md](VERIFICATION.md)에 정리했습니다.

<br>

## 개발 방식

[Claude Code](https://claude.com/claude-code)로 개발했습니다. 작업 규칙과 기능명세를 문서로 먼저 정해 두고 거기에 맞춰 작업을 시켰고, 결과는 화면과 테스트로 확인하고 반영했습니다. 기획과 디자인 방향, 기능 범위는 직접 정했습니다.

- [작업 규칙](CLAUDE.md) · [기능명세](docs/spec.md) · [API 약속](docs/api.md) · [디자인 기준](docs/design.md)

<br>

## 실행 방법

PC에서 실행하기, 테스트, 서버 배포는 [docs/setup.md](docs/setup.md)에 있습니다.
