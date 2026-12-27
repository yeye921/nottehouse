// docs/api.md의 요청·응답 형태입니다. 형태를 바꿀 때는 문서를 먼저 고칩니다.

export type ProductStatus = "ON_SALE" | "SOLD_OUT";

export type ProductSummary = {
  id: number;
  name: string;
  /** 판매가 */
  price: number;
  /** 할인 전 정가. 할인하지 않으면 null (P-10) */
  listPrice: number | null;
  /** 할인율(%). 서버가 계산하며, 할인하지 않으면 null */
  discountRate: number | null;
  thumbnailUrl: string;
  status: ProductStatus;
  madeToOrder: boolean;
  /** 상품이 든 카테고리 ID. 카테고리 순서대로, 없으면 빈 배열 (P-11) */
  categoryIds: number[];
};

export type ProductListResponse = {
  products: ProductSummary[];
};

/** 상품 목록 거르기 (P-11, P-12) */
export type ProductQuery = {
  category?: number;
  /** 상품명 검색어 */
  q?: string;
};

export type Category = {
  id: number;
  name: string;
};

export type CategoryListResponse = {
  categories: Category[];
};

export type ProductOption = {
  id: number;
  name: string;
  extraPrice: number;
  soldOut: boolean;
};

/** 상품 정보 고시 한 줄 (P-09) */
export type InfoNoticeItem = {
  label: string;
  value: string;
};

export type ProductDetail = {
  id: number;
  name: string;
  price: number;
  listPrice: number | null;
  discountRate: number | null;
  description: string;
  status: ProductStatus;
  madeToOrder: boolean;
  mainImages: string[];
  detailImages: string[];
  options: ProductOption[];
  /** 비어 있으면 고시 영역을 숨깁니다. */
  infoNotice: InfoNoticeItem[];
};

export type CartCheckRequestItem = {
  productId: number;
  optionId: number;
  quantity: number;
};

export type CartCheckRequest = {
  items: CartCheckRequestItem[];
};

export type CartUnavailableReason = "SOLD_OUT" | "NOT_FOUND";

export type CartCheckItem = {
  productId: number;
  optionId: number;
  quantity: number;
  productName: string;
  optionName: string;
  thumbnailUrl: string;
  unitPrice: number;
  /** 할인 상품이면 정가 + 옵션 추가금. 화면에 취소선으로만 보여줍니다. */
  listUnitPrice: number | null;
  lineAmount: number;
  madeToOrder: boolean;
  available: boolean;
  unavailableReason: CartUnavailableReason | null;
};

export type CartCheckResponse = {
  items: CartCheckItem[];
  itemsAmount: number;
  shippingFee: number;
  totalAmount: number;
};

export type ShippingSetting = {
  shippingFee: number;
  freeShippingThreshold: number;
};

export type ApiErrorBody = {
  code: string;
  message: string;
};

export type OrderItemRequest = {
  productId: number;
  optionId: number;
  quantity: number;
};

export type CreateOrderRequest = {
  /** 주문서 화면이 열릴 때 프론트가 만드는 고유 값 (PAY-04) */
  idempotencyKey: string;
  items: OrderItemRequest[];
  orderer: {
    name: string;
    /** 숫자만 */
    phone: string;
    email: string;
  };
  shipping: {
    recipientName: string;
    /** 숫자만 */
    recipientPhone: string;
    postalCode: string;
    address1: string;
    address2: string;
    memo: string;
  };
  memberCouponId: number | null;
  agreements: {
    orderConfirm: boolean;
    guestPrivacy: boolean;
  };
};

export type CreateOrderResponse = {
  orderNumber: string;
  orderName: string;
  itemsAmount: number;
  couponDiscount: number;
  shippingFee: number;
  totalAmount: number;
};

export type ConfirmPaymentRequest = {
  paymentKey: string;
  orderNumber: string;
  amount: number;
};

export type ConfirmPaymentResponse = {
  orderNumber: string;
  status: "PAID" | "CONFIRMING";
  orderName: string;
  totalAmount: number;
  paymentMethod: string | null;
  approvedAt: string | null;
  madeToOrder: boolean;
};

// 관리자 (docs/api.md 관리자 공통 ~ 사진 업로드)

