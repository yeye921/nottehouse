import { ApiError } from "../client";
import type {
  CancelReason,
  ConfirmPaymentRequest,
  ConfirmPaymentResponse,
  CreateOrderRequest,
  CreateOrderResponse,
  CustomerOrderStatus,
  CustomerReturn,
  MemberOrderListResponse,
  OrderLookupRequest,
  OrderLookupResponse,
  ReturnPhotoResponse,
  ReturnRequestBody,
} from "../types";
import { mockGetMe } from "./auth";
import { mockApplyCoupon, mockUseCoupon } from "./coupons";
import { mockProducts, mockShippingSetting } from "./data";

// 주문 생성·결제 승인을 흉내 냅니다. (docs/api.md)
// 결제창을 다녀오면 화면이 새로 열리므로, 만든 주문을 브라우저 탭 저장소에 둡니다.

type MockOrder = CreateOrderResponse & {
  idempotencyKey: string;
  madeToOrder: boolean;
  paymentKey: string | null;
  approvedAt: string | null;
  // 주문 조회용. 이 칸들이 생기기 전에 저장된 주문에는 없을 수 있습니다.
  status?: "PENDING" | CustomerOrderStatus;
  createdAt?: string;
  ordererPhone?: string;
  /** 로그인한 채로 주문했으면 그 회원의 아이디 */
  memberLoginId?: string | null;
  shipping?: CreateOrderRequest["shipping"];
  items?: OrderLookupResponse["items"];
  cancelReason?: CancelReason | null;
  cancelReasonDetail?: string | null;
  cancelRequestedAt?: string | null;
  returns?: CustomerReturn[];
  memberCouponId?: number | null;
};

