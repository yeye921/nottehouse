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