export type AdminProductStatus = "ON_SALE" | "SOLD_OUT" | "HIDDEN";

export type AdminMe = {
  username: string;
};

export type AdminProductSummary = {
  id: number;
  name: string;
  price: number;
  listPrice: number | null;
  status: AdminProductStatus;
  madeToOrder: boolean;
  displayOrder: number;
  thumbnailUrl: string;
  optionCount: number;
  categoryIds: number[];
};

export type AdminProductListResponse = {
  products: AdminProductSummary[];
};

export type AdminProductOption = {
  id: number;
  name: string;
  extraPrice: number;
  soldOut: boolean;
};

export type AdminProductDetail = {
  id: number;
  name: string;
  price: number;
  listPrice: number | null;
  description: string;
  status: AdminProductStatus;
  madeToOrder: boolean;
  displayOrder: number;
  categoryIds: number[];
  mainImages: string[];
  detailImages: string[];
  options: AdminProductOption[];
  infoNotice: InfoNoticeItem[];
};

export type AdminProductRequest = {
  name: string;
  price: number;
  /** 할인하지 않으면 null (P-10) */
  listPrice: number | null;
  description: string;
  status: AdminProductStatus;
  madeToOrder: boolean;
  displayOrder: number;
  /** 카테고리 ID. 하나 이상, 여러 개 고를 수 있습니다 (P-11) */
  categoryIds: number[];
  mainImages: string[];
  detailImages: string[];
  /** 새 옵션은 id가 null */
  options: { id: number | null; name: string; extraPrice: number; soldOut: boolean }[];
  /** 보낼 때마다 통째로 바뀝니다. */
  infoNotice: InfoNoticeItem[];
};

/** 관리자 카테고리 (A-15) */
export type AdminCategory = {
  id: number;
  name: string;
  /** 숨김 상품은 세고 삭제한 상품은 세지 않습니다. */
  productCount: number;
};

export type AdminCategoryListResponse = {
  categories: AdminCategory[];
};

/** docs/api.md "첫 화면 팝업" (P-13) */
export type Popup = {
  imageUrl: string;
  /** 그림을 누르면 갈 주소. 없으면 null */
  linkUrl: string | null;
};

/** docs/api.md "관리자 팝업 관리" (A-16) */
export type AdminPopup = {
  enabled: boolean;
  imageUrl: string | null;
  linkUrl: string | null;
};

export type UploadResponse = {
  path: string;
};

export type AdminOrderStatus =
  | "PENDING"
  | "CONFIRMING"
  | "PAID"
  | "PREPARING"
  | "SHIPPED"
  | "CANCEL_REQUESTED"
  | "CANCELED"
  | "FAILED";

/** 관리자 주문 목록의 상태 탭에 나오는 상태 */
export type AdminListedOrderStatus = Exclude<AdminOrderStatus, "PENDING" | "FAILED">;

export type Courier = "CJ_LOGISTICS" | "EPOST" | "HANJIN" | "LOTTE" | "LOGEN" | "OTHER";

export type AdminOrderSummary = {
  orderNumber: string;
  status: AdminOrderStatus;
  orderedAt: string;
  ordererName: string;
  orderName: string;
  totalAmount: number;
  /** 처리 중인 반품·교환 신청. 없으면 null */
  openReturn: { type: ReturnType; status: ReturnStatus } | null;
};

export type AdminOrderListResponse = {
  orders: AdminOrderSummary[];
  page: number;
  totalPages: number;
  totalCount: number;
  counts: Record<AdminListedOrderStatus, number>;
  /** 처리 중인 반품·교환 신청이 있는 주문 수 */
  openReturnCount: number;
};

