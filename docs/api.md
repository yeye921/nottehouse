# API 약속

프론트와 백엔드가 함께 지키는 요청·응답 형태와, 서로 알아야 하는 동작을 적는 문서입니다. 형태를 바꿔야 하면 코드보다 이 문서를 먼저 고칩니다.

이 문서에는 지금 개발 중인 API만 적습니다. 새 화면을 만들 때마다 해당 API를 추가합니다. 전체 목록은 `docs/spec.md`의 API 목록을 봅니다.

쓰는 규칙

- 한쪽에서 정했거나 가정한 것이 다른 쪽 작업에 영향을 주면 이 문서에 적습니다. 특정 API에 관한 것은 그 API 설명 아래에, 여러 API에 걸친 것은 "공통 규칙"에 적습니다.
- 어느 쪽이 그렇게 동작하는지 알 수 있게 "프론트는 …", "서버는 …"으로 주어를 밝혀 적습니다.
- 아직 정하지 않은 것은 맨 아래 "미정 사항"에 적고, 정해지면 표에서 지우고 해당 항목으로 옮깁니다.

<br>

## 공통 규칙

- 모든 주소는 `/api`로 시작합니다.
- 요청과 응답은 JSON입니다. 이름은 camelCase로 씁니다.
- 금액은 원 단위 정수입니다. (예: `19000`)
- 시각은 ISO 8601 문자열입니다. (예: `2026-12-11T14:30:00+09:00`)
- 이미지 주소는 `/images/...`로 시작하는 경로입니다. 프론트가 앞에 이미지 서버 주소를 붙입니다.
- 숨김 상품은 어떤 응답에도 나오지 않습니다.

### 서버를 부르는 방식

| 호출 | 어디서 부르는지 | 비고 |
| --- | --- | --- |
| 상품 목록, 상품 상세 | Next 서버 (서버 → 서버) | 고객의 쿠키가 따라가지 않습니다 |
| 장바구니 확인 | 고객의 브라우저 | |
| 주문 생성, 결제 승인 | 고객의 브라우저 | 로그인 세션 쿠키가 함께 갑니다 |
| 관리자 API 전체 | 관리자의 브라우저 | 관리자 세션 쿠키와 CSRF 토큰이 함께 갑니다. `NEXT_PUBLIC_USE_MOCK`과 상관없이 항상 실제 서버를 부릅니다 |
| 회원 가입·로그인, 내 주문, 내 쿠폰 | 고객의 브라우저 | 로그인 세션 쿠키가 함께 갑니다 |

- 브라우저는 화면과 같은 주소의 `/api/...`를 부릅니다. 화면 주소와 API 주소가 같아서 쿠키가 그대로 오갑니다.
    - 서버(개발·운영)에서는 nginx가 `/api`와 `/images`를 백엔드로, 나머지를 Next로 보냅니다. (`deploy/README.md`)
    - PC 개발에서는 Next 개발 서버가 `/api`와 `/images`를 백엔드(`BACKEND_ORIGIN`, 기본 `http://127.0.0.1:8080`)로 넘깁니다.
- Next 서버가 부르는 호출(상품 목록·상세)은 환경 변수 `API_INTERNAL_URL`(기본 `http://127.0.0.1:8080`) 뒤에 `/api/...`를 붙여 백엔드를 바로 부릅니다.
- 프론트는 브라우저에서 부르는 요청에 쿠키를 함께 보냅니다(`credentials: include`).
- 프론트는 `NEXT_PUBLIC_USE_MOCK=true`이면 서버를 부르지 않고 가짜 데이터를 씁니다. 가짜 데이터는 `frontend/src/lib/api/mock/`에 있고 이 문서와 같은 형태입니다.

### 이미지

- 프론트는 받은 `/images/...` 경로 앞에 환경 변수 `NEXT_PUBLIC_IMAGE_BASE_URL`을 붙여 씁니다. 비워 두면(기본) 화면과 같은 주소의 `/images/...`가 됩니다.
- 서버는 `/images/uploads/...`(관리자가 올린 사진)를 사진 저장소에서 읽어 내려줍니다. 저장소는 PC 개발에서는 `backend/uploads` 폴더, 서버에서는 S3 버킷입니다. 파일 이름이 바뀌지 않으므로 1년간 캐시하게 응답합니다.
- 서버는 PC 개발에서만 `/images/products/...` 테스트 사진(`backend/dev-data/images`)을 내려줍니다.
- 프론트는 사진을 줄이거나 형식을 바꾸지 않고 그대로 보여줍니다. 올린 파일이 그대로 고객에게 내려갑니다.
- 프론트는 목록의 `thumbnailUrl`과 상세의 `mainImages`를 정사각형으로 잘라 보여줍니다. `detailImages`는 원래 비율대로 세로로 이어 붙입니다.

### 개발 환경

- PC 개발에서는 브라우저가 `http://localhost:3000`만 봅니다. Next 개발 서버가 `/api`와 `/images`를 백엔드로 넘기므로 다른 주소를 허용하는 설정(CORS)은 쓰지 않습니다.
- 서버는 개발 설정으로 켜면 개발 DB에 테스트 상품(클리커 A~D)을 넣습니다. 프론트의 가짜 데이터와 상품 번호·옵션 번호·가격이 같고, 사진 경로만 `/images/products/1/main-1.svg` 형태로 다릅니다. 관리자 화면이 생기기 전까지 이 상품으로 확인합니다.
- 서버는 Java 21, Spring Boot 4.2.0입니다. 개발 중에는 `http://localhost:8080`에서 뜹니다.

### 서버 상태 확인

`GET /api/health` — 서버가 켜져 있고 DB에 닿는지 확인합니다. 서버가 살아 있는지 확인할 때 씁니다.

- 정상이면 200 `{ "status": "UP" }`, DB에 닿지 않으면 503 `{ "status": "DOWN" }`입니다.

### 고객 IP

- 요청 횟수 제한은 고객 IP로 셉니다. 서버에서는 앞단(nginx 등)이 `X-Forwarded-For`로 넘겨준 실제 고객 IP를 씁니다. 서버는 내부망(사설 IP) 주소에서 온 이 헤더만 믿습니다.

### 오류 응답

성공이 아닐 때는 HTTP 상태 코드와 함께 아래 형태로 응답합니다.

```json
{
  "code": "PRODUCT_NOT_FOUND",
  "message": "상품을 찾을 수 없습니다."
}
```

| 상태 코드 | 뜻 |
| --- | --- |
| 400 | 요청 값이 잘못됨 |
| 401 | 로그인이 필요함 |
| 403 | 권한이 없음 |
| 404 | 대상이 없음 |
| 409 | 현재 상태에서는 처리할 수 없음 (품절, 중복 등) |
| 429 | 요청이 너무 많음 |
| 500 | 서버 오류 |

API마다 정한 `code` 외에, 서버는 어느 API에서나 아래 `code`를 쓸 수 있습니다.

| 상태 코드 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 본문이 JSON이 아니거나, 값의 종류가 맞지 않거나, 필수 값이 빠짐 |
| 404 | `NOT_FOUND` | 없는 주소 |
| 500 | `INTERNAL_ERROR` | 서버 오류 |

### 요청 횟수 제한

남의 주문번호나 비밀번호를 맞혀 보지 못하게, 아래 API는 같은 IP에서 1분에 5회까지만 받습니다. 따로 적은 것은 그 횟수까지 받습니다. (spec 13장)

- `POST /api/orders/lookup` (주문 조회)
- `POST /api/orders/{orderNumber}/cancel-request` (취소 신청)
- `POST /api/orders/{orderNumber}/return-photos` (반품·교환 사진 올리기. 10회까지)
- `POST /api/orders/{orderNumber}/return-request` (반품·교환 신청)
- `POST /api/admin/login` (관리자 로그인)
- `POST /api/auth/login` (회원 로그인)
- `GET /api/auth/check-id` (아이디 중복 확인)
- `POST /api/auth/id/forgot` (아이디 찾기)
- `POST /api/coupons/register` (쿠폰 코드 등록)

넘으면 429 `TOO_MANY_REQUESTS`와 함께 `Retry-After` 헤더에 다시 시도할 수 있을 때까지 남은 초를 담습니다. 서버는 API마다 따로 셉니다. 서버를 다시 켜면 처음부터 셉니다.

`message`는 고객에게 그대로 보여줄 수 있는 한국어 문장입니다. 프론트는 이 문장을 고객에게 그대로 보여줍니다.

응답 본문이 없거나 JSON이 아니면 프론트는 "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."를 보여줍니다.

<br>

## 상품 목록

`GET /api/products` — 기능 P-01, P-04, P-10, P-11, P-12

판매 중과 품절 상품을 노출 순서대로 돌려줍니다.

| 쿼리 | 설명 |
| --- | --- |
| category | 카테고리 ID. 주면 그 카테고리에 든 상품만 돌려줍니다. 없는 카테고리면 빈 배열입니다 |
| q | 검색어. 주면 상품 이름에 이 글자가 들어 있는 상품만 돌려줍니다. 서버는 앞뒤 공백을 지우고 대소문자를 가리지 않습니다. 공백만 있으면 주지 않은 것으로 봅니다. 50자를 넘으면 400 `INVALID_REQUEST` |

둘 다 주면 둘 다 맞는 상품만 돌려줍니다.

