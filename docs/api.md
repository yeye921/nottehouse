# API 약속

프론트와 백엔드가 함께 지키는 요청·응답 형태입니다. 형태를 바꿔야 하면 코드보다 이 문서를 먼저 고칩니다.

이 문서에는 지금 개발 중인 API만 적습니다. 새 화면을 만들 때마다 해당 API를 추가합니다. 전체 목록은 `docs/spec.md`의 API 목록을 봅니다.

## 공통 규칙

- 모든 주소는 `/api`로 시작합니다.
- 요청과 응답은 JSON입니다. 이름은 camelCase로 씁니다.
- 금액은 원 단위 정수입니다. (예: `19000`)
- 시각은 ISO 8601 문자열입니다. (예: `2026-12-11T14:30:00+09:00`)
- 이미지 주소는 `/images/...`로 시작하는 경로입니다. 프론트가 앞에 이미지 서버 주소를 붙입니다.
- 숨김 상품은 어떤 응답에도 나오지 않습니다.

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

`message`는 고객에게 그대로 보여줄 수 있는 한국어 문장입니다.

## 상품 목록

`GET /api/products` — 기능 P-01, P-04

판매 중과 품절 상품을 노출 순서대로 돌려줍니다.

```json
{
  "products": [
    {
      "id": 1,
      "name": "클리커 A",
      "price": 19000,
      "thumbnailUrl": "/images/products/1/main-1.jpg",
      "status": "ON_SALE",
      "madeToOrder": false
    },
    {
      "id": 2,
      "name": "클리커 B",
      "price": 21000,
      "thumbnailUrl": "/images/products/2/main-1.jpg",
      "status": "SOLD_OUT",
      "madeToOrder": true
    }
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| status | `ON_SALE`(판매 중) 또는 `SOLD_OUT`(품절) |
| madeToOrder | 주문 후 제작 상품이면 `true` |

## 상품 상세

`GET /api/products/{id}` — 기능 P-02, P-03, P-04, P-05

```json
{
  "id": 1,
  "name": "클리커 A",
  "price": 19000,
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
  ]
}
```

| 칸 | 설명 |
| --- | --- |
| mainImages | 상단에 넘겨 보는 대표 사진, 순서대로 |
| detailImages | 설명 아래에 세로로 이어 붙이는 상세 이미지 |
| options | 스위치 옵션. 반드시 하나를 골라야 담기·구매 가능 |
| extraPrice | 옵션 추가금. 0이면 표시하지 않음 |
| soldOut | 옵션 품절이면 `true`, 선택할 수 없음 |

없는 상품이거나 숨김 상품이면 404 `PRODUCT_NOT_FOUND`로 응답합니다.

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
| unitPrice | 상품 가격 + 옵션 추가금 |
| lineAmount | unitPrice × quantity |
| available | 지금 살 수 있으면 `true` |
| unavailableReason | `SOLD_OUT`(품절) 또는 `NOT_FOUND`(삭제·숨김), 살 수 있으면 `null` |
| itemsAmount | 살 수 있는 항목만 더한 상품 금액 |
| shippingFee | itemsAmount가 무료배송 기준 이상이면 0 |
| totalAmount | itemsAmount + shippingFee |

수량은 1~10만 허용합니다. 벗어나면 400 `INVALID_QUANTITY`로 응답합니다.

## 배송비 기준

`GET /api/settings/shipping` — 기능 O-05

```json
{
  "shippingFee": 3000,
  "freeShippingThreshold": 50000
}
```

상품 상세나 장바구니에서 "5만 원 이상 무료배송" 안내를 보여줄 때 씁니다.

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
| idempotencyKey | 주문서 화면이 열릴 때 프론트가 만드는 고유 값(UUID). 같은 값으로 다시 요청하면 새 주문을 만들지 않고 처음 만든 주문을 그대로 돌려줍니다. 결제창을 닫거나 결제에 실패한 뒤 다시 시도할 때는 프론트가 새 값을 만듭니다. |
| items | 장바구니 확인과 같은 형태. 수량은 1~10 |
| orderer | 주문자 이름, 휴대폰, 이메일. 모두 필수 |
| phone, recipientPhone | 숫자만 (예: `01012345678`) |
| shipping | 받는 사람 이름, 휴대폰, 우편번호, 기본 주소, 상세 주소, 배송 메모. `address2`와 `memo`는 비워도 됩니다(빈 문자열) |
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
| couponDiscount | 쿠폰 할인 금액. 없으면 0 |
| shippingFee | 쿠폰 적용 전 상품 금액으로 판단한 배송비 |
| totalAmount | itemsAmount − couponDiscount + shippingFee. 결제위젯에 넘길 금액 |

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 필수 값이 비었거나 형식이 틀림. `message`에 어느 칸인지 적습니다 |
| 400 | `INVALID_QUANTITY` | 수량이 1~10을 벗어남 |
| 400 | `AGREEMENT_REQUIRED` | 필수 동의가 빠짐 |
| 401 | `LOGIN_REQUIRED` | 비회원이 쿠폰을 쓰려 함 |
| 409 | `ITEM_UNAVAILABLE` | 품절이거나 판매가 끝난 상품이 들어 있음 |
| 409 | `COUPON_NOT_USABLE` | 쿠폰이 내 것이 아니거나, 이미 썼거나, 기간·최소 주문 금액·사용 중지 조건에 걸림 |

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
- 토스에 승인을 요청했지만 응답을 받지 못하면 주문을 "확인 중"으로 두고 `status: "CONFIRMING"`으로 응답합니다. 화면은 "결제 확인 중"을 보여주고 몇 초 뒤 같은 요청을 다시 보냅니다. 서버는 그때 토스 결제 조회로 결과를 확정해 `PAID` 또는 오류로 응답합니다.

오류

| 상태 | code | 경우 |
| --- | --- | --- |
| 400 | `AMOUNT_MISMATCH` | 전달받은 금액이 주문 금액과 다름 |
| 404 | `ORDER_NOT_FOUND` | 주문번호가 없음 |
| 409 | `ORDER_NOT_PAYABLE` | "결제 대기"가 아닌 주문 (이미 실패했거나 다른 결제 키로 처리됨) |
| 409 | `ITEM_UNAVAILABLE` | 승인 직전에 품절로 바뀜 |
| 409 | `COUPON_NOT_USABLE` | 승인 직전에 쿠폰을 쓸 수 없게 됨 |
| 409 | `PAYMENT_FAILED` | 토스가 승인을 거절함. 주문은 "결제 실패"가 되고, `message`에 사유를 적습니다 |

오류가 나면 화면은 `message`를 보여주고 주문서로 돌아가게 합니다. 다시 시도할 때는 새 주문을 만듭니다.