export type AdminOrderDetail = {
  orderNumber: string;
  status: AdminOrderStatus;
  orderedAt: string;
  orderName: string;
  madeToOrder: boolean;
  orderer: { name: string; phone: string; email: string };
  shipping: {
    recipientName: string;
    recipientPhone: string;
    postalCode: string;
    address1: string;
    address2: string;
    memo: string;
  };
  items: {
    orderItemId: number;
    productId: number;
    productName: string;
    optionName: string;
    unitPrice: number;
    quantity: number;
    lineAmount: number;
  }[];
  itemsAmount: number;
  couponDiscount: number;
  /** 주문에 쓴 쿠폰. 쓰지 않았으면 null */
  coupon: { name: string; type: CouponType } | null;
  shippingFee: number;
  totalAmount: number;
  payment: { method: string | null; approvedAt: string | null; paymentKey: string } | null;
  courier: Courier | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  cancelReason: CancelReason | null;
  cancelReasonDetail: string | null;
  cancelRequestedAt: string | null;
  canceledAt: string | null;
  returns: AdminReturn[];
};

export type AdminOrderUpdateRequest = {
  status?: "PAID" | "PREPARING" | "SHIPPED";
  courier?: Courier;
  trackingNumber?: string;
};

// 반품·교환 (docs/api.md 반품·교환 신청, 관리자 반품·교환 처리)

export type ReturnType = "RETURN" | "EXCHANGE";
export type ReturnReason = "CHANGED_MIND" | "DEFECTIVE" | "WRONG_ITEM" | "OTHER";
/** 접수됨, 회수 진행 중, 완료, 거절됨 */
export type ReturnStatus = "REQUESTED" | "COLLECTING" | "COMPLETED" | "REJECTED";

export type ReturnItem = {
  orderItemId: number;
  productName: string;
  optionName: string;
  quantity: number;
};

/** 고객 화면의 반품·교환 신청. 사진은 장수만 옵니다. */
export type CustomerReturn = {
  id: number;
  type: ReturnType;
  reason: ReturnReason;
  detail: string | null;
  status: ReturnStatus;
  items: ReturnItem[];
  photoCount: number;
  rejectReason: string | null;
  /** 반품이 완료되어 환불한 금액. 그 밖에는 null */
  refundAmount: number | null;
  requestedAt: string;
};

/** 관리자 화면의 반품·교환 신청. photos 는 관리자만 열 수 있는 사진 주소입니다. */
export type AdminReturn = Omit<CustomerReturn, "photoCount"> & {
  photos: string[];
  collectingAt: string | null;
  completedAt: string | null;
  rejectedAt: string | null;
};

export type ReturnRequestBody = {
  type: ReturnType;
  reason: ReturnReason;
  /** 기타와 교환은 필수, 500자까지 */
  detail?: string;
  items: { orderItemId: number; quantity: number }[];
  /** 반품·교환 사진 올리기에서 받은 값, 0~3개 */
  photoKeys: string[];
};

export type ReturnPhotoResponse = {
  photoKey: string;
};

// 비회원 주문 조회·취소 신청 (docs/api.md 주문 조회, 취소 신청)

export type CancelReason = "CHANGED_MIND" | "WRONG_OPTION" | "WRONG_SHIPPING_INFO" | "OTHER";

/** 고객에게 보이는 주문 상태 */
export type CustomerOrderStatus = "PAID" | "PREPARING" | "SHIPPED" | "CANCEL_REQUESTED" | "CANCELED";

/** 내 주문 목록의 한 줄 (docs/api.md 내 주문 목록) */
export type MemberOrderSummary = {
  orderNumber: string;
  status: CustomerOrderStatus;
  orderedAt: string;
  orderName: string;
  totalAmount: number;
  /** 첫 번째 주문 상품의 대표 사진. 없으면 null */
  thumbnailUrl: string | null;
};

export type MemberOrderListResponse = {
  orders: MemberOrderSummary[];
};

export type OrderLookupRequest = {
  orderNumber: string;
  /** 주문자 휴대폰 번호, 숫자만 */
  phone: string;
};