```json
{
  "products": [
    {
      "id": 1,
      "name": "클리커 A",
      "price": 19000,
      "listPrice": 24000,
      "discountRate": 20,
      "thumbnailUrl": "/images/products/1/main-1.jpg",
      "status": "ON_SALE",
      "madeToOrder": false,
      "categoryIds": [1]
    },
    {
      "id": 2,
      "name": "클리커 B",
      "price": 21000,
      "listPrice": null,
      "discountRate": null,
      "thumbnailUrl": "/images/products/2/main-1.jpg",
      "status": "SOLD_OUT",
      "madeToOrder": true,
      "categoryIds": [2]
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| price | 판매가. 손님이 실제로 내는 가격이고 주문 금액은 이 값으로 계산합니다 |
| listPrice | 할인 전 정가. 할인하지 않으면 `null` (P-10) |
| discountRate | 할인율(%). (listPrice − price) ÷ listPrice의 소수점을 버린 1~99 정수. 할인하지 않으면 `null` |
| status | `ON_SALE`(판매 중) 또는 `SOLD_OUT`(품절) |
| madeToOrder | 주문 후 제작 상품이면 `true` |
| categoryIds | 상품이 든 카테고리 ID. 카테고리 순서대로. 첫 화면은 이 값으로 층을 나눕니다 (P-01). 저장할 때 1개 이상이어야 하지만, 이 규칙 전에 저장한 상품은 빈 배열일 수 있습니다 |

<br>

## 카테고리 목록

`GET /api/categories` — 기능 P-01, P-11

카테고리를 순서대로 돌려줍니다. 상품이 없는 카테고리도 돌려줍니다. 비어 있는 층·탭을 숨길지는 프론트가 정합니다.

```json
{
  "categories": [
    { "id": 1, "name": "클리커" },
    { "id": 2, "name": "무드등" }
  ]
}
```

<br>

## 상품 상세

`GET /api/products/{id}` — 기능 P-02, P-03, P-04, P-05, P-09, P-10

```json
{
  "id": 1,
  "name": "클리커 A",
  "price": 19000,
  "listPrice": 24000,
  "discountRate": 20,
  "description": "누르면 딸깍 소리가 나는 클리커입니다.",
  "status": "ON_SALE",
  "madeToOrder": true,
  "mainImages": [
    "/images/products/1/main-1.jpg",
    "/images/products/1/main-2.jpg"
  ],
  "detailImages": [
    "/images/products/1/detail-1.jpg"
  ],
  "options": [
    { "id": 11, "name": "HMX V0-T", "extraPrice": 0, "soldOut": false },
    { "id": 12, "name": "하이무 미드나잇", "extraPrice": 0, "soldOut": false },
    { "id": 13, "name": "카일 박스 백축", "extraPrice": 1000, "soldOut": true }
  ],
  "infoNotice": [
    { "label": "품명 및 모델명", "value": "클리커 A" },
    { "label": "재질", "value": "PLA" }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| listPrice, discountRate | 정가와 할인율. 상품 목록과 같습니다. 옵션 추가금은 할인하지 않습니다 |
| mainImages | 상단에 넘겨 보는 대표 사진, 순서대로 |
| detailImages | 설명 아래에 세로로 이어 붙이는 상세 이미지 |
| options | 스위치 옵션. 반드시 하나를 골라야 담기·구매 가능 |
| extraPrice | 옵션 추가금. 0이면 표시하지 않음 |
| soldOut | 옵션 품절이면 `true`, 선택할 수 없음 |
| infoNotice | 상품 정보 고시. 순서대로. 항목이 없으면 빈 배열이며, 프론트는 이때 고시 영역을 숨깁니다 |

없는 상품이거나 숨김 상품이면 404 `PRODUCT_NOT_FOUND`로 응답합니다. 프론트는 HTTP 상태 404를 받으면 "페이지를 찾을 수 없습니다" 화면을, 그 밖의 오류는 "화면을 불러오지 못했습니다" 화면과 다시 시도 버튼을 보여줍니다.

<br>

## 장바구니 확인

`POST /api/cart/check` — 기능 C-04, C-05

브라우저에 저장된 장바구니 내용을 보내면, 서버가 현재 가격과 품절 여부로 다시 계산해 돌려줍니다. 장바구니 화면과 주문서 화면에서 씁니다.

요청

```json
{
  "items": [
    { "productId": 1, "optionId": 11, "quantity": 2 },
    { "productId": 2, "optionId": 21, "quantity": 1 }
  ]
}
```

응답

```json
{
  "items": [
    {
      "productId": 1,
      "optionId": 11,
      "quantity": 2,
      "productName": "클리커 A",
      "optionName": "HMX V0-T",
      "thumbnailUrl": "/images/products/1/main-1.jpg",
      "unitPrice": 19000,
      "listUnitPrice": 24000,
      "lineAmount": 38000,
      "madeToOrder": true,
      "available": true,
      "unavailableReason": null
    },
    {
      "productId": 2,
      "optionId": 21,
      "quantity": 1,
      "productName": "클리커 B",
      "optionName": "하이무 미드나잇",
      "thumbnailUrl": "/images/products/2/main-1.jpg",
      "unitPrice": 21000,
      "listUnitPrice": null,
      "lineAmount": 21000,
      "madeToOrder": false,
      "available": false,
      "unavailableReason": "SOLD_OUT"
    }
  ],
  "itemsAmount": 38000,
  "shippingFee": 3000,
  "totalAmount": 41000
}
```

| 칸 | 설명 |
| --- | --- |
| unitPrice | 상품 가격(판매가) + 옵션 추가금 |
| listUnitPrice | 할인 상품이면 정가 + 옵션 추가금, 아니면 `null`. 화면에 취소선으로 보여주는 참고값이며 금액 계산에는 쓰지 않습니다 (P-10) |
| lineAmount | unitPrice × quantity |
| available | 지금 살 수 있으면 `true` |
| unavailableReason | `SOLD_OUT`(품절) 또는 `NOT_FOUND`(삭제·숨김), 살 수 있으면 `null` |
| itemsAmount | 살 수 있는 항목만 더한 상품 금액 |
| shippingFee | itemsAmount가 무료배송 기준 이상이면 0 |
| totalAmount | itemsAmount + shippingFee |

수량은 1~10만 허용합니다. 벗어나면 400 `INVALID_QUANTITY`로 응답합니다.

- 프론트는 브라우저에 상품 ID, 옵션 ID, 수량만 저장합니다. 가격과 이름은 장바구니에 들어올 때와 수량을 바꿀 때마다 이 API로 다시 받습니다.
- 서버는 `items`를 요청과 같은 순서로 돌려줍니다. 프론트는 받은 순서대로 그립니다.
- 프론트는 저장된 수량을 보내기 전에 1~10으로 맞춥니다. 그래도 서버는 범위를 검사합니다.
- 서버는 `NOT_FOUND`인 항목의 `productName`, `optionName`, `thumbnailUrl`을 빈 문자열로, `unitPrice`와 `lineAmount`를 0으로, `madeToOrder`를 `false`로 돌려줍니다. 옵션이 그 상품의 것이 아닌 경우도 `NOT_FOUND`입니다.
- 서버는 `items`가 없거나, 항목에 `productId`·`optionId`·`quantity` 중 빠진 것이 있거나, 항목이 100개를 넘으면 400 `INVALID_REQUEST`로 응답합니다.
- 프론트는 살 수 없는 항목(`available: false`)의 수량 변경을 막고 사유 문구만 보여줍니다. 살 수 있는 항목이 하나도 없으면 "주문하기" 버튼을 비활성으로 둡니다.

<br>

## 배송비 기준

`GET /api/settings/shipping` — 기능 O-05

```json
{
  "shippingFee": 3000,
  "freeShippingThreshold": 50000
}
```

상품 상세나 장바구니에서 "5만 원 이상 무료배송" 안내를 보여줄 때 씁니다.

<br>

## 첫 화면 팝업

`GET /api/popup` — 기능 P-13

관리자가 팝업을 켜 두었으면 200으로 그림과 주소를 돌려줍니다.

```json
{
  "imageUrl": "/images/uploads/2026/12/3f1c9a2e-5b7d-4e8a-9c21-7d4e5f6a8b90.jpg",
  "linkUrl": "/products/9001"
}
```

| 칸 | 설명 |
| --- | --- |
| imageUrl | 팝업 그림 주소 |
| linkUrl | 그림을 누르면 갈 주소. 없으면 `null`이고, 이때 그림은 눌러도 아무 데도 가지 않습니다 |

꺼져 있으면 204(내용 없음)입니다.

- "오늘 하루 열지 않음"은 서버에 저장하지 않습니다. 프론트가 브라우저 저장소에 날짜를 적어 두고 스스로 판단합니다.
- 관리자가 바꾸면 다음에 첫 화면을 여는 손님부터 바로 반영됩니다.

<br>

## 주문 생성

`POST /api/orders` — 기능 O-02, O-05, O-06, O-07, O-08, O-09, O-10, PAY-04

주문서 내용을 보내면, 서버가 DB 가격과 쿠폰 조건으로 금액을 계산해 "결제 대기" 주문을 만들고 주문번호와 금액을 돌려줍니다. 화면은 이 주문번호와 금액으로 토스 결제위젯에 결제를 요청합니다. 요청에는 금액을 담지 않습니다.

회원·비회원 모두 부를 수 있습니다. 로그인한 상태면 서버가 세션으로 회원을 알아내 주문에 연결합니다.

요청

```json
{
  "idempotencyKey": "6f1c2b9e-3d4a-4c8e-9a51-0b7d2e4f8a10",
  "items": [
    { "productId": 1, "optionId": 11, "quantity": 2 }
  ],
  "orderer": {
    "name": "김예원",
    "phone": "01012345678",
    "email": "yewon@example.com"
  },
  "shipping": {
    "recipientName": "김예원",
    "recipientPhone": "01012345678",
    "postalCode": "06236",
    "address1": "서울 강남구 테헤란로 123",
    "address2": "4층 401호",
    "memo": "문 앞에 놓아주세요"
  },
  "memberCouponId": null,
  "agreements": {
    "orderConfirm": true,
    "guestPrivacy": true
  }
}
```

| 칸 | 설명 |
| --- | --- |
| idempotencyKey | 주문서 화면이 열릴 때 프론트가 만드는 고유 값(UUID). 100자 이하. 같은 값으로 다시 요청하면 새 주문을 만들지 않고 처음 만든 주문을 그대로 돌려줍니다. 결제창을 닫거나 결제에 실패한 뒤 다시 시도할 때는 프론트가 새 값을 만듭니다. |
| items | 장바구니 확인과 같은 형태. 수량은 1~10. 1개 이상 50개 이하이며, 같은 상품·같은 옵션을 두 번 넣을 수 없습니다 |
| orderer | 주문자 이름(50자 이하), 휴대폰, 이메일(100자 이하). 모두 필수 |
| phone, recipientPhone | 숫자만, `01`로 시작하는 10~11자리 (예: `01012345678`) |
| shipping | 받는 사람 이름(50자 이하), 휴대폰, 우편번호(숫자 5자리), 기본 주소(200자 이하), 상세 주소(200자 이하), 배송 메모(100자 이하). `address2`와 `memo`는 비워도 됩니다(빈 문자열) |
| memberCouponId | 쓸 쿠폰의 보유 쿠폰 ID. 쓰지 않거나 비회원이면 `null` |
| agreements.orderConfirm | 주문 내용 확인 및 결제 동의. 반드시 `true` |
| agreements.guestPrivacy | 비회원의 개인정보 수집·이용 동의. 비회원은 반드시 `true`, 회원은 보지 않습니다 |

응답 (201, 같은 `idempotencyKey`로 다시 부른 경우는 200)

```json
{
  "orderNumber": "NR261211A1B2C3D4",
  "orderName": "클리커 A 외 1건",
  "itemsAmount": 38000,
  "couponDiscount": 0,
  "shippingFee": 3000,
  "totalAmount": 41000
}
```

| 칸 | 설명 |
| --- | --- |
| orderNumber | NR + 날짜 6자리 + 무작위 8자리. 토스 결제위젯의 `orderId`로 그대로 씁니다 |
| orderName | 결제창에 보이는 주문 이름. 상품이 하나면 상품명, 여럿이면 `첫 상품명 외 N건` |
| itemsAmount | 상품 금액 (쿠폰 적용 전) |
| couponDiscount | 쿠폰 할인 금액. 없으면 0. 무료배송 쿠폰이면 `shippingFee`와 같은 금액 |
| shippingFee | 쿠폰 적용 전 상품 금액으로 판단한 배송비. 무료배송 쿠폰을 써도 이 값은 그대로이고, 대신 `couponDiscount`가 같은 금액만큼 빠집니다 |
| totalAmount | itemsAmount − couponDiscount + shippingFee. 결제위젯에 넘길 금액 |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 필수 값이 비었거나 형식이 틀림. `message`에 어느 칸인지 적습니다 |
| 400 | `INVALID_QUANTITY` | 수량이 1~10을 벗어남 |
| 400 | `ORDER_AMOUNT_TOO_LARGE` | 상품 금액 합계가 한 주문에 받을 수 있는 금액(약 21억 원)을 넘음 |
| 400 | `AGREEMENT_REQUIRED` | 필수 동의가 빠짐 |
| 401 | `LOGIN_REQUIRED` | 비회원이 쿠폰을 쓰려 함 |
| 409 | `ITEM_UNAVAILABLE` | 품절이거나 판매가 끝난 상품이 들어 있음 |
| 409 | `COUPON_NOT_USABLE` | 쿠폰이 내 것이 아니거나, 이미 썼거나, 사용 기간·최소 주문 금액·사용 중지 조건에 걸림. 무료배송 쿠폰인데 배송비가 0원인 주문 |

- 프론트는 결제창을 닫거나 결제에 실패한 뒤 다시 시도할 때 새 `idempotencyKey`로 새 주문을 만듭니다. 그래서 결제까지 가지 못한 "결제 대기" 주문이 DB에 남습니다.
- 주문번호는 토스 규칙(영문 대소문자, 숫자, `-`, `_`로 6~64자)에 맞아야 합니다. 지금 형식은 맞습니다.
- 서버는 글자 앞뒤의 빈칸을 지우고 저장합니다. 글자 수 제한이나 형식에 맞지 않으면 400 `INVALID_REQUEST`로 응답합니다.
- 서버는 같은 `idempotencyKey`의 주문이 이미 있으면 요청의 다른 내용은 보지 않고 처음 만든 주문을 돌려줍니다.
- 비회원은 `agreements.guestPrivacy`가 `true`가 아니면 400 `AGREEMENT_REQUIRED`, `memberCouponId`가 `null`이 아니면 401 `LOGIN_REQUIRED`입니다.
- 회원 주문의 주문자 정보는 요청에 담긴 값을 그대로 저장합니다. 화면은 회원 정보로 미리 채워 두지만 고객이 바꿀 수 있습니다. (O-04)
- 서버는 주문을 만들 때 쿠폰을 쓸 수 있는지만 확인하고 사용 처리하지 않습니다. 사용 처리는 결제 승인 직전에 합니다(PAY-06). 그래서 같은 쿠폰으로 "결제 대기" 주문을 여러 개 만들 수 있지만, 승인은 하나만 됩니다.
- 쿠폰 할인 계산 (CP-03, CP-07)
    - 정액 할인: `couponDiscount` = 쿠폰의 할인 금액
    - 무료배송: `couponDiscount` = `shippingFee`
    - `totalAmount`는 항상 `itemsAmount − couponDiscount + shippingFee`입니다.

<br>

## 결제 승인

`POST /api/payments/confirm` — 기능 PAY-02, PAY-03, PAY-05, PAY-06, PAY-07, PAY-08

결제창에서 인증을 마치면 토스가 성공 페이지로 결제 키, 주문번호, 금액을 넘겨줍니다. 성공 페이지는 세 값을 그대로 이 API로 보냅니다. 서버는 저장해 둔 주문 금액과 대조하고, 품절과 쿠폰을 다시 확인한 뒤 토스에 승인을 요청합니다.

요청

```json
{
  "paymentKey": "tgen_20261211143000AbCd1",
  "orderNumber": "NR261211A1B2C3D4",
  "amount": 41000
}
```

| 칸 | 설명 |
| --- | --- |
| paymentKey | 토스가 성공 페이지 주소에 붙여 준 `paymentKey` |
| orderNumber | 토스가 붙여 준 `orderId` |
| amount | 토스가 붙여 준 `amount`. 서버가 저장한 주문 금액과 대조하는 용도이며, 다르면 승인하지 않습니다 |

응답 (200)

```json
{
  "orderNumber": "NR261211A1B2C3D4",
  "status": "PAID",
  "orderName": "클리커 A 외 1건",
  "totalAmount": 41000,
  "paymentMethod": "카드",
  "approvedAt": "2026-12-11T14:30:00+09:00",
  "madeToOrder": true
}
```

| 칸 | 설명 |
| --- | --- |
| status | `PAID`(결제 완료) 또는 `CONFIRMING`(확인 중) |
| paymentMethod | 토스가 알려준 결제 수단 이름 (예: `카드`, `간편결제`). `CONFIRMING`이면 `null` |
| approvedAt | 승인 시각. `CONFIRMING`이면 `null` |
| madeToOrder | 주문 후 제작 상품이 하나라도 있으면 `true`. 주문 완료 화면의 발송 안내에 씁니다 |

- 이미 결제 완료된 주문을 같은 `paymentKey`로 다시 부르면 토스를 다시 부르지 않고 같은 내용을 200으로 돌려줍니다. 성공 페이지를 새로고침해도 승인은 한 번만 됩니다.
- 토스에 승인을 요청했지만 응답을 받지 못하면 주문을 "확인 중"으로 두고 `status: "CONFIRMING"`으로 응답합니다. 화면은 "결제 확인 중"을 보여주고 몇 초 뒤 같은 요청을 다시 보냅니다.
- 같은 주문·같은 `paymentKey`의 요청이 동시에 두 개 오면 서버는 하나만 토스로 보내고, 다른 하나에는 `status: "CONFIRMING"`으로 응답합니다. 화면이 다시 보내면 확정된 결과를 받습니다.
- 토스가 승인했다고 답해도 승인 금액이 주문 금액과 다르면 "결제 완료"로 바꾸지 않고 "확인 중"으로 둡니다. 관리자가 토스 상점관리자에서 확인합니다.
- 서버는 "확인 중"인 주문을 1분마다 토스 결제 조회로 확인해 "결제 완료" 또는 "결제 실패"로 확정합니다. 화면이 닫혀도 결과는 확정됩니다. 승인을 요청한 지 얼마 안 된 주문(기본 40초)은 아직 응답을 기다리는 중일 수 있어 건드리지 않고 `CONFIRMING`으로 응답합니다.
- 토스가 거절해 "결제 실패"가 된 주문을 같은 `paymentKey`로 다시 부르면 처음과 같은 409 `PAYMENT_FAILED`와 사유를 돌려줍니다.
- 승인 직전에 품절이면 서버는 주문을 "결제 실패"로 바꿉니다. 금액이 다르면 주문을 "결제 대기"로 그대로 둡니다.
- 가상계좌는 지원하지 않습니다. 토스 상점관리자에서 꺼 둡니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `AMOUNT_MISMATCH` | 전달받은 금액이 주문 금액과 다름 |
| 404 | `ORDER_NOT_FOUND` | 주문번호가 없음 |
| 403 | `FORBIDDEN` | 회원 주문인데 그 회원으로 로그인하지 않음 (다른 회원이거나 로그인이 풀림) |
| 409 | `ORDER_NOT_PAYABLE` | "결제 대기"가 아닌 주문 (이미 실패했거나 다른 결제 키로 처리됨) |
| 409 | `ITEM_UNAVAILABLE` | 승인 직전에 품절로 바뀜 |
| 409 | `COUPON_NOT_USABLE` | 승인 직전에 쿠폰을 쓸 수 없게 됨 |
| 409 | `PAYMENT_FAILED` | 토스가 승인을 거절함. 주문은 "결제 실패"가 되고, `message`에 사유를 적습니다 |

오류가 나면 화면은 `message`를 보여주고 주문서로 돌아가게 합니다. 다시 시도할 때는 새 주문을 만듭니다.

<br>

## 관리자 공통

관리자 화면(`/admin/...`)이 쓰는 API는 모두 `/api/admin/`으로 시작합니다. 고객 계정과 분리된 관리자 계정으로 로그인해야 부를 수 있습니다. (A-01)

- 서버는 로그인에 성공하면 세션 쿠키(`JSESSIONID`, HttpOnly)를 내려줍니다. 2시간 동안 요청이 없으면 로그인이 풀립니다.
- 로그인하지 않았거나 로그인이 풀린 상태로 부르면 401 `LOGIN_REQUIRED`입니다. 프론트는 관리자 로그인 화면으로 보냅니다.
- 다른 사이트가 관리자 몰래 요청을 보내지 못하게, `GET`이 아닌 관리자 요청에는 CSRF 토큰이 필요합니다.
    - 서버는 `/api/admin/` 요청에 응답할 때 `XSRF-TOKEN` 쿠키를 내려줍니다. 이 쿠키는 화면의 스크립트가 읽을 수 있습니다.
    - 프론트는 `GET`이 아닌 관리자 요청에 이 쿠키 값을 `X-XSRF-TOKEN` 헤더로 담아 보냅니다. 쿠키가 아직 없으면 먼저 `GET /api/admin/csrf`를 부릅니다.
    - 토큰이 없거나 틀리면 403 `CSRF_INVALID`입니다. 프론트는 "화면을 새로고침한 뒤 다시 시도해 주세요"를 보여줍니다.
- 첫 관리자 계정은 서버가 켜질 때 만들어집니다. 관리자가 한 명도 없으면 환경 변수 `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`로 계정을 만듭니다. 관리자 가입 화면은 없습니다.

<br>

## 관리자 로그인

`POST /api/admin/login` — 기능 A-01

요청

```json
{ "username": "admin", "password": "비밀번호" }
```

응답 (200)

```json
{ "username": "admin" }
```

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_FAILED` | 아이디가 없거나 비밀번호가 틀림. 어느 쪽인지는 알려주지 않습니다 |
| 429 | `ACCOUNT_LOCKED` | 5회 연속 실패해 잠긴 상태. 마지막 실패 후 10분이 지나면 풀립니다 |

- 서버는 잠긴 동안에는 맞는 비밀번호가 와도 로그인시키지 않습니다. 로그인에 성공하면 실패 횟수를 0으로 되돌립니다.
- 로그인에 성공하면 서버는 세션을 새로 만듭니다.

`POST /api/admin/logout` — 세션을 끝냅니다. 응답은 204(본문 없음)입니다. 로그인하지 않은 상태로 불러도 204입니다.

`GET /api/admin/me` — 로그인 상태 확인. 로그인했으면 200 `{ "username": "admin" }`, 아니면 401 `LOGIN_REQUIRED`입니다.

`GET /api/admin/csrf` — CSRF 토큰 쿠키만 내려줍니다. 응답은 204입니다. 로그인하지 않아도 부를 수 있습니다.

<br>

## 관리자 상품 목록

`GET /api/admin/products` — 기능 A-02

숨김 상품까지 모두 노출 순서대로 돌려줍니다. 삭제한 상품은 빠집니다.

```json
{
  "products": [
    {
      "id": 1,
      "name": "클리커 A",
      "price": 19000,
      "listPrice": 24000,
      "status": "ON_SALE",
      "madeToOrder": true,
      "displayOrder": 1,
      "thumbnailUrl": "/images/uploads/2026/12/3f1c9a2e.jpg",
      "optionCount": 3,
      "categoryIds": [1]
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| status | `ON_SALE`(판매 중), `SOLD_OUT`(품절), `HIDDEN`(숨김) |
| displayOrder | 노출 순서. 작을수록 앞. 같으면 먼저 만든 상품이 앞 |
| thumbnailUrl | 첫 번째 대표 사진. 없으면 빈 문자열 |
| optionCount | 지운 옵션을 뺀 옵션 수 |
| categoryIds | 상품이 든 카테고리 ID. 카테고리 순서대로. 이 규칙 전에 저장한 상품은 빈 배열일 수 있습니다 |

<br>

## 관리자 상품 상세

`GET /api/admin/products/{id}` — 기능 A-02, A-03, A-04

```json
{
  "id": 1,
  "name": "클리커 A",
  "price": 19000,
  "listPrice": 24000,
  "description": "누르면 딸깍 소리가 나는 클리커입니다.",
  "status": "ON_SALE",
  "madeToOrder": true,
  "displayOrder": 1,
  "categoryIds": [1],
  "mainImages": ["/images/uploads/2026/12/3f1c9a2e.jpg"],
  "detailImages": ["/images/uploads/2026/12/8b07d4c1.jpg"],
  "options": [
    { "id": 11, "name": "HMX V0-T", "extraPrice": 0, "soldOut": false },
    { "id": 12, "name": "카일 박스 백축", "extraPrice": 1000, "soldOut": true }
  ],
  "infoNotice": [
    { "label": "품명 및 모델명", "value": "클리커 A" },
    { "label": "재질", "value": "PLA" }
  ]
}
```

- `mainImages`, `detailImages`, `options`, `infoNotice`는 화면에 보이는 순서대로입니다. 옵션은 지운 것을 빼고 돌려줍니다.
- 없는 상품이거나 삭제한 상품이면 404 `PRODUCT_NOT_FOUND`입니다. 숨김 상품은 돌려줍니다.

<br>

## 관리자 상품 등록·수정

`POST /api/admin/products` (등록), `PUT /api/admin/products/{id}` (수정) — 기능 A-02, A-03, A-04

상품의 기본 정보, 사진 순서, 옵션을 한 번에 보냅니다. 두 API의 요청 형태는 같습니다.

```json
{
  "name": "클리커 A",
  "price": 19000,
  "listPrice": 24000,
  "description": "누르면 딸깍 소리가 나는 클리커입니다.",
  "status": "ON_SALE",
  "madeToOrder": true,
  "displayOrder": 1,
  "categoryIds": [1],
  "mainImages": ["/images/uploads/2026/12/3f1c9a2e.jpg"],
  "detailImages": [],
  "options": [
    { "id": 11, "name": "HMX V0-T", "extraPrice": 0, "soldOut": false },
    { "id": null, "name": "새 스위치", "extraPrice": 500, "soldOut": false }
  ],
  "infoNotice": [
    { "label": "품명 및 모델명", "value": "클리커 A" },
    { "label": "재질", "value": "PLA" }
  ]
}
```

| 칸 | 규칙 |
| --- | --- |
| name | 1~100자 |
| price | 0~10,000,000 (원). 판매가 |
| listPrice | 정가. 할인하지 않으면 `null`. 할인율((listPrice − price) ÷ listPrice, 소수점 버림)이 1% 이상이어야 하고 10,000,000 이하 (P-10) |
| description | 5,000자 이하. 비워도 됩니다(빈 문자열) |
| status | `ON_SALE`, `SOLD_OUT`, `HIDDEN` |
| displayOrder | 0~9,999 |
| categoryIds | 카테고리 ID. 1~20개. 겹치면 안 됩니다. 비었거나 빠뜨렸거나(`null`) 없는 카테고리 ID면 400 (P-11) |
| mainImages | 사진 업로드가 돌려준 경로. 10장 이하. 숨김이 아니면 1장 이상 |
| detailImages | 사진 업로드가 돌려준 경로. 20장 이하 |
| options | 1개 이상 50개 이하. 배열 순서가 화면 순서가 됩니다 |
| options[].id | 이미 있는 옵션이면 그 ID, 새 옵션이면 `null` |
| options[].name | 1~100자. 한 상품 안에서 겹칠 수 없습니다 |
| options[].extraPrice | 0~1,000,000 (원) |
| infoNotice | 상품 정보 고시. 0~30개. 배열 순서가 화면 순서가 됩니다. 보낼 때마다 통째로 바뀝니다. 빠뜨리면(`null`) 빈 배열로 봅니다 |
| infoNotice[].label | 1~50자 |
| infoNotice[].value | 1~500자 |

응답: 등록은 201, 수정은 200이며 본문은 "관리자 상품 상세"와 같습니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 위 규칙에 맞지 않음. `message`에 어느 칸인지 적습니다 |
| 404 | `PRODUCT_NOT_FOUND` | 수정하려는 상품이 없거나 삭제됨 |

- 서버는 요청에 없는 기존 옵션을 지웁니다. 주문된 적 있는 옵션은 주문 기록을 지키려고 실제로 지우지 않고 감춥니다. 감춘 옵션은 고객 화면에 나오지 않고, 장바구니 확인에서는 `NOT_FOUND`가 되며, 주문할 수 없습니다.
- 다른 상품의 옵션 ID나 지운 옵션 ID를 보내면 400입니다.
- 상품은 지우지 않습니다. 팔지 않을 상품은 `HIDDEN`으로 둡니다.
- 가격이나 옵션을 바꿔도 이미 들어온 주문의 금액과 이름은 바뀌지 않습니다.

<br>

## 관리자 상품 삭제

`DELETE /api/admin/products/{id}` — 기능 A-13

요청 본문은 없습니다. 성공하면 204(본문 없음)입니다.

| 상태 | code | 경우 |
| --- | --- | --- |
| 404 | `PRODUCT_NOT_FOUND` | 없는 상품이거나 이미 삭제한 상품 |

- 서버는 상품을 실제로 지우지 않고 "삭제됨"으로 표시합니다. 지난 주문이 이 상품을 가리키고 있어서입니다. 주문 내역에는 주문 때 저장한 상품명·옵션명이 그대로 나옵니다.
- 삭제한 상품은 관리자 목록·상세, 고객 상품 목록·상세에서 빠지고, 장바구니 확인에서는 `NOT_FOUND`가 되며, 주문할 수 없습니다.
- 되돌리는 API는 없습니다.

<br>

## 관리자 카테고리 관리

기능 A-15. 응답의 카테고리는 모두 이 형태입니다.

```json
{ "id": 1, "name": "클리커", "productCount": 3 }
```

| 칸 | 설명 |
| --- | --- |
| productCount | 이 카테고리에 든 상품 수. 숨김 상품은 세고, 삭제한 상품은 세지 않습니다 |

| API | 요청 | 응답 |
| --- | --- | --- |
| `GET /api/admin/categories` | 없음 | 200 `{ "categories": [ … ] }` 순서대로 |
| `POST /api/admin/categories` | `{ "name": "무드등" }` | 201, 만든 카테고리. 맨 뒤에 붙습니다 |
| `PUT /api/admin/categories/{id}` | `{ "name": "무드등" }` | 200, 바뀐 카테고리 |
| `DELETE /api/admin/categories/{id}` | 없음 | 204. 상품은 지우지 않고 이 카테고리에서만 뺍니다. 이 카테고리에만 든 상품이 있으면 409 |
| `PUT /api/admin/categories/order` | `{ "ids": [2, 1, 3] }` | 200 `{ "categories": [ … ] }` 새 순서대로 |

| 칸 | 규칙 |
| --- | --- |
| name | 앞뒤 공백을 지우고 1~20자. 다른 카테고리와 겹칠 수 없습니다 |
| ids | 지금 있는 카테고리 ID를 빠짐없이, 겹치지 않게 모두 보냅니다 |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 위 규칙에 맞지 않음. 이름이 겹치면 `message`는 "같은 이름의 카테고리가 있습니다." |
| 404 | `CATEGORY_NOT_FOUND` | 없는 카테고리 |
| 409 | `CATEGORY_IN_USE` | 지우면 카테고리가 하나도 없게 되는 상품이 있음. 숨김 상품도 세고, 삭제한 상품은 세지 않습니다. `message`는 "이 카테고리에만 든 상품이 N개 있습니다. 다른 카테고리로 옮긴 뒤 지워 주세요." |

- 프론트는 상품이 든 카테고리를 지우기 전에 상품 수를 보여 주고 확인을 받습니다. 409를 받으면 `message`를 그대로 보여 줍니다.

<br>

## 사진 업로드

`POST /api/admin/uploads` — 기능 A-03

`multipart/form-data`로 `file` 칸에 사진 한 장을 담아 보냅니다.

응답 (201)

```json
{ "path": "/images/uploads/2026/12/3f1c9a2e-5b7d-4e8a-9c21-7d4e5f6a8b90.jpg" }
```

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `FILE_TOO_LARGE` | 5MB를 넘음 |
| 400 | `INVALID_IMAGE` | JPG, PNG, WebP가 아님 (파일 이름이 아니라 내용으로 판단합니다) |
| 503 | `UPLOAD_UNAVAILABLE` | 사진 저장 위치가 설정되지 않음 (운영 서버는 S3에 저장합니다) |

- 서버는 사진을 줄이거나 형식을 바꾸지 않고 그대로 저장합니다. SVG는 그림 안에 실행 코드를 넣을 수 있어 받지 않습니다.
- 올리기만 하고 상품에 저장하지 않은 사진은 그대로 남습니다.
- 프론트는 올리기 전에 크기와 형식을 먼저 확인해 안내하지만, 서버도 다시 확인합니다.

<br>

## 관리자 주문 목록

`GET /api/admin/orders` — 기능 A-05

결제가 끝난 주문을 최신 주문부터 20개씩 돌려줍니다. "결제 대기"와 "결제 실패" 주문은 결제창을 닫거나 실패해 남은 기록이라 나오지 않습니다.

| 쿼리 | 설명 |
| --- | --- |
| status | 이 상태의 주문만. `PAID`, `PREPARING`, `SHIPPED`, `CANCEL_REQUESTED`, `CANCELED`, `CONFIRMING` 중 하나. 없으면 `CONFIRMING`을 뺀 나머지 전부 |
| q | 주문번호의 일부. 대소문자는 가리지 않습니다 |
| returns | `OPEN`이면 처리 중인 반품·교환 신청(접수됨, 회수 진행 중)이 있는 주문만. 이때 `status`는 함께 보내지 않습니다 |
| page | 1부터 시작하는 페이지 번호. 없으면 1 |

```json
{
  "orders": [
    {
      "orderNumber": "NR261211A1B2C3D4",
      "status": "PAID",
      "orderedAt": "2026-12-11T14:29:50+09:00",
      "ordererName": "김예원",
      "orderName": "클리커 A 외 1건",
      "totalAmount": 41000,
      "openReturn": null
    }
  ],
  "page": 1,
  "totalPages": 3,
  "totalCount": 52,
  "counts": {
    "PAID": 12, "PREPARING": 5, "SHIPPED": 35,
    "CANCEL_REQUESTED": 0, "CANCELED": 0, "CONFIRMING": 0
  },
  "openReturnCount": 1
}
```

| 칸 | 설명 |
| --- | --- |
| status | `PAID`(결제 완료), `PREPARING`(제작·배송 준비 중), `SHIPPED`(발송 완료), `CANCEL_REQUESTED`(취소 요청), `CANCELED`(주문 취소), `CONFIRMING`(결제 확인 중) |
| counts | 상태별 주문 수. `q`, `page`와 상관없는 전체 수입니다. 화면의 상태 탭에 씁니다 |
| orders[].openReturn | 처리 중인 반품·교환 신청이 있으면 `{ "type": "RETURN", "status": "REQUESTED" }` 형태, 없으면 `null` |
| openReturnCount | 처리 중인 반품·교환 신청이 있는 주문 수. 화면의 "반품·교환" 탭에 씁니다 |

- `status`나 `returns`가 위 값이 아니면 400 `INVALID_REQUEST`입니다. 범위를 넘은 `page`는 빈 `orders`를 돌려줍니다.
- `CONFIRMING`은 토스의 응답을 기다리는 주문입니다. 서버가 1분마다 확인해 확정하므로 보통은 0이고, 오래 남아 있으면 토스 상점관리자에서 결제를 확인해야 합니다.

<br>

## 관리자 주문 상세

`GET /api/admin/orders/{orderNumber}` — 기능 A-05, A-06, A-07

주소에는 주문번호를 씁니다. 관리자와 고객이 같은 번호로 이야기할 수 있게 하기 위해서입니다.

```json
{
  "orderNumber": "NR261211A1B2C3D4",
  "status": "PREPARING",
  "orderedAt": "2026-12-11T14:29:50+09:00",
  "orderName": "클리커 A 외 1건",
  "madeToOrder": true,
  "orderer": { "name": "김예원", "phone": "01012345678", "email": "yewon@example.com" },
  "shipping": {
    "recipientName": "김예원",
    "recipientPhone": "01012345678",
    "postalCode": "06236",
    "address1": "서울 강남구 테헤란로 123",
    "address2": "4층 401호",
    "memo": "문 앞에 놓아주세요"
  },
  "items": [
    { "orderItemId": 501, "productId": 1, "productName": "클리커 A", "optionName": "HMX V0-T", "unitPrice": 19000, "quantity": 2, "lineAmount": 38000 }
  ],
  "itemsAmount": 38000,
  "couponDiscount": 0,
  "coupon": null,
  "shippingFee": 3000,
  "totalAmount": 41000,
  "payment": { "method": "카드", "approvedAt": "2026-12-11T14:30:00+09:00", "paymentKey": "tgen_20261211143000AbCd1" },
  "courier": "CJ_LOGISTICS",
  "trackingNumber": "123456789012",
  "shippedAt": null,
  "cancelReason": null,
  "cancelReasonDetail": null,
  "cancelRequestedAt": null,
  "canceledAt": null,
  "returns": []
}
```

| 칸 | 설명 |
| --- | --- |
| items | 주문 시점의 상품명·옵션명·단가 |
| coupon | 이 주문에 쓴 쿠폰. `{ "name": "가입 무료배송 쿠폰", "type": "FREE_SHIPPING" }` 형태. 쓰지 않았으면 `null`. 쿠폰 이름은 주문할 때의 이름입니다 |
| payment | 승인된 결제. 아직 승인되지 않았으면 `null`. `paymentKey`는 토스 상점관리자에서 결제를 찾을 때 씁니다 |
| courier | 택배사. `CJ_LOGISTICS`(CJ대한통운), `EPOST`(우체국택배), `HANJIN`(한진택배), `LOTTE`(롯데택배), `LOGEN`(로젠택배), `OTHER`(기타). 입력 전이면 `null` |
| trackingNumber | 송장번호. 입력 전이면 `null` |
| shippedAt | 발송 완료로 바꾼 시각. 아니면 `null` |
| cancelReason | 고객이 고른 취소 사유. "주문 조회"의 표와 같은 값. 취소를 신청하지 않았으면 `null` |
| cancelReasonDetail | 사유가 "기타"일 때 고객이 직접 쓴 사유. 아니면 `null` |
| cancelRequestedAt | 취소 신청 시각. 아니면 `null` |
| canceledAt | 관리자가 취소를 승인한 시각. 아니면 `null` |
| returns | 반품·교환 신청. "반품·교환 신청"의 칸에 `photos`, `collectingAt`, `completedAt`, `rejectedAt`이 더해집니다. 칸은 "관리자 반품·교환 처리"를 봅니다 |

- 없는 주문번호면 404 `ORDER_NOT_FOUND`입니다. 목록에 나오지 않는 "결제 대기"·"결제 실패" 주문도 주문번호로는 볼 수 있습니다.

<br>

## 관리자 주문 상태·송장 변경

`PATCH /api/admin/orders/{orderNumber}` — 기능 A-06, A-07

바꿀 칸만 보냅니다. 송장만 바꾸거나, 상태만 바꾸거나, 둘을 한 번에 바꿀 수 있습니다.

```json
{ "status": "SHIPPED", "courier": "CJ_LOGISTICS", "trackingNumber": "123456789012" }
```

| 칸 | 규칙 |
| --- | --- |
| status | `PAID`, `PREPARING`, `SHIPPED` 중 하나. 한 번에 한 단계씩만 바뀝니다 (아래 표) |
| courier, trackingNumber | 둘을 함께 보냅니다. 송장번호는 영문·숫자·`-`로 30자 이하 |

| 지금 상태 | 바꿀 수 있는 상태 |
| --- | --- |
| 결제 완료 | 제작·배송 준비 중 |
| 제작·배송 준비 중 | 발송 완료, 결제 완료(되돌리기) |
| 발송 완료 | 제작·배송 준비 중(되돌리기) |

응답 (200): "관리자 주문 상세"와 같습니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 값이 규칙에 맞지 않거나, 바꿀 칸이 하나도 없음 |
| 400 | `TRACKING_REQUIRED` | 송장 없이 발송 완료로 바꾸려 함 |
| 404 | `ORDER_NOT_FOUND` | 없는 주문번호 |
| 409 | `INVALID_STATUS_CHANGE` | 위 표에 없는 변경 (두 단계 건너뛰기, 취소된 주문 등) |
| 409 | `ORDER_STATUS_CHANGED` | 화면을 연 사이에 다른 곳에서 상태가 바뀜. 새로고침해서 다시 확인합니다 |

- 송장은 결제 완료·준비 중·발송 완료 상태에서만 입력할 수 있고, 발송 완료 후에도 고칠 수 있습니다.
- 서버는 상태를 "지금 이 상태일 때만" 바꿉니다. 두 관리자가 동시에 눌러도 한 번만 바뀝니다.
- 송장을 입력하거나 상태를 바꿔도 고객에게 알림은 가지 않습니다.

<br>

## 관리자 배송비 설정

`GET /api/admin/settings`, `PUT /api/admin/settings` — 기능 A-12

```json
{ "shippingFee": 3000, "freeShippingThreshold": 50000 }
```

| 칸 | 규칙 |
| --- | --- |
| shippingFee | 기본 배송비. 0~100,000 (원) |
| freeShippingThreshold | 상품 금액이 이 값 이상이면 배송비 0원. 0~10,000,000 (원) |

`PUT`은 두 칸을 모두 보내고, 저장한 값을 200으로 돌려줍니다. 규칙에 맞지 않으면 400 `INVALID_REQUEST`입니다.

- 바꾸면 장바구니 확인과 새 주문의 배송비에 바로 반영됩니다. 이미 들어온 주문의 배송비는 바뀌지 않습니다.

<br>

## 관리자 팝업 관리

`GET /api/admin/popup`, `PUT /api/admin/popup` — 기능 A-16

```json
{
  "enabled": true,
  "imageUrl": "/images/uploads/2026/12/3f1c9a2e-5b7d-4e8a-9c21-7d4e5f6a8b90.jpg",
  "linkUrl": "/products/9001"
}
```

| 칸 | 규칙 |
| --- | --- |
| enabled | 켜기·끄기 |
| imageUrl | 사진 업로드(`POST /api/admin/uploads`)로 받은 `/images/uploads/`로 시작하는 주소. 비워 둘 수 있지만, 비어 있으면 켤 수 없습니다 |
| linkUrl | 그림을 누르면 갈 주소. 비워 둘 수 있습니다. `/`로 시작하는 사이트 안 주소(`//`로 시작하면 안 됨)나 `https://`로 시작하는 주소만 받습니다. 500자까지 |

`PUT`은 세 칸을 모두 보내고, 저장한 값을 200으로 돌려줍니다. 규칙에 맞지 않으면 400 `INVALID_REQUEST`입니다. 빈 문자열은 `null`로 저장합니다.

- 처음에는 꺼져 있고 그림과 주소가 비어 있습니다.

<br>

## 주문 조회

`POST /api/orders/lookup` — 기능 O-11

비회원이 주문번호와 주문자 휴대폰 번호로 주문을 봅니다. 결제가 끝난 주문만 조회됩니다.

요청

```json
{ "orderNumber": "NR261211A1B2C3D4", "phone": "01012345678" }
```

| 칸 | 설명 |
| --- | --- |
| orderNumber | 주문번호. 대소문자는 가리지 않습니다 |
| phone | 주문할 때 입력한 주문자 휴대폰 번호. 숫자만. 받는 사람 번호로는 조회되지 않습니다 |

응답 (200)

```json
{
  "orderNumber": "NR261211A1B2C3D4",
  "status": "SHIPPED",
  "orderedAt": "2026-12-11T14:29:50+09:00",
  "orderName": "클리커 A 외 1건",
  "madeToOrder": true,
  "items": [
    { "orderItemId": 501, "productId": 1, "productName": "클리커 A", "optionName": "HMX V0-T", "unitPrice": 19000, "quantity": 2, "lineAmount": 38000, "thumbnailUrl": "/images/uploads/ab12.jpg", "returnableQuantity": 1 }
  ],
  "itemsAmount": 38000,
  "couponDiscount": 0,
  "shippingFee": 3000,
  "totalAmount": 41000,
  "paymentMethod": "카드",
  "shipping": {
    "recipientName": "김예원",
    "recipientPhone": "010-****-5678",
    "postalCode": "06236",
    "address1": "서울 강남구 테헤란로 123",
    "address2": "4층 401호",
    "memo": "문 앞에 놓아주세요"
  },
  "courier": "CJ_LOGISTICS",
  "trackingNumber": "123456789012",
  "shippedAt": "2026-12-12T10:00:00+09:00",
  "cancelReason": null,
  "cancelReasonDetail": null,
  "cancelRequestedAt": null,
  "cancelable": false,
  "returnable": false,
  "returns": [
    {
      "id": 31,
      "type": "EXCHANGE",
      "reason": "WRONG_ITEM",
      "detail": "HMX V0-T로 주문했는데 다른 스위치가 왔어요. V0-T로 바꿔 주세요.",
      "status": "COLLECTING",
      "items": [{ "orderItemId": 501, "productName": "클리커 A", "optionName": "HMX V0-T", "quantity": 1 }],
      "photoCount": 2,
      "rejectReason": null,
      "refundAmount": null,
      "requestedAt": "2026-12-14T09:00:00+09:00"
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| status | `PAID`(결제 완료), `PREPARING`(제작·배송 준비 중), `SHIPPED`(발송 완료), `CANCEL_REQUESTED`(취소 처리 중), `CANCELED`(주문 취소). 반품·교환을 신청해도 주문 상태는 바뀌지 않고, 진행 상황은 `returns`에 나옵니다 |
| items[].orderItemId | 주문 상품 번호. 반품·교환을 신청할 때 씁니다 |
| items[].returnableQuantity | 이 상품을 더 반품·교환 신청할 수 있는 수량. 주문 수량에서 거절되지 않은 신청의 수량을 뺀 값입니다. 발송 완료가 아니면 0 |
| items[].thumbnailUrl | 그 상품의 지금 대표 사진. 사진이 없거나 상품이 지워졌으면 `null` |
| shipping.recipientPhone | 가운데를 가린 받는 사람 휴대폰 번호 |
| courier, trackingNumber | "관리자 주문 상세"와 같은 값. 입력 전이면 `null` |
| cancelReason | 아래 표의 값. 취소를 신청하지 않았으면 `null` |
| cancelReasonDetail | `cancelReason`이 `OTHER`일 때 고객이 직접 쓴 사유. 그 밖에는 `null` |
| cancelable | 지금 취소를 신청할 수 있으면 `true` (결제 완료, 제작·배송 준비 중) |
| returnable | 지금 반품·교환을 신청할 수 있으면 `true`. 발송 완료이고, 처리 중인 신청이 없고, 더 신청할 수 있는 상품이 남아 있을 때입니다 |
| returns | 이 주문의 반품·교환 신청. 먼저 신청한 것부터. 없으면 빈 배열. 칸은 "반품·교환 신청"의 표를 봅니다 |

| cancelReason | 화면에 보일 이름 |
| --- | --- |
| `CHANGED_MIND` | 단순 변심 |
| `WRONG_OPTION` | 옵션·수량을 잘못 골랐어요 |
| `WRONG_SHIPPING_INFO` | 배송 정보를 잘못 입력했어요 |
| `OTHER` | 기타 |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 주문번호나 휴대폰 번호가 비었음 |
| 404 | `ORDER_NOT_FOUND` | 주문번호가 없거나, 휴대폰 번호가 다르거나, 결제가 끝나지 않은 주문. 어느 경우인지는 알려주지 않습니다 |
| 429 | `TOO_MANY_REQUESTS` | 1분에 5회를 넘음 |

- 프론트는 조회한 휴대폰 번호를 브라우저에 저장하지 않습니다. 새로고침하면 다시 입력합니다.
- 발송 완료 후에는 취소 버튼 대신 반품·교환 신청 버튼을 보여줍니다. `returnable`이 `false`면 버튼을 보이지 않습니다. (PAY-09, PAY-11)

<br>

## 취소 신청

`POST /api/orders/{orderNumber}/cancel-request` — 기능 PAY-09

요청

```json
{ "phone": "01012345678", "reason": "OTHER", "reasonDetail": "선물할 날짜가 바뀌었어요" }
```

| 칸 | 설명 |
| --- | --- |
| phone | 주문자 휴대폰 번호. 로그인한 회원이 자기 주문을 취소할 때는 보내지 않아도 됩니다 |
| reason | "주문 조회"의 사유 표 값 |
| reasonDetail | `reason`이 `OTHER`일 때만 씁니다. 필수이며 1~100자. 다른 사유와 함께 보내면 서버는 무시합니다 |

응답 (200): "주문 조회"와 같습니다. `status`가 `CANCEL_REQUESTED`가 됩니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 사유가 표의 값이 아니거나, `OTHER`인데 `reasonDetail`이 비었거나 100자를 넘음 |
| 404 | `ORDER_NOT_FOUND` | "주문 조회"와 같음 |
| 409 | `ORDER_NOT_CANCELABLE` | 발송 완료 또는 주문 취소 상태 |
| 429 | `TOO_MANY_REQUESTS` | 1분에 5회를 넘음 |

- 이미 취소 요청 중인 주문에 다시 보내면 처음 신청 내용을 그대로 200으로 돌려줍니다.
- 환불은 바로 되지 않습니다. 관리자가 토스 상점관리자에서 환불한 뒤 승인하면 "주문 취소"가 됩니다. (PAY-10)
- 로그인한 회원이 자기 회원 주문을 보내면 서버는 휴대폰 번호를 보지 않습니다. 그 밖의 경우(비회원, 다른 회원의 주문)는 휴대폰 번호가 맞아야 합니다.

<br>

## 관리자 취소 승인·거절

`POST /api/admin/orders/{orderNumber}/cancel-approve` — 기능 A-08, PAY-10

"취소 요청" 주문을 "주문 취소"로 바꿉니다. 토스 상점관리자에서 환불을 먼저 한 뒤 누릅니다. 서버는 토스에 환불을 요청하지 않습니다.

`POST /api/admin/orders/{orderNumber}/cancel-reject` — 기능 A-08

취소 요청을 거절하고, 주문을 신청 전 상태(결제 완료 또는 제작·배송 준비 중)로 되돌립니다. 고객이 취소를 물렸거나 받아들일 수 없는 경우에 씁니다. 취소 사유와 신청 시각도 지웁니다.

두 API 모두 본문이 없고, 응답 (200)은 "관리자 주문 상세"와 같습니다.

| 상태 | code | 경우 |
| --- | --- | --- |
| 404 | `ORDER_NOT_FOUND` | 없는 주문번호 |
| 409 | `INVALID_STATUS_CHANGE` | "취소 요청" 상태가 아님 |
| 409 | `ORDER_STATUS_CHANGED` | 화면을 연 사이에 다른 곳에서 상태가 바뀜 |

- 서버는 취소를 승인할 때 쓴 쿠폰을 미사용으로 되돌립니다. 사용 기간이 지났거나 회원이 탈퇴했으면 되돌리지 않습니다. (CP-09)
- 취소 요청 주문은 상태 변경(`PATCH`)으로 발송 완료가 될 수 없습니다. 승인하거나 거절한 뒤에만 다른 상태로 바꿀 수 있습니다. (A-09)

<br>

## 반품·교환 사진 올리기

`POST /api/orders/{orderNumber}/return-photos` — 기능 PAY-11

반품·교환 신청에 붙일 사진을 한 장씩 올립니다. 신청은 사진을 다 올린 뒤 받은 `photoKey`를 담아 보냅니다.

`multipart/form-data`로 보냅니다.

| 칸 | 설명 |
| --- | --- |
| file | 사진 한 장. JPG, PNG, WebP. 5MB 이하 |
| phone | 주문자 휴대폰 번호. 로그인한 회원이 자기 주문에 올릴 때는 보내지 않아도 됩니다 |

응답 (201)

```json
{ "photoKey": "2026/12/3f1c9a2e-5b7d-4e8a-9c21-7d4e5f6a8b90.jpg" }
```

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `FILE_TOO_LARGE` | 5MB를 넘음 |
| 400 | `INVALID_IMAGE` | JPG, PNG, WebP가 아님 |
| 404 | `ORDER_NOT_FOUND` | "주문 조회"와 같음 |
| 409 | `ORDER_NOT_RETURNABLE` | 발송 완료가 아님 |
| 429 | `TOO_MANY_REQUESTS` | 1분에 10회를 넘음 |
| 503 | `UPLOAD_UNAVAILABLE` | 사진 저장 위치가 설정되지 않음 |

- 사진은 손님 집 안이 찍힐 수 있어 `/images/` 주소로 공개하지 않습니다. 관리자만 "관리자 반품·교환 사진"으로 봅니다. 고객 화면에는 올린 장수만 보여줍니다.
- 올리기만 하고 신청에 쓰지 않은 사진은 그대로 남습니다.

<br>

## 반품·교환 신청

`POST /api/orders/{orderNumber}/return-request` — 기능 PAY-11

요청

```json
{
  "phone": "01012345678",
  "type": "EXCHANGE",
  "reason": "WRONG_ITEM",
  "detail": "HMX V0-T로 주문했는데 다른 스위치가 왔어요. V0-T로 바꿔 주세요.",
  "items": [{ "orderItemId": 501, "quantity": 1 }],
  "photoKeys": ["2026/12/3f1c9a2e-5b7d-4e8a-9c21-7d4e5f6a8b90.jpg"]
}
```

| 칸 | 설명 |
| --- | --- |
| phone | 주문자 휴대폰 번호. 로그인한 회원이 자기 주문을 신청할 때는 보내지 않아도 됩니다 |
| type | `RETURN`(반품), `EXCHANGE`(교환) |
| reason | 아래 표의 값 |
| detail | 설명. 500자까지. `reason`이 `OTHER`이거나 `type`이 `EXCHANGE`(바꿀 옵션을 적음)면 필수, 그 밖에는 비워도 됩니다 |
| items | 돌려보낼 상품과 수량. 1개 이상. 같은 `orderItemId`를 두 번 넣지 않습니다. 수량은 1 이상 `returnableQuantity` 이하 |
| photoKeys | "반품·교환 사진 올리기"에서 받은 값. 0~3개. 비워도 됩니다 |

| reason | 화면에 보일 이름 |
| --- | --- |
| `CHANGED_MIND` | 단순 변심 |
| `DEFECTIVE` | 상품 불량 |
| `WRONG_ITEM` | 잘못 배송 |
| `OTHER` | 기타 |

응답 (200): "주문 조회"와 같습니다. `returns` 맨 뒤에 새 신청이 `REQUESTED`로 들어갑니다.

`returns[]`의 칸

| 칸 | 설명 |
| --- | --- |
| type, reason, detail | 신청한 값. `detail`이 없으면 `null` |
| status | `REQUESTED`(접수됨), `COLLECTING`(회수 진행 중), `COMPLETED`(완료), `REJECTED`(거절됨) |
| items | 신청한 상품. 이름은 주문 시점 값 |
| photoCount | 붙인 사진 수 |
| rejectReason | 거절 사유. 거절되지 않았으면 `null` |
| refundAmount | 반품이 완료되어 환불한 금액. 그 밖에는 `null` |
| requestedAt | 신청 시각 |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `type`·`reason`이 표의 값이 아님, 필수인 `detail`이 비었거나 500자를 넘음, `items`가 비었거나 이 주문의 상품이 아니거나 수량이 맞지 않음, `photoKeys`가 4개 이상이거나 형식이 틀림 |
| 404 | `ORDER_NOT_FOUND` | "주문 조회"와 같음 |
| 409 | `ORDER_NOT_RETURNABLE` | 발송 완료가 아님 |
| 409 | `RETURN_IN_PROGRESS` | 처리 중인 신청(접수됨, 회수 진행 중)이 이미 있음. 끝난 뒤에 다른 상품을 다시 신청할 수 있습니다 |
| 429 | `TOO_MANY_REQUESTS` | 1분에 5회를 넘음 |

- 신청 기한(단순 변심 7일, 불량·오배송 3개월)은 화면에서 막지 않고 관리자가 판단합니다. 불량은 3개월까지 받아야 해서, 날짜로 막으면 받아야 할 신청을 못 받게 됩니다.
- 로그인한 회원과 휴대폰 번호의 처리는 "취소 신청"과 같습니다.
- 환불과 교환 상품 발송은 관리자가 직접 합니다. 서버는 토스에 환불을 요청하지 않습니다.

<br>

## 관리자 반품·교환 처리

기능 A-14, PAY-12

| 주소 | 하는 일 | 바뀌는 상태 |
| --- | --- | --- |
| `POST /api/admin/orders/{orderNumber}/returns/{returnId}/collect` | 택배사에 회수를 예약한 뒤 누릅니다 | 접수됨 → 회수 진행 중 |
| `POST /api/admin/orders/{orderNumber}/returns/{returnId}/complete` | 반품은 토스 상점관리자에서 환불한 뒤, 교환은 새 상품을 보낸 뒤 누릅니다 | 접수됨 또는 회수 진행 중 → 완료 |
| `POST /api/admin/orders/{orderNumber}/returns/{returnId}/reject` | 받을 수 없는 신청을 거절합니다 | 접수됨 또는 회수 진행 중 → 거절됨 |

`complete` 요청

```json
{ "refundAmount": 16000 }
```

- 반품이면 필수입니다. 토스에서 실제로 환불한 금액을 적습니다. 0 이상, 결제 금액에서 앞서 완료된 반품의 환불 금액을 뺀 값 이하입니다.
- 교환이면 보내지 않습니다. 보내도 저장하지 않습니다.

`reject` 요청

```json
{ "reason": "사용 흔적이 있어 반품할 수 없습니다." }
```

- 1~200자. 고객 화면에 그대로 보입니다.

`collect`는 본문이 없습니다. 세 API 모두 응답 (200)은 "관리자 주문 상세"와 같습니다.

관리자 주문 상세의 `returns[]`에 더해지는 칸

| 칸 | 설명 |
| --- | --- |
| photos | 사진 주소 목록. "관리자 반품·교환 사진"의 주소입니다 |
| collectingAt, completedAt, rejectedAt | 각 상태로 바꾼 시각. 아니면 `null` |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 반품 완료인데 `refundAmount`가 없거나 범위를 넘음, 거절 사유가 비었거나 200자를 넘음 |
| 404 | `RETURN_NOT_FOUND` | 이 주문의 신청이 아님 |
| 409 | `INVALID_STATUS_CHANGE` | 지금 상태에서 할 수 없는 처리 (예: 완료된 신청을 거절) |
| 409 | `ORDER_STATUS_CHANGED` | 화면을 연 사이에 다른 곳에서 상태가 바뀜 |

- 반품이 완료되어도 주문 상태는 발송 완료로 남고, 쿠폰은 돌아오지 않습니다. 쿠폰은 "주문 취소"일 때만 돌아옵니다.

<br>

## 관리자 반품·교환 사진

`GET /api/admin/return-photos/{year}/{month}/{file}` — 기능 A-14

관리자 주문 상세의 `returns[].photos`에 담긴 주소입니다. 관리자 로그인이 필요하고, 브라우저가 저장해 두지 않게 `Cache-Control: private, no-store`로 내려줍니다. 없으면 404 `NOT_FOUND`입니다.

<br>

## 회원 공통

- 서버는 회원 로그인(가입 포함)에 성공하면 세션 쿠키(`JSESSIONID`, HttpOnly, `SameSite=Lax`)를 내려줍니다. 관리자와 같은 쿠키이고, 2시간 동안 요청이 없으면 로그인이 풀립니다.
- 회원 로그인이 필요한 API를 로그인하지 않은 상태로 부르면 401 `LOGIN_REQUIRED`입니다.
- 회원 API에는 CSRF 토큰을 쓰지 않습니다. 세션 쿠키가 `SameSite=Lax`라서 브라우저가 다른 사이트에서 보내는 POST에는 쿠키를 싣지 않기 때문입니다.
- 한 브라우저에서 회원과 관리자로 동시에 로그인할 수 없습니다. 어느 쪽이든 로그인하면 세션을 새로 만들므로 다른 쪽 로그인은 풀립니다.

<br>

## 아이디 중복 확인

`GET /api/auth/check-id?loginId=yewon97` — 기능 M-02

응답 (200)

```json
{ "available": true }
```

- 규칙에 맞지 않는 아이디는 400 `LOGIN_ID_INVALID`입니다. 이미 쓰는 아이디와 운영용 단어는 `available: false`입니다.
- 가입할 때 서버가 다시 확인하므로, 이 결과는 화면 안내용입니다.

<br>

## 회원 가입

`POST /api/auth/signup` — 기능 M-01~M-04

요청

```json
{
  "loginId": "yewon97",
  "password": "비밀번호",
  "name": "김예원",
  "phone": "01012345678",
  "email": "yewon@example.com",
  "agreements": { "terms": true, "privacy": true, "age14": true }
}
```

| 칸 | 설명 |
| --- | --- |
| loginId | 영문 소문자와 숫자 4~16자, 영문으로 시작. `admin`, `root`, `nottehouse`처럼 운영용 단어는 쓸 수 없습니다. 가입 후 바꿀 수 없습니다 |
| password | 8~64자 |
| name | 50자 이하 |
| phone | 주문 생성과 같은 규칙. 숫자만, `01`로 시작하는 10~11자리 |
| email | 100자 이하. 서버는 소문자로 바꿔 저장하고, 이메일 하나에 계정 하나만 허용합니다 |
| agreements | 이용약관, 개인정보 수집·이용, 만 14세 이상 확인. 모두 반드시 `true` |

응답 (201): 가입과 동시에 로그인됩니다. 본문은 `GET /api/auth/me`와 같습니다. 서버는 가입과 같은 처리 안에서 가입 자동 지급 쿠폰을 넣습니다(CP-06). 소셜 가입 마무리도 같습니다.

```json
{ "loginId": "yewon97", "name": "김예원" }
```

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `LOGIN_ID_INVALID` | 아이디 규칙에 맞지 않거나 운영용 단어 |
| 400 | `INVALID_REQUEST` | 비밀번호·이름·휴대폰·이메일이 규칙에 맞지 않음. `message`에 어느 칸인지 적습니다 |
| 400 | `AGREEMENT_REQUIRED` | 필수 동의가 빠짐 |
| 409 | `LOGIN_ID_TAKEN` | 이미 쓰는 아이디 |
| 409 | `EMAIL_TAKEN` | 이미 가입한 이메일 |

<br>

## 아이디 찾기

`POST /api/auth/id/forgot` — 기능 M-06

요청

```json
{ "name": "김예원", "email": "yewon@example.com" }
```

응답 (200)

```json
{ "maskedLoginId": "ye****7" }
```

- 아이디의 앞 2자와 마지막 1자만 보이고, 나머지는 한 글자마다 `*` 하나로 가립니다. (`yewon97` → `ye****7`, 4자인 `abcd` → `ab*d`)
- 이메일은 대소문자를 가리지 않고, 이름은 앞뒤 공백을 뺀 뒤 똑같아야 찾습니다.
- 아이디로 가입한 회원만 찾습니다. 탈퇴한 회원은 찾지 않습니다. 소셜 회원은 이름·이메일이 없어 찾을 수 없습니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 이름이나 이메일이 비었거나 규칙(가입과 같은 길이)에 맞지 않음 |
| 404 | `MEMBER_NOT_FOUND` | 일치하는 회원이 없음. `message`는 "일치하는 회원 정보가 없습니다." |
| 429 | `TOO_MANY_REQUESTS` | 1분에 5회를 넘음 |

<br>

## 회원 로그인

`POST /api/auth/login` — 기능 M-05

요청

```json
{ "loginId": "yewon97", "password": "비밀번호" }
```

응답 (200)

```json
{ "loginId": "yewon97", "name": "김예원" }
```

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_FAILED` | 아이디가 없거나 비밀번호가 틀림. 어느 쪽인지는 알려주지 않습니다 |
| 429 | `ACCOUNT_LOCKED` | 5회 연속 실패해 잠긴 상태. 마지막 실패 후 10분이 지나면 풀립니다 |

- 잠금과 실패 횟수는 관리자 로그인과 같은 방식입니다.

`POST /api/auth/logout` — 세션을 끝냅니다. 응답은 204(본문 없음)입니다. 로그인하지 않은 상태로 불러도 204입니다.

`GET /api/auth/me` — 로그인 상태 확인. 회원으로 로그인했으면 200, 아니면 401 `LOGIN_REQUIRED`입니다.

```json
{ "loginId": "yewon97", "name": "김예원", "phone": "01012345678", "email": "yewon@example.com", "provider": "ID" }
```

- `phone`, `email`은 주문서의 주문자 정보를 미리 채우는 데 씁니다. (O-04) 본인에게만 내려갑니다. 소셜 회원은 비어 있습니다(`null`).
- `provider`는 가입한 방법입니다. `ID`, `KAKAO`, `NAVER` 중 하나입니다. 소셜 회원은 `loginId`가 `null`이고, `name`에는 카카오·네이버 닉네임이 들어갑니다(없으면 `null`).
- 프론트는 `provider`를 브라우저에 저장해 두고 로그인 화면에 "최근 로그인" 표시를 붙입니다. (M-11)
- 가입·로그인 응답은 지금처럼 `loginId`, `name`만 담습니다.

<br>

## 소셜 로그인

기능 M-08~M-11. 카카오·네이버 로그인은 화면 이동으로 진행합니다. 프론트는 API를 `fetch`로 부르지 않고 링크로 이동합니다.

### 시작

`GET /api/auth/oauth/{provider}?next=/mypage` — `provider`는 `kakao` 또는 `naver`

- 서버가 카카오·네이버 로그인 화면으로 보냅니다(302).
- `next`는 로그인이 끝난 뒤 돌아갈 우리 사이트 안의 경로입니다. `/`로 시작하지 않거나 `//`로 시작하면 `/`로 봅니다. 빼면 `/`입니다.
- 서버에 키가 설정되지 않았으면 `/login?error=social_unavailable`로 보냅니다.

### 복귀

`GET /api/auth/oauth/{provider}/callback` — 카카오·네이버가 로그인 후 브라우저를 보내는 주소입니다. 각 개발자 앱에 이 주소를 등록합니다.

| 경우 | 서버가 보내는 곳 |
| --- | --- |
| 이미 가입한 회원 | 로그인한 뒤 시작할 때 받은 `next` |
| 처음 온 사람 | `/signup/social` (가입 대기 정보를 세션에 10분간 둡니다) |
| 카카오·네이버 화면에서 취소 | `/login?error=social_canceled` |
| 그 밖의 실패(시작 없이 들어옴, 위조된 요청, 카카오·네이버 응답 실패) | `/login?error=social_failed` |

- 서버는 카카오·네이버에서 회원 고유번호와 닉네임만 받습니다. 이메일·이름·연락처는 받지 않습니다. (M-08)
- 탈퇴한 회원의 소셜 계정으로 다시 들어오면 처음 온 사람으로 봅니다.

### 가입 대기 정보

`GET /api/auth/oauth/pending` — `/signup/social` 화면이 처음에 부릅니다.

```json
{ "provider": "KAKAO", "nickname": "예원", "next": "/mypage" }
```

- 가입 대기 정보가 없거나 10분이 지났으면 404 `SOCIAL_SIGNUP_EXPIRED`입니다. 프론트는 "다시 로그인해 주세요"와 로그인 화면으로 가는 버튼을 보여줍니다.
- `nickname`은 없을 수 있습니다(`null`).
- `next`는 시작할 때 받은 돌아갈 경로입니다. 프론트는 가입을 마친 뒤 이 경로로 이동합니다.

### 가입 마무리

`POST /api/auth/oauth/complete` — 기능 M-10

```json
{ "agreements": { "terms": true, "privacy": true, "age14": true } }
```

응답 (201): 가입과 동시에 로그인됩니다. 본문은 회원 가입 응답과 같습니다.

```json
{ "loginId": null, "name": "예원" }
```

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `AGREEMENT_REQUIRED` | 필수 동의가 빠짐 |
| 404 | `SOCIAL_SIGNUP_EXPIRED` | 가입 대기 정보가 없거나 10분이 지남 |

- 같은 소셜 계정으로 이미 가입돼 있으면(다른 창에서 먼저 가입한 경우) 새로 만들지 않고 그 회원으로 로그인합니다.

<br>

## 회원 탈퇴

`DELETE /api/members/me` — 기능 M-13

요청

```json
{ "password": "비밀번호" }
```

| 칸 | 설명 |
| --- | --- |
| password | 아이디 회원만 보냅니다. 카카오·네이버 회원은 본문 없이 보내거나 `{}`를 보냅니다 |

응답은 204(본문 없음)입니다. 탈퇴와 함께 로그인(세션)도 끝납니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `PASSWORD_REQUIRED` | 아이디 회원이 비밀번호를 보내지 않음 |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |
| 401 | `PASSWORD_MISMATCH` | 비밀번호가 틀림 |
| 429 | `ACCOUNT_LOCKED` | 비밀번호를 5회 연속 틀려 잠긴 상태. 로그인과 같은 실패 횟수를 씁니다 |

- 탈퇴하면 아이디·비밀번호·이름·휴대폰·이메일·소셜 고유번호를 비우고, 찜 목록과 쓰지 않은 쿠폰을 지웁니다. 이미 쓴 쿠폰 기록은 주문과 함께 남습니다. 같은 아이디·이메일·카카오·네이버 계정으로 다시 가입할 수 있고, 다시 가입하면 새 회원입니다.
- 탈퇴한 회원의 주문은 "내 주문 목록"에서 볼 수 없고, "주문 조회"(주문번호와 휴대폰 번호)로 봅니다.
- 다른 기기에 남아 있는 같은 회원의 로그인은 다음 요청부터 로그인하지 않은 것으로 봅니다(회원 API는 401 `LOGIN_REQUIRED`).

<br>

## 찜 목록

`GET /api/wishlist` — 기능 M-14

로그인한 회원의 찜 목록을 최근 찜한 순으로 돌려줍니다. 최대 100개입니다.

```json
{
  "products": [
    {
      "id": 2,
      "name": "클리커 B",
      "price": 21000,
      "listPrice": null,
      "discountRate": null,
      "thumbnailUrl": "/images/products/2/main-1.jpg",
      "status": "SOLD_OUT",
      "madeToOrder": true,
      "categoryIds": [2]
    }
  ]
}
```

- 상품의 칸은 [상품 목록](#상품-목록)과 같습니다.
- 품절 상품은 그대로 들어갑니다. 판매 중지·삭제된 상품은 빠집니다(찜 기록은 남아 있다가 다시 판매하면 보입니다).
- 상품 카드의 하트는 이 목록의 `id`로 찜 여부를 표시합니다. 상품 목록·상세 응답에는 찜 여부를 넣지 않습니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |

<br>

## 찜하기·찜 해제

`PUT /api/wishlist/{상품 id}` (찜하기), `DELETE /api/wishlist/{상품 id}` (찜 해제) — 기능 M-14

본문은 없고, 응답은 204(본문 없음)입니다.

- 이미 찜한 상품을 다시 찜하거나, 찜하지 않은 상품을 해제해도 204로 성공합니다. 하트를 빠르게 여러 번 눌러도 마지막 요청대로 됩니다.
- 찜 해제는 상품이 판매 중지·삭제되었어도 됩니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |
| 404 | `PRODUCT_NOT_FOUND` | 찜하기: 없거나 판매 중지·삭제된 상품 |
| 409 | `WISHLIST_FULL` | 찜하기: 이미 100개를 찜함 |

<br>

## 내 주문 목록

`GET /api/orders` — 기능 M-12

로그인한 회원의 주문을 최근 주문부터 돌려줍니다. 결제가 끝난 주문만 나옵니다(주문 조회의 `status` 다섯 가지).

응답 (200)

```json
{
  "orders": [
    {
      "orderNumber": "NR261211A1B2C3D4",
      "status": "PAID",
      "orderedAt": "2026-12-11T14:29:50+09:00",
      "orderName": "클리커 A 외 1건",
      "totalAmount": 41000,
      "thumbnailUrl": "/images/uploads/ab12.jpg"
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| thumbnailUrl | 첫 번째 주문 상품의 대표 사진. 사진이 없으면 `null` |

- 주문이 없으면 `orders`가 빈 배열입니다.
- 페이지를 나누지 않습니다. 한 회원의 주문이 많지 않아서입니다.
- 로그인하지 않았으면 401 `LOGIN_REQUIRED`입니다.

<br>

## 내 주문 상세

`GET /api/orders/{orderNumber}` — 기능 O-11

로그인한 회원이 자기 주문을 주문번호와 휴대폰 번호 없이 봅니다. 응답은 "주문 조회"와 같습니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |
| 404 | `ORDER_NOT_FOUND` | 주문번호가 없거나, 내 주문이 아니거나, 결제가 끝나지 않은 주문. 어느 경우인지는 알려주지 않습니다 |

<br>

## 내 쿠폰 목록

`GET /api/coupons/me` — 기능 CP-08, O-06

로그인한 회원이 받은 쿠폰을 최근 받은 순으로 돌려줍니다. 쿠폰함과 주문서의 쿠폰 고르기에서 씁니다.

```json
{
  "coupons": [
    {
      "memberCouponId": 301,
      "name": "가입 무료배송 쿠폰",
      "type": "FREE_SHIPPING",
      "discountAmount": null,
      "minOrderAmount": 0,
      "expiresOn": "2027-01-23",
      "status": "AVAILABLE",
      "issuedAt": "2026-12-25T10:00:00+09:00",
      "usedAt": null
    },
    {
      "memberCouponId": 288,
      "name": "오픈 기념 3,000원",
      "type": "AMOUNT",
      "discountAmount": 3000,
      "minOrderAmount": 20000,
      "expiresOn": "2026-12-31",
      "status": "USED",
      "issuedAt": "2026-12-20T09:00:00+09:00",
      "usedAt": "2026-12-21T15:00:00+09:00"
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| memberCouponId | 받은 쿠폰 번호. 주문 생성의 `memberCouponId`로 보냅니다 |
| type | `AMOUNT`(정액 할인) 또는 `FREE_SHIPPING`(무료배송) |
| discountAmount | 정액 할인 금액. 무료배송이면 `null` |
| minOrderAmount | 최소 주문 금액(상품 금액 기준). 조건이 없으면 0 |
| expiresOn | 사용 마지막 날(한국 날짜). 이날 23:59까지 쓸 수 있습니다 |
| status | `AVAILABLE`(사용 가능), `USED`(사용 완료), `EXPIRED`(기간 만료), `STOPPED`(관리자가 사용 중지). 서버가 지금 시각으로 판단합니다. 쓴 쿠폰은 기간이 지나도 `USED`입니다 |
| usedAt | 결제 승인으로 쓴 시각. 쓰지 않았으면 `null` |

- 쿠폰이 없으면 `coupons`가 빈 배열입니다. 페이지를 나누지 않습니다.
- 프론트는 쿠폰함에서 `AVAILABLE`을 "사용 가능", `USED`를 "사용 완료", `EXPIRED`와 `STOPPED`를 "기간 만료"에 나눠 보여주고, `STOPPED`에는 "사용 중지"를 붙입니다.
- 프론트는 주문서에서 `AVAILABLE`이면서 상품 금액이 `minOrderAmount` 이상인 쿠폰만 고를 수 있게 합니다. 무료배송 쿠폰은 배송비가 0원이면 고를 수 없게 합니다. 화면의 할인 금액은 참고용이고, 금액은 주문 생성 응답이 정합니다.

| 상태 | code | 경우 |
| --- | --- | --- |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |

<br>

## 쿠폰 코드 등록

`POST /api/coupons/register` — 기능 CP-05

```json
{ "code": "OPEN3000" }
```

| 칸 | 설명 |
| --- | --- |
| code | 쿠폰 코드. 서버는 앞뒤 빈칸을 지우고 대소문자를 가리지 않고 찾습니다 |

응답 (201): 받은 쿠폰 하나. 칸은 "내 쿠폰 목록"의 한 항목과 같습니다.

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 코드가 비었음 |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |
| 404 | `COUPON_NOT_FOUND` | 없는 코드 |
| 409 | `COUPON_NOT_REGISTERABLE` | 쿠폰 기간(시작일~종료일)이 아니거나 사용 중지된 쿠폰 |
| 409 | `COUPON_ALREADY_REGISTERED` | 이미 받은 쿠폰 (가입 자동 지급으로 받은 경우 포함) |
| 429 | `TOO_MANY_REQUESTS` | 1분에 5회를 넘음 |

<br>

## 관리자 쿠폰 관리

`GET /api/admin/coupons` — 기능 A-10

만든 쿠폰을 최근 만든 순으로 돌려줍니다.

```json
{
  "coupons": [
    {
      "id": 7,
      "name": "가입 무료배송 쿠폰",
      "type": "FREE_SHIPPING",
      "code": null,
      "discountAmount": null,
      "minOrderAmount": 0,
      "startDate": "2026-12-25",
      "endDate": "2027-12-31",
      "validDays": 30,
      "signupAutoIssue": true,
      "stopped": false,
      "issuedCount": 12,
      "usedCount": 3,
      "createdAt": "2026-12-25T09:00:00+09:00"
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| code | 쿠폰 코드(영문 대문자·숫자). 가입 자동 지급으로만 주는 쿠폰은 `null` |
| startDate, endDate | 쿠폰 기간(한국 날짜, 양 끝 포함). 이 기간에만 코드 등록과 가입 자동 지급이 됩니다 |
| validDays | 받은 날부터 쓸 수 있는 일수(받은 날이 1일째). `null`이면 `endDate`까지 씁니다 |
| issuedCount | 회원에게 들어간 수(코드 등록 + 가입 자동 지급). 탈퇴로 지워진 쿠폰은 세지 않습니다 |
| usedCount | 결제 승인으로 쓰인 수 |

`POST /api/admin/coupons` — 쿠폰 만들기 (CP-02, CP-04)

```json
{
  "name": "가입 무료배송 쿠폰",
  "type": "FREE_SHIPPING",
  "code": null,
  "discountAmount": null,
  "minOrderAmount": 0,
  "startDate": "2026-12-25",
  "endDate": "2027-12-31",
  "validDays": 30,
  "signupAutoIssue": true
}
```

| 칸 | 규칙 |
| --- | --- |
| name | 1~50자. 손님 쿠폰함에 그대로 보입니다 |
| type | `AMOUNT` 또는 `FREE_SHIPPING` |
| code | `null` 또는 영문·숫자 4~20자. 서버는 대문자로 바꿔 저장합니다. 다른 쿠폰과 겹칠 수 없습니다 |
| discountAmount | `AMOUNT`이면 1~1,000,000(원), `FREE_SHIPPING`이면 `null` |
| minOrderAmount | 0~10,000,000(원). `AMOUNT`이면 `discountAmount`보다 커야 합니다 |
| startDate, endDate | `startDate` ≤ `endDate` |
| validDays | `null` 또는 1~365 |
| signupAutoIssue | 가입 시 자동 지급 여부. `code`가 `null`이면 반드시 `true` |

응답 (201): 만든 쿠폰. 칸은 목록의 한 항목과 같습니다.

`PATCH /api/admin/coupons/{id}` — 사용 중지·중지 풀기 (CP-10)

```json
{ "stopped": true }
```

응답 (200): 바뀐 쿠폰. 쿠폰의 다른 내용은 바꿀 수 없습니다.

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 규칙에 맞지 않음. `message`에 어느 칸인지 적습니다 |
| 404 | `COUPON_NOT_FOUND` | 없는 쿠폰 (PATCH) |
| 409 | `COUPON_CODE_TAKEN` | 이미 쓰는 코드 (POST) |

- 중지된 쿠폰은 새 등록, 가입 자동 지급, 사용이 모두 막힙니다. 이미 받은 손님의 쿠폰함에는 "사용 중지"로 남습니다.
- 쿠폰은 지우지 않습니다. 받은 손님과 주문 기록이 남아 있어서입니다.

<br>

## 미정 사항

아직 정하지 않은 것입니다. 정해지면 이 표에서 지우고 해당 항목으로 옮깁니다.

| 항목 | 내용 | 정할 쪽 |
| --- | --- | --- |
| 남은 "결제 대기" 주문 정리 | 결제까지 가지 못한 주문을 일정 시간 뒤에 지우거나 실패로 바꿀지 | 백엔드 |
| 결제창에서 취소한 경우 | 지금은 서버에 알리는 API가 없습니다. 주문은 "결제 대기"로 남습니다 | 함께 |