const STORAGE_KEY = "nottehouse.mock.orders";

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
  // 회원은 개인정보 동의를 받지 않습니다. (O-08)
  const memberLoginId = await mockGetMe().then(memberKey, () => null);
  const member = memberLoginId !== null;
  if (!agreements.orderConfirm || (!member && !agreements.guestPrivacy)) {
    throw new ApiError(400, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
  }
  if (request.memberCouponId !== null && !member) {
    throw new ApiError(401, "LOGIN_REQUIRED", "쿠폰은 로그인 후 사용할 수 있습니다.");
  }

  let itemsAmount = 0;
  let madeToOrder = false;
  let firstName = "";
  const items: OrderLookupResponse["items"] = [];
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
    const unitPrice = product.price + option.extraPrice;
    items.push({
      orderItemId: items.length + 1,
      productId: product.id,
      productName: product.name,
      optionName: option.name,
      unitPrice,
      quantity: item.quantity,
      lineAmount: unitPrice * item.quantity,
      thumbnailUrl: product.mainImages[0] ?? null,
      returnableQuantity: 0,
    });
    itemsAmount += unitPrice * item.quantity;
    madeToOrder ||= product.madeToOrder;
    firstName ||= product.name;
  }

  const shippingFee =
    itemsAmount >= mockShippingSetting.freeShippingThreshold ? 0 : mockShippingSetting.shippingFee;
  const couponDiscount =
    request.memberCouponId === null ? 0 : mockApplyCoupon(request.memberCouponId, itemsAmount, shippingFee);
  const order: MockOrder = {
    idempotencyKey: request.idempotencyKey,
    orderNumber: createOrderNumber(),
    orderName:
      request.items.length === 1 ? firstName : `${firstName} 외 ${request.items.length - 1}건`,
    itemsAmount,
    couponDiscount,
    memberCouponId: request.memberCouponId,
    shippingFee,
    totalAmount: itemsAmount - couponDiscount + shippingFee,
    madeToOrder,
    paymentKey: null,
    approvedAt: null,
    status: "PENDING",
    createdAt: new Date().toISOString(),
    ordererPhone: orderer.phone,
    memberLoginId,
    shipping,
    items,
    cancelReason: null,
    cancelRequestedAt: null,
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
    order.status = "PAID";
    saveOrders(orders);
    if (order.memberCouponId) mockUseCoupon(order.memberCouponId);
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

function maskPhone(digits: string): string {
  if (digits.length < 10) return "***";
  return `${digits.slice(0, 3)}-${"*".repeat(digits.length - 7)}-${digits.slice(-4)}`;
}

/** 주문번호·휴대폰이 맞고 결제가 끝난 주문만 찾습니다. 어느 쪽이 틀렸는지는 알려주지 않습니다. */
function findOwned(orders: MockOrder[], orderNumber: string, phone: string): MockOrder {
  const digits = phone.replace(/\D/g, "");
  if (!orderNumber.trim() || !digits) {
    throw new ApiError(400, "INVALID_REQUEST", "주문번호와 휴대폰 번호를 입력해 주세요.");
  }
  const order = orders.find((candidate) => candidate.orderNumber === orderNumber.trim().toUpperCase());
  if (!order || !order.status || order.status === "PENDING" || order.ordererPhone !== digits) {
    throw new ApiError(404, "ORDER_NOT_FOUND", "주문번호와 휴대폰 번호를 확인해 주세요.");
  }
  return order;
}

/** 주문 상품 번호 → 더 신청할 수 있는 수량. 거절된 신청의 수량은 다시 셉니다. */
function returnableQuantities(order: MockOrder): Map<number, number> {
  const left = new Map<number, number>();
  const shipped = order.status === "SHIPPED";
  (order.items ?? []).forEach((item, index) => left.set(item.orderItemId ?? index + 1, shipped ? item.quantity : 0));
  if (!shipped) return left;
  for (const request of order.returns ?? []) {
    if (request.status === "REJECTED") continue;
    for (const item of request.items) {
      const current = left.get(item.orderItemId);
      if (current !== undefined) left.set(item.orderItemId, Math.max(0, current - item.quantity));
    }
  }
  return left;
}

function toLookupResponse(order: MockOrder): OrderLookupResponse {
  const status = order.status as CustomerOrderStatus;
  const shipping = order.shipping!;
  const returns = order.returns ?? [];
  const left = returnableQuantities(order);
  const open = returns.some((request) => request.status === "REQUESTED" || request.status === "COLLECTING");
  return {
    orderNumber: order.orderNumber,
    status,
    orderedAt: order.createdAt!,
    orderName: order.orderName,
    madeToOrder: order.madeToOrder,
    // 사진 칸이 생기기 전에 저장된 주문도 있어서 상품 정보에서 다시 채웁니다.
    items: (order.items ?? []).map((item, index) => ({
      ...item,
      orderItemId: item.orderItemId ?? index + 1,
      thumbnailUrl: mockProducts.find((product) => product.id === item.productId)?.mainImages[0] ?? null,
      returnableQuantity: left.get(item.orderItemId ?? index + 1) ?? 0,
    })),
    itemsAmount: order.itemsAmount,
    couponDiscount: order.couponDiscount,
    shippingFee: order.shippingFee,
    totalAmount: order.totalAmount,
    paymentMethod: "카드",
    shipping: { ...shipping, recipientPhone: maskPhone(shipping.recipientPhone) },
    courier: null,
    trackingNumber: null,
    shippedAt: null,
    cancelReason: order.cancelReason ?? null,
    cancelReasonDetail: order.cancelReasonDetail ?? null,
    cancelRequestedAt: order.cancelRequestedAt ?? null,
    cancelable: status === "PAID" || status === "PREPARING",
    returnable: status === "SHIPPED" && !open && [...left.values()].some((quantity) => quantity > 0),
    returns,
  };
}

export async function mockLookupOrder(request: OrderLookupRequest): Promise<OrderLookupResponse> {
  return toLookupResponse(findOwned(loadOrders(), request.orderNumber, request.phone));
}

const isVisible = (order: MockOrder) => Boolean(order.status) && order.status !== "PENDING";

// 가짜 주문이 어느 회원 것인지 표시하는 값. 소셜 회원은 아이디가 없어 가입 방법으로 구분합니다.
function memberKey(me: { loginId: string | null; provider: string }): string {
  return me.loginId ?? `@${me.provider}`;
}

async function currentLoginId(): Promise<string> {
  return mockGetMe().then(
    memberKey,
    () => {
      throw new ApiError(401, "LOGIN_REQUIRED", "로그인이 필요합니다.");
    },
  );
}

/** 로그인한 회원이 그 회원으로 주문한, 결제가 끝난 주문 */
function findMemberOrder(orders: MockOrder[], loginId: string, orderNumber: string): MockOrder | undefined {
  return orders.find(
    (order) =>
      order.orderNumber === orderNumber.trim().toUpperCase() && order.memberLoginId === loginId && isVisible(order),
  );
}

export async function mockGetMyOrders(): Promise<MemberOrderListResponse> {
  const loginId = await currentLoginId();
  const orders = loadOrders()
    .filter((order) => order.memberLoginId === loginId && isVisible(order))
    .reverse();
  return {
    orders: orders.map((order) => {
      const product = mockProducts.find((candidate) => candidate.id === order.items?.[0]?.productId);
      return {
        orderNumber: order.orderNumber,
        status: order.status as CustomerOrderStatus,
        orderedAt: order.createdAt!,
        orderName: order.orderName,
        totalAmount: order.totalAmount,
        thumbnailUrl: product?.mainImages[0] ?? null,
      };
    }),
  };
}

export async function mockGetMyOrder(orderNumber: string): Promise<OrderLookupResponse> {
  const order = findMemberOrder(loadOrders(), await currentLoginId(), orderNumber);
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다.");
  return toLookupResponse(order);
}

export async function mockRequestCancel(
  orderNumber: string,
  phone: string | undefined,
  reason: CancelReason,
  reasonDetail?: string,
): Promise<OrderLookupResponse> {
  const orders = loadOrders();
  // 로그인한 회원의 자기 주문이면 휴대폰 번호를 보지 않습니다.
  const loginId = await mockGetMe().then(
    (me) => me.loginId,
    () => null,
  );
  const order =
    (loginId && findMemberOrder(orders, loginId, orderNumber)) || findOwned(orders, orderNumber, phone ?? "");
  const detail = reason === "OTHER" ? (reasonDetail ?? "").trim() : null;
  if (detail !== null && (detail.length === 0 || detail.length > 100)) {
    throw new ApiError(400, "INVALID_REQUEST", "기타 사유를 100자 안에서 입력해 주세요.");
  }
  if (order.status === "CANCEL_REQUESTED") return toLookupResponse(order);
  if (order.status !== "PAID" && order.status !== "PREPARING") {
    throw new ApiError(
      409,
      "ORDER_NOT_CANCELABLE",
      "이미 발송되었거나 취소된 주문이라 취소를 신청할 수 없습니다. 발송된 주문은 반품·교환을 신청해 주세요.",
    );
  }
  order.status = "CANCEL_REQUESTED";
  order.cancelReason = reason;
  order.cancelReasonDetail = detail;
  order.cancelRequestedAt = new Date().toISOString();
  saveOrders(orders);
  return toLookupResponse(order);
}

/** 로그인한 회원의 자기 주문이면 휴대폰 번호를 보지 않습니다. 그 밖에는 번호가 맞아야 합니다. */
async function findForCustomer(orders: MockOrder[], orderNumber: string, phone: string | undefined) {
  const loginId = await mockGetMe().then(memberKey, () => null);
  return (loginId && findMemberOrder(orders, loginId, orderNumber)) || findOwned(orders, orderNumber, phone ?? "");
}

function requireShipped(order: MockOrder) {
  if (order.status !== "SHIPPED") {
    throw new ApiError(409, "ORDER_NOT_RETURNABLE", "발송 완료된 주문만 반품·교환을 신청할 수 있습니다.");
  }
}

// 가짜 데이터에서는 사진을 저장하지 않고 위치만 만들어 돌려줍니다.
export async function mockUploadReturnPhoto(
  orderNumber: string,
  phone: string | undefined,
  file: File,
): Promise<ReturnPhotoResponse> {
  requireShipped(await findForCustomer(loadOrders(), orderNumber, phone));
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new ApiError(400, "INVALID_IMAGE", "JPG, PNG, WebP 사진만 올릴 수 있습니다.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new ApiError(400, "FILE_TOO_LARGE", "사진은 한 장에 5MB까지 올릴 수 있습니다.");
  }
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return { photoKey: `${now.getFullYear()}/${month}/${crypto.randomUUID()}.jpg` };
}

export async function mockRequestReturn(
  orderNumber: string,
  phone: string | undefined,
  body: ReturnRequestBody,
): Promise<OrderLookupResponse> {
  const orders = loadOrders();
  const order = await findForCustomer(orders, orderNumber, phone);
  const invalid = (message: string) => new ApiError(400, "INVALID_REQUEST", message);
  const detail = (body.detail ?? "").trim();
  if (detail.length > 500) throw invalid("설명은 500자까지 쓸 수 있습니다.");
  if (!detail && body.reason === "OTHER") throw invalid("기타 사유를 설명에 적어 주세요.");
  if (!detail && body.type === "EXCHANGE") throw invalid("어떤 옵션으로 바꿀지 설명에 적어 주세요.");
  if (body.photoKeys.length > 3) throw invalid("사진은 3장까지 붙일 수 있습니다.");
  if (body.items.length === 0) throw invalid("돌려보낼 상품을 골라 주세요.");
  requireShipped(order);
  const returns = order.returns ?? [];
  if (returns.some((request) => request.status === "REQUESTED" || request.status === "COLLECTING")) {
    throw new ApiError(409, "RETURN_IN_PROGRESS", "처리 중인 반품·교환 신청이 있습니다. 처리가 끝난 뒤에 다시 신청해 주세요.");
  }
  const left = returnableQuantities(order);
  const items = body.items.map(({ orderItemId, quantity }) => {
    const index = (order.items ?? []).findIndex((item, i) => (item.orderItemId ?? i + 1) === orderItemId);
    const available = left.get(orderItemId);
    if (index < 0 || available === undefined) throw invalid("이 주문의 상품이 아닙니다.");
    if (quantity < 1 || quantity > available) {
      throw invalid("신청할 수 있는 수량을 넘었습니다. 새로고침해서 다시 확인해 주세요.");
    }
    const item = order.items![index];
    return { orderItemId, productName: item.productName, optionName: item.optionName, quantity };
  });
  order.returns = [
    ...returns,
    {
      id: returns.length + 1,
      type: body.type,
      reason: body.reason,
      detail: detail || null,
      status: "REQUESTED",
      items,
      photoCount: body.photoKeys.length,
      rejectReason: null,
      refundAmount: null,
      requestedAt: new Date().toISOString(),
    },
  ];
  saveOrders(orders);
  return toLookupResponse(order);
}