export type OrderLookupResponse = {
  orderNumber: string;
  status: CustomerOrderStatus;
  orderedAt: string;
  orderName: string;
  madeToOrder: boolean;
  items: {
    orderItemId: number;
    productId: number;
    productName: string;
    optionName: string;
    unitPrice: number;
    quantity: number;
    lineAmount: number;
    /** 그 상품의 지금 대표 사진. 없거나 상품이 지워졌으면 null */
    thumbnailUrl: string | null;
    /** 더 반품·교환 신청할 수 있는 수량. 발송 완료가 아니면 0 */
    returnableQuantity: number;
  }[];
  itemsAmount: number;
  couponDiscount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string | null;
  shipping: {
    recipientName: string;
    /** 가운데를 가린 번호 (010-****-5678) */
    recipientPhone: string;
    postalCode: string;
    address1: string;
    address2: string;
    memo: string;
  };
  courier: Courier | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  cancelReason: CancelReason | null;
  /** 사유가 "기타"일 때 고객이 직접 쓴 사유 */
  cancelReasonDetail: string | null;
  cancelRequestedAt: string | null;
  cancelable: boolean;
  /** 지금 반품·교환을 신청할 수 있는지 (PAY-11) */
  returnable: boolean;
  /** 반품·교환 신청. 먼저 신청한 것부터 */
  returns: CustomerReturn[];
};

/** 회원 로그인 상태 (docs/api.md 회원 로그인) */
/** 소셜 회원은 아이디가 없고, 이름 칸에 카카오·네이버 닉네임이 들어갑니다(없으면 null). */
export type MemberMe = {
  loginId: string | null;
  name: string | null;
};

/** 가입한 방법 (M-11) */
export type MemberProvider = "ID" | "KAKAO" | "NAVER";

/** 로그인 상태 확인 응답. 주문서를 미리 채우는 데 씁니다. (O-04) 소셜 회원은 연락처가 비어 있습니다. */
export type MemberProfile = MemberMe & {
  phone: string | null;
  email: string | null;
  provider: MemberProvider;
};

export type SocialProvider = "kakao" | "naver";

/** 소셜로 처음 온 사람의 가입 대기 정보 (M-10) */
export type SocialPending = {
  provider: Exclude<MemberProvider, "ID">;
  nickname: string | null;
  /** 가입을 마친 뒤 돌아갈 경로 */
  next: string;
};

export type Agreements = { terms: boolean; privacy: boolean; age14: boolean };

export type CheckIdResponse = {
  available: boolean;
};

/** 아이디 찾기 결과. 앞 2자와 마지막 1자만 보입니다. (docs/api.md 아이디 찾기, M-06) */
export type FindIdResponse = {
  maskedLoginId: string;
};

/** 회원 가입 요청 (docs/api.md 회원 가입, M-01~M-04) */
export type SignupRequest = {
  loginId: string;
  password: string;
  name: string;
  /** 숫자만 (예: 01012345678) */
  phone: string;
  email: string;
  agreements: {
    terms: boolean;
    privacy: boolean;
    age14: boolean;
  };
};

// 쿠폰 (docs/api.md 내 쿠폰 목록 ~ 관리자 쿠폰 관리)

export type CouponType = "AMOUNT" | "FREE_SHIPPING";

export type MyCouponStatus = "AVAILABLE" | "USED" | "EXPIRED" | "STOPPED";

export type MyCoupon = {
  memberCouponId: number;
  name: string;
  type: CouponType;
  /** 정액 할인 금액. 무료배송 쿠폰은 null */
  discountAmount: number | null;
  minOrderAmount: number;
  /** 사용 기간 마지막 날 (한국 날짜, YYYY-MM-DD) */
  expiresOn: string;
  status: MyCouponStatus;
  issuedAt: string;
  usedAt: string | null;
};

export type MyCouponListResponse = { coupons: MyCoupon[] };

export type AdminCoupon = {
  id: number;
  name: string;
  type: CouponType;
  /** 가입 자동 지급으로만 주는 쿠폰은 null */
  code: string | null;
  discountAmount: number | null;
  minOrderAmount: number;
  startDate: string;
  endDate: string;
  /** 받은 날부터 쓸 수 있는 일수. null 이면 endDate 까지 */
  validDays: number | null;
  signupAutoIssue: boolean;
  stopped: boolean;
  issuedCount: number;
  usedCount: number;
  createdAt: string;
};

export type AdminCouponListResponse = { coupons: AdminCoupon[] };

export type AdminCouponRequest = {
  name: string;
  type: CouponType;
  code: string | null;
  discountAmount: number | null;
  minOrderAmount: number;
  startDate: string;
  endDate: string;
  validDays: number | null;
  signupAutoIssue: boolean;
};
