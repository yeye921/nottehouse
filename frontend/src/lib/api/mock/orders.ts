import { ApiError } from "../client";
import type {
  ConfirmPaymentRequest,
  ConfirmPaymentResponse,
  CreateOrderRequest,
  CreateOrderResponse,
} from "../types";
import { mockProducts, mockShippingSetting } from "./data";

// 주문 생성·결제 승인을 흉내 냅니다. (docs/api.md)
// 결제창을 다녀오면 화면이 새로 열리므로, 만든 주문을 브라우저 탭 저장소에 둡니다.

type MockOrder = CreateOrderResponse & {
  idempotencyKey: string;
  madeToOrder: boolean;
  paymentKey: string | null;
  approvedAt: string | null;
};

const STORAGE_KEY = "notteroom.mock.orders";

function loadOrders(): MockOrder[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MockOrder[]) : [];
  } catch {
    return [];
  }
}

function saveOrders(orders: MockOrder[]) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // 저장소를 쓸 수 없으면 결제 승인 단계에서 주문을 찾지 못합니다. 가짜 데이터에서만 생기는 한계입니다.
  }
}

function createOrderNumber(): string {
  const now = new Date();
  const date = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()]
    .map((value) => String(value).padStart(2, "0"))
    .join("");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let random = "";
  for (let index = 0; index < 8; index += 1) {
    random += chars[Math.floor(Math.random() * chars.length)];
  }
  return `NR${date}${random}`;
}

const isBlank = (value: string) => value.trim() === "";
const isPhone = (value: string) => /^\d{9,11}$/.test(value);

export async function mockCreateOrder(request: CreateOrderRequest): Promise<CreateOrderResponse> {
  const orders = loadOrders();
  const existing = orders.find((order) => order.idempotencyKey === request.idempotencyKey);
  if (existing) return toResponse(existing);

  const { orderer, shipping, agreements } = request;
  if (
    request.items.length === 0 ||
    isBlank(orderer.name) ||
    !isPhone(orderer.phone) ||
    isBlank(orderer.email) ||
    isBlank(shipping.recipientName) ||
    !isPhone(shipping.recipientPhone) ||
    isBlank(shipping.postalCode) ||
    isBlank(shipping.address1)
  ) {
    throw new ApiError(400, "INVALID_REQUEST", "입력하신 내용을 다시 확인해 주세요.");
  }
  if (!agreements.orderConfirm || !agreements.guestPrivacy) {
    throw new ApiError(400, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
  }
  if (request.memberCouponId !== null) {
    throw new ApiError(401, "LOGIN_REQUIRED", "쿠폰은 로그인 후 사용할 수 있습니다.");
  }

  let itemsAmount = 0;
  let madeToOrder = false;
  let firstName = "";
  for (const item of request.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
      throw new ApiError(400, "INVALID_QUANTITY", "수량은 1~10개까지 주문할 수 있습니다.");
    }
    const product = mockProducts.find((candidate) => candidate.id === item.productId);
    const option = product?.options.find((candidate) => candidate.id === item.optionId);
    if (!product || !option || product.status === "SOLD_OUT" || option.soldOut) {
      throw new ApiError(
        409,
        "ITEM_UNAVAILABLE",
        "품절이거나 판매가 종료된 상품이 있습니다. 장바구니를 확인해 주세요.",
      );
    }
    itemsAmount += (product.price + option.extraPrice) * item.quantity;
    madeToOrder ||= product.madeToOrder;
    firstName ||= product.name;
  }

  const shippingFee =
    itemsAmount >= mockShippingSetting.freeShippingThreshold ? 0 : mockShippingSetting.shippingFee;
  const order: MockOrder = {
    idempotencyKey: request.idempotencyKey,
    orderNumber: createOrderNumber(),
    orderName:
      request.items.length === 1 ? firstName : `${firstName} 외 ${request.items.length - 1}건`,
    itemsAmount,
    couponDiscount: 0,
    shippingFee,
    totalAmount: itemsAmount + shippingFee,
    madeToOrder,
    paymentKey: null,
    approvedAt: null,
  };
  saveOrders([...orders, order]);
  return toResponse(order);
}

function toResponse(order: MockOrder): CreateOrderResponse {
  return {
    orderNumber: order.orderNumber,
    orderName: order.orderName,
    itemsAmount: order.itemsAmount,
    couponDiscount: order.couponDiscount,
    shippingFee: order.shippingFee,
    totalAmount: order.totalAmount,
  };
}

// 실제 승인은 백엔드가 토스에 요청합니다. 여기서는 금액 대조와 중복 승인 차단만 흉내 냅니다.
export async function mockConfirmPayment(
  request: ConfirmPaymentRequest,
): Promise<ConfirmPaymentResponse> {
  const orders = loadOrders();
  const order = orders.find((candidate) => candidate.orderNumber === request.orderNumber);
  if (!order) {
    throw new ApiError(404, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다.");
  }
  if (order.totalAmount !== request.amount) {
    throw new ApiError(400, "AMOUNT_MISMATCH", "결제 금액이 주문 금액과 달라 승인하지 않았습니다.");
  }
  if (order.paymentKey !== null && order.paymentKey !== request.paymentKey) {
    throw new ApiError(409, "ORDER_NOT_PAYABLE", "이미 처리된 주문입니다.");
  }

  if (order.paymentKey === null) {
    order.paymentKey = request.paymentKey;
    order.approvedAt = new Date().toISOString();
    saveOrders(orders);
  }
  return {
    orderNumber: order.orderNumber,
    status: "PAID",
    orderName: order.orderName,
    totalAmount: order.totalAmount,
    paymentMethod: "카드",
    approvedAt: order.approvedAt,
    madeToOrder: order.madeToOrder,
  };
}
