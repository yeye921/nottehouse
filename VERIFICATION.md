# 코드 점검 기록

- 점검 날짜: 2026-12-28
- **실결제가 아닌 테스트 환경 기준입니다.** 토스페이먼츠, 카카오, 네이버는 테스트용 가짜 클라이언트로 대신했습니다. 요청은 로컬 테스트 DB와 테스트가 띄운 로컬 서버에만 보냈습니다.
- 점검 방식: Claude Code(AI)가 코드를 읽고 테스트를 작성해 실행했습니다. 개발자가 결과를 검토하고 고칠 항목을 승인했습니다. 승인한 항목만 고쳤습니다.
- 문제는 "실패하는 재현 테스트 커밋 → 수정 커밋" 순서로 남겼습니다.

<br>

## 점검 결과

| 점검 항목 | 결과 | 수정 커밋 |
|---|---|---|
| 1. 결제 금액 조작 | 문제 2건 찾아 고침 | `e8507a0`, `0321576` |
| 2. 중복 주문·중복 승인 | 문제 없음 | 없음 |
| 3. 권한 없는 조회·변경 | 문제 없음 | 없음 |
| 4. 인증 | 문제 없음 | 없음 |
| 5. 입력 검증과 오류 응답 | 문제 없음 | 없음 |
| 6. 비밀값 | 옛 커밋에 개발용 환경 파일이 있었음. 저장소 밖에서 조치 | 해당 없음 |

테스트 파일은 따로 적지 않으면 `backend/src/test/java/com/nottehouse/verification/` 아래에 있습니다.

### 1. 결제 금액 조작

**처음 코드의 상태**

- 요청의 금액 필드는 무시하고 DB의 상품가·옵션가·배송비로 계산함.
- 승인 전에 저장한 주문 금액과 전달받은 금액을 대조하고, 다르면 토스를 부르지 않음.
- 수량 0·음수·11 이상, 다른 상품의 옵션, 없는 ID를 거부함.

**문제 ① 주문 금액 합계 넘침**

- 상품 금액 합계를 `int`로 더해, 합계가 약 21억 원을 넘으면 값이 한 바퀴 돌아 작은 금액이 됨.
- 관리자 화면이 허용하는 최고가 상품 40개로 실제 약 42억 9천만 원의 주문이 13,000원으로 생성됨.
- 가격은 관리자만 정할 수 있어 위험은 낮음.
- 재현 테스트: `OrderAmountOverflowTest.java` (`094f355`)
- 수정 커밋: `e8507a0`

**문제 ② 토스 승인 응답의 금액을 대조하지 않음**

- 토스 승인 응답의 금액을 주문 금액과 대조하지 않음.
- 실제 토스는 요청 금액과 다른 결제를 승인하지 않으므로 이중 확인이 빠진 수준임.
- 재현 테스트: `TossResponseAmountTest.java` (`3b20c69`)
- 수정 커밋: `0321576`

**통과 확인**: `PriceTamperingTest.java`

**남은 한계**

- 장바구니 확인 API(`POST /api/cart/check`)의 합계도 `int`로 더함. 화면 표시용 참고 금액이라 결제에는 쓰이지 않아 고치지 않음.
- 금액이 다른 승인은 "확인 중"으로 남아 관리자가 토스 상점관리자에서 직접 확인해야 하고, 확정될 때까지 1분마다 오류 로그가 남음.

### 2. 중복 주문·중복 승인

**처음 코드의 상태**

- 주문 생성은 `idempotencyKey` 유일 제약.
- 승인은 "결제 대기일 때만 확인 중으로" 조건부 변경, 결제 키 유일 제약.
- 토스에는 주문마다 같은 중복 방지 키를 보냄.

**문제**: 없음

**통과 확인**: `DuplicatePaymentTest.java`

- 다른 결제 키로 동시 승인 6건, 주문 생성 연타 8건
- 뒤로 가기 후 재결제, 다른 주문의 결제 키 재사용, 실패한 주문 재승인

**남은 한계**

- 점검에서는 API 수준에서만 확인함. 실제 브라우저의 버튼 연타와 토스 테스트 결제창은 점검 뒤에 확인함(아래 "추가 확인").

### 3. 권한 없는 조회·변경

**처음 코드의 상태**

- `/api/admin/**`는 관리자 역할만 허용하고, 쓰기 요청에는 CSRF 토큰을 요구함.
- 회원 주문은 소유 회원만 조회·승인할 수 있고, 비회원 주문은 주문번호와 휴대폰 번호가 모두 맞아야 함.

**문제**: 없음

