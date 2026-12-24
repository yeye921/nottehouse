import { ApiError } from "../client";
import type { Agreements, CheckIdResponse, FindIdResponse, MemberMe, MemberProfile, SignupRequest, SocialPending } from "../types";

// 회원 가입·로그인을 흉내 냅니다. (docs/api.md 회원 가입·회원 로그인)
// 새로고침해도 로그인이 유지되도록 가입한 회원과 로그인 상태를 브라우저 저장소에 둡니다.

type MockMember = { loginId: string; name: string; password: string; email: string; phone: string };

// 소셜 가입을 흉내 낸 회원. 가짜 데이터에서는 한 명만 둡니다.
const SOCIAL_KEY = "nottehouse.mock.social";
const SOCIAL_SESSION = "@kakao";

const MEMBERS_KEY = "nottehouse.mock.members";
const SESSION_KEY = "nottehouse.mock.session";
const LOGIN_ID = /^[a-z][a-z0-9]{3,15}$/;
const RESERVED_PARTS = ["admin", "nottehouse"];
const RESERVED_IDS = ["root", "manager", "master", "system", "operator", "support", "help", "staff", "official", "webmaster"];

// 가짜 데이터로 바로 로그인해 볼 수 있는 회원
const SAMPLE: MockMember = {
  loginId: "test1234",
  name: "테스트",
  password: "password1",
  email: "test@example.com",
  phone: "01012345678",
};

function loadMembers(): MockMember[] {
  try {
    const raw = window.localStorage.getItem(MEMBERS_KEY);
    return raw ? (JSON.parse(raw) as MockMember[]) : [SAMPLE];
  } catch {
    return [SAMPLE];
  }
}

function saveMembers(members: MockMember[]) {
  window.localStorage.setItem(MEMBERS_KEY, JSON.stringify(members));
}

function startSession(member: MockMember): MemberMe {
  window.localStorage.setItem(SESSION_KEY, member.loginId);
  return { loginId: member.loginId, name: member.name };
}

function assertLoginId(loginId: string) {
  const reserved = RESERVED_IDS.includes(loginId) || RESERVED_PARTS.some((part) => loginId.includes(part));
  if (!LOGIN_ID.test(loginId) || reserved) {
    throw new ApiError(400, "LOGIN_ID_INVALID", "아이디는 영문 소문자로 시작하는 영문 소문자·숫자 4~16자로 입력해 주세요.");
  }
}

export async function mockCheckId(loginId: string): Promise<CheckIdResponse> {
  if (!LOGIN_ID.test(loginId)) assertLoginId(loginId);
  const reserved = RESERVED_IDS.includes(loginId) || RESERVED_PARTS.some((part) => loginId.includes(part));
  return { available: !reserved && !loadMembers().some((member) => member.loginId === loginId) };
}