**통과 확인**: `AccessControlTest.java`

- 관리자 API 28개를 로그인 없이·일반 회원으로 호출
- 남의 주문 취소·반품·사진 올리기, 남의 회원 주문 승인, 남의 쿠폰 사용

**남은 한계**

- 장바구니는 서버에 저장하지 않아 "남의 장바구니"는 대상이 아님.
- 회원 주문도 주문번호와 휴대폰 번호를 모두 알면 비회원 조회로 볼 수 있음(명세 O-11 범위. 주문번호에는 무작위 8자리가 들어가고, 조회는 IP당 1분에 5회로 제한).
- 주문 생성의 중복 방지 키를 알면 그 주문의 요약을 받을 수 있으나, 키는 손님 브라우저가 만드는 무작위 UUID임.

### 4. 인증

**처음 코드의 상태**

- 서버 세션 방식(JWT 아님). 세션 쿠키는 HttpOnly, SameSite=Lax이고 운영에서는 Secure.
- 로그인할 때 세션을 새로 만듦.
- 비밀번호는 bcrypt로 저장하고, 5회 틀리면 10분 잠금.
- 소셜 로그인은 일회용 state를 세션에 두고 확인하며, 돌아갈 경로는 사이트 안 경로만 받고, redirect_uri는 설정값으로 고정.

**문제**: 없음

**통과 확인**

- `HttpLevelSecurityTest.java`: 실제 HTTP로 쿠키 속성, 지어낸 세션 번호, 로그아웃한 세션, bcrypt 저장, 관리자 경로를 대소문자·인코딩·`..`로 바꾼 14가지
- `backend/src/test/java/com/nottehouse/member/oauth/SafeNextVerificationTest.java`

**남은 한계**

- 실제 카카오·네이버 연동은 점검에서는 확인하지 못했고, 점검 뒤 운영 사이트에서 직접 로그인해 확인함(2026-12-29).
- 세션 만료(2시간)는 설정 파일로만 확인함. 운영의 Secure 쿠키는 운영 사이트 응답에서 확인함(2026-12-29).
- 고객 API의 CSRF 방어는 SameSite=Lax 쿠키에 맡기는 설계임. 실제 브라우저에서의 동작은 점검 뒤에 확인함(아래 "추가 확인").

### 5. 입력 검증과 오류 응답

**처음 코드의 상태**

- 모든 예외를 `{code, message}` 형태로 바꾸고, 처리하지 못한 예외는 서버 로그에만 남김.
- CORS 허용 주소가 없음.

**문제**: 없음

**통과 확인**: `HttpLevelSecurityTest.java`

- 잘못된 요청 14종의 응답에 스택 트레이스·패키지 이름·SQL 등이 없음
- 다른 사이트 Origin에 CORS 허용 헤더를 주지 않음

**남은 한계**

- 확인한 잘못된 요청은 14종임.

### 6. 비밀값

**처음 코드의 상태**

- 지금 파일과 설정은 비밀값을 환경 변수로만 받음. 기본값이 붙은 것은 주소 두 개뿐임.

**문제**

- 초기 커밋 4개(2026-12-08~09)에 PC 개발용 환경 파일이 들어간 적 있음(2026-12-22 제거). 값은 출력하지 않고 같은지만 비교함.
- 토스 키는 토스 문서에 공개된 예시 테스트 키, 소셜 로그인 시크릿은 그 뒤 교체됨.
- PC 개발 DB 비밀번호와 관리자 초기 비밀번호는 점검 당시에도 같은 값이었음.
- 운영 서버 값은 서버에서 따로 무작위로 만들었고, 해시 비교로 다름을 확인함.

**조치** (저장소 밖)

- PC 개발 DB 비밀번호와 개발용 관리자 비밀번호를 새 무작위 값으로 교체(2026-12-28).

**남은 한계**

- git 기록에서는 지우지 않음. 남은 옛 값은 이제 어디에도 쓰이지 않음.

<br>

## 추가 확인 (2026-12-29)

점검에서 "확인 못 함"으로 남긴 항목을 실제 브라우저로 확인했습니다. 토스 테스트 키만 썼고 실제 돈은 움직이지 않았습니다.

- Claude Code가 로컬 서버에서 브라우저를 조작해 확인한 것: 결제 버튼 연타, 퀵계좌이체 결제와 승인, 다른 사이트에서 보낸 요청
- 개발자가 직접 확인한 것: 신용·체크카드와 카카오페이 테스트 결제, 카카오·네이버 로그인

**결제 버튼 연타**

- 주문서에서 결제 버튼을 마우스로 5번 이어서 누름. 주문 요청은 1번만 나가고 토스 결제창도 1개만 뜸.
- 같은 순간에 요청이 5번 나가게 해도, 같은 중복 방지 키라서 주문은 1건만 만들어짐.

**토스 테스트 결제창과 실제 승인**

- 토스 테스트 결제창을 끝까지 진행해 성공 화면으로 돌아옴. 퀵계좌이체, 신용·체크카드, 카카오페이로 확인함.
- 서버가 실제 토스 테스트 서버에 승인을 요청해 주문이 "결제 완료"가 되고, 결제 기록은 1건(18,000원)만 남음.
- 성공 화면을 새로고침하고 같은 주소로 다시 들어가도 결제 기록은 1건 그대로임.

**다른 사이트에서 보낸 요청 (CSRF)**

- 로그인한 상태에서 다른 사이트의 화면이 찜하기, 회원 탈퇴, 로그아웃, 쿠폰 등록을 보내게 함(fetch 4건, 폼 전송 2건).
- 6건 모두 세션 쿠키가 실리지 않았고, 로그인 상태와 찜 목록이 그대로임.
- 같은 사이트에서 보낸 찜하기는 정상 처리됨(비교용).

**이 확인의 한계**

- Claude Code의 확인에서는 주소 검색 팝업을 띄우지 않고 정해 둔 주소를 넣음.

<br>

## 기능 현황

| 기능 | 상태 | 근거 |
|---|---|---|
| 회원가입·로그인 | 동작 | `MemberAuthApiTest` 17개, `MemberWithdrawApiTest` 8개 통과 |
| 소셜 로그인 | 동작 | `SocialLoginApiTest` 9개 통과(가짜 클라이언트). 실제 카카오·네이버 로그인은 운영 사이트에서 직접 확인(2026-12-29) |
| 상품 목록·상세 | 동작 | `ProductApiTest` 9개 통과 |
| 장바구니 | 동작 | 브라우저에만 저장하고, 서버는 가격·품절 확인 API만 있음. `CartCheckApiTest` 7개 통과 |
| 비회원 주문 | 동작 | `OrderApiTest` 9개 통과 |
| 결제 | 동작 | `PaymentApiTest` 14개 통과(가짜 토스). 실제 토스 테스트 서버 승인은 브라우저로 확인(2026-12-29) |
| 주문 조회 | 동작 | `OrderLookupApiTest` 8개, `MyOrderApiTest` 6개 통과 |
| 취소 | 일부 | 고객 신청과 관리자 승인으로 상태만 바뀜. 환불은 관리자가 토스 상점관리자에서 직접 함(명세 PAY-10의 설계) |
| 관리자 | 동작 | 관리자 인증·상품·주문·카테고리·설정 테스트 통과 |
| 쿠폰 | 동작 | `CouponApiTest` 16개 통과 |
| 리뷰 | 미구현 | 명세(R-01~06)만 있고 코드 없음 |

<br>

## 테스트 결과 (수정 후)

- 백엔드: `cd backend && ./gradlew test`. 224개 중 224개 통과(점검 전 194개 + 점검 테스트 30개). 로컬 Docker PostgreSQL의 `test` 스키마를 씁니다.
- 프론트: 타입 검사, lint, 빌드 통과. 프론트에는 자동 테스트가 없습니다.

<br>

## 2026-12-30 Codex 교차 검토

다른 도구(Codex)에 같은 코드를 읽혀 위 점검이 놓친 것이 있는지 확인했습니다. 발견 항목은 12건이고, 이 절을 쓰는 시점에는 모두 고치지 않았습니다.

**검토의 한계**

- 테스트는 실행하지 않고 코드, DB 제약, 테스트 소스를 읽어 검토했습니다.
- 실제 토스가 어떤 조건에서 어떤 응답을 주는지는 확인하지 못해 "확인 필요"로 남겼습니다(1, 4, 8번).
- 검토 도구가 이 문서의 기존 내용을 일부 볼 수 있는 상태였습니다. 완전히 독립된 검토는 아닙니다.

**발견 항목**

★는 우선 수정 대상입니다.