export async function mockSignup(body: SignupRequest): Promise<MemberMe> {
  assertLoginId(body.loginId);
  const { terms, privacy, age14 } = body.agreements;
  if (!terms || !privacy || !age14) {
    throw new ApiError(400, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
  }
  const members = loadMembers();
  const email = body.email.trim().toLowerCase();
  if (members.some((member) => member.loginId === body.loginId)) {
    throw new ApiError(409, "LOGIN_ID_TAKEN", "이미 사용 중인 아이디입니다.");
  }
  if (members.some((member) => member.email === email)) {
    throw new ApiError(409, "EMAIL_TAKEN", "이미 가입한 이메일입니다.");
  }
  const member: MockMember = {
    loginId: body.loginId,
    name: body.name.trim(),
    password: body.password,
    email,
    phone: body.phone,
  };
  saveMembers([...members, member]);
  return startSession(member);
}

export async function mockLogin(loginId: string, password: string): Promise<MemberMe> {
  const member = loadMembers().find((item) => item.loginId === loginId.trim().toLowerCase());
  if (!member || member.password !== password) {
    throw new ApiError(401, "LOGIN_FAILED", "아이디 또는 비밀번호가 맞지 않습니다.");
  }
  return startSession(member);
}

export async function mockFindId(name: string, email: string): Promise<FindIdResponse> {
  const member = loadMembers().find(
    (item) => item.email === email.trim().toLowerCase() && item.name === name.trim(),
  );
  if (!member) throw new ApiError(404, "MEMBER_NOT_FOUND", "일치하는 회원 정보가 없습니다.");
  const id = member.loginId;
  return { maskedLoginId: id.slice(0, 2) + "*".repeat(id.length - 3) + id.slice(-1) };
}

export async function mockLogout(): Promise<void> {
  window.localStorage.removeItem(SESSION_KEY);
}

/** 가짜 데이터의 로그인 회원 열쇠. 로그인하지 않았으면 401 LOGIN_REQUIRED 로 실패합니다. */
export function mockSessionKey(): string {
  const loginId = window.localStorage.getItem(SESSION_KEY);
  const social = loginId === SOCIAL_SESSION && window.localStorage.getItem(SOCIAL_KEY);
  if (!social && !loadMembers().some((item) => item.loginId === loginId)) {
    throw new ApiError(401, "LOGIN_REQUIRED", "로그인이 필요합니다.");
  }
  return loginId as string;
}

export async function mockWithdraw(password?: string): Promise<void> {
  const loginId = window.localStorage.getItem(SESSION_KEY);
  // 탈퇴하면 찜 목록도 지웁니다. (M-13, M-14)
  if (loginId) window.localStorage.removeItem(`nottehouse.mock.wishlist.${loginId}`);
  // 쿠폰함도 지웁니다. 가짜 데이터에서는 쓴 쿠폰도 함께 지웁니다.
  if (loginId) window.localStorage.removeItem(`nottehouse.mock.coupons.${loginId}`);
  if (loginId === SOCIAL_SESSION && window.localStorage.getItem(SOCIAL_KEY)) {
    window.localStorage.removeItem(SOCIAL_KEY);
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }
  const members = loadMembers();
  const member = members.find((item) => item.loginId === loginId);
  if (!member) throw new ApiError(401, "LOGIN_REQUIRED", "로그인이 필요합니다.");
  if (!password) throw new ApiError(400, "PASSWORD_REQUIRED", "비밀번호를 입력해 주세요.");
  if (member.password !== password) throw new ApiError(401, "PASSWORD_MISMATCH", "비밀번호가 맞지 않습니다.");
  saveMembers(members.filter((item) => item !== member));
  window.localStorage.removeItem(SESSION_KEY);
}

export async function mockGetMe(): Promise<MemberProfile> {
  const loginId = window.localStorage.getItem(SESSION_KEY);
  if (loginId === SOCIAL_SESSION && window.localStorage.getItem(SOCIAL_KEY)) {
    return { loginId: null, name: "예원", phone: null, email: null, provider: "KAKAO" };
  }
  const member = loadMembers().find((item) => item.loginId === loginId);
  if (!member) throw new ApiError(401, "LOGIN_REQUIRED", "로그인이 필요합니다.");
  // 전화번호 칸이 생기기 전에 저장된 가짜 회원에는 없을 수 있습니다.
  return { loginId: member.loginId, name: member.name, phone: member.phone ?? null, email: member.email, provider: "ID" };
}

export async function mockGetSocialPending(): Promise<SocialPending> {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  return { provider: "KAKAO", nickname: "예원", next };
}

export async function mockCompleteSocialSignup(agreements: Agreements): Promise<MemberMe> {
  if (!agreements.terms || !agreements.privacy || !agreements.age14) {
    throw new ApiError(400, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
  }
  window.localStorage.setItem(SOCIAL_KEY, "1");
  window.localStorage.setItem(SESSION_KEY, SOCIAL_SESSION);
  return { loginId: null, name: "예원" };
}