| 번호 | 심각도 | 내용 | 상태 |
|---|---|---|---|
| 1 ★ | 높음 | 토스 조회 응답의 주문 식별자와 결제 키를 대조하지 않고 금액만 같으면 결제 완료로 바꿈 | 미수정 |
| 2 ★ | 높음 | 토스 조회 응답에 상태가 없거나 모르는 값이면 결제 실패로 확정하고 쿠폰을 풀어 줌 | 미수정 |
| 3 ★ | 높음 | 반품 접수·부분 환불이 있는 주문도 발송을 되돌리면 전체 취소가 다시 열림 | 미수정 |
| 4 | 중간 | 결제 성공·실패 갱신에서 진 요청이 DB에 저장된 결과와 다른 응답을 돌려줄 수 있음 | 미수정 |
| 5 | 중간 | 쿠폰을 쓴 같은 주문의 승인 두 건이 겹치면 늦은 요청이 쿠폰 오류를 받을 수 있음 | 미수정 |
| 6 | 중간 | 응답 유실 뒤 승인을 다시 보낼 때는 품절을 검사하지 않음 | 미수정 |
| 7 | 중간 | 관리자 요청에 주문 버전이 없어 오래된 화면의 결정이 지금 상태에 적용됨 | 미수정 |
| 8 | 중간 | 비회원 주문에 잘못 연결된 결제 시도가 거절되면 원래 주문까지 실패로 끝남 | 미수정 |
| 9 | 중간 | 주문번호와 휴대폰 번호 인증이 회원 주문의 취소·반품 신청과 사진 올리기에도 적용됨(정책 확인 필요) | 미수정 |
| 10 | 중간 | 반품 사진이 어느 주문의 것인지 저장하지 않아 없는 사진이나 다른 주문의 사진 키도 기록됨 | 미수정 |
| 11 | 중간 | 로그인 실패 횟수를 잠금 없이 늘려 동시 실패가 덮어쓰면 계정 잠금이 늦어짐 | 미수정 |
| 12 | 낮음 | 주문 생성 멱등키가 같으면 요청자를 확인하기 전에 기존 주문 요약을 돌려줌(지금 API 명세가 허용하는 동작) | 미수정 |

Codex가 "확인했고 문제없음"으로 본 영역은 주문 금액 서버 계산, 승인 금액 대조, 중복 주문·중복 승인 방지, 승인 통신 끊김 처리, 취소·반품 중복 방지, 회원·비회원 주문 접근 제한, 관리자 권한과 CSRF의 7개입니다.

**항목별 파일**

- 1번: `backend/src/main/java/com/nottehouse/payment/TossPaymentsRestClient.java` 99행, `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 193·218행
- 2번: `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 131행, `backend/src/main/java/com/nottehouse/payment/PaymentRecorder.java` 63행
- 3번: `backend/src/main/java/com/nottehouse/order/admin/AdminOrderService.java` 154행, `backend/src/main/java/com/nottehouse/order/lookup/OrderLookupService.java` 95행, `backend/src/main/java/com/nottehouse/order/returns/ReturnService.java` 183행
- 4번: `backend/src/main/java/com/nottehouse/payment/PaymentRecorder.java` 54행, `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 223행
- 5번: `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 90행, `backend/src/main/java/com/nottehouse/coupon/CouponService.java` 96행
- 6번: `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 83·137행
- 7번: `backend/src/main/java/com/nottehouse/order/admin/AdminOrderUpdateRequest.java` 4행, `backend/src/main/java/com/nottehouse/order/admin/AdminOrderService.java` 136행, `backend/src/main/java/com/nottehouse/order/OrderRepository.java` 65행
- 8번: `backend/src/main/java/com/nottehouse/payment/PaymentService.java` 69행, `backend/src/main/java/com/nottehouse/payment/PaymentRecorder.java` 41행
- 9번: `backend/src/main/java/com/nottehouse/order/lookup/OrderLookupService.java` 110·125행, `backend/src/test/java/com/nottehouse/order/lookup/MyOrderApiTest.java` 158행
- 10번: `backend/src/main/java/com/nottehouse/order/returns/ReturnService.java` 61·290행
- 11번: `backend/src/main/java/com/nottehouse/member/MemberAuthService.java` 110행, `backend/src/main/java/com/nottehouse/member/Member.java` 77행, `backend/src/main/java/com/nottehouse/admin/AdminAuthService.java` 40행
- 12번: `backend/src/main/java/com/nottehouse/order/OrderService.java` 77·95행

**우선 수정 대상**

- 1번: 승인, 재조회, 이미 처리된 결제의 조회가 모두 주문 식별자, 결제 키, 금액을 함께 대조하게 합니다.
- 2번: 확실한 실패만 실패로 확정하고, 상태가 없거나 모르는 값이면 다시 조회할 대상으로 남깁니다.
- 3번: 발송 되돌리기, 전체 취소, 반품 완료를 처리할 때 그 주문의 반품·환불 이력을 함께 확인합니다.
