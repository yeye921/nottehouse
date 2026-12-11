import { env } from "@/lib/env";
import { request } from "./client";
import {
  mockCheckId,
  mockCompleteSocialSignup,
  mockFindId,
  mockGetMe,
  mockGetSocialPending,
  mockLogin,
  mockLogout,
  mockSignup,
  mockWithdraw,
} from "./mock/auth";
import type {
  Agreements,
  CheckIdResponse,
  FindIdResponse,
  MemberMe,
  MemberProfile,
  SignupRequest,
  SocialPending,
  SocialProvider,
} from "./types";

/** 아이디 중복 확인. 결과는 안내용이고, 가입할 때 서버가 다시 확인합니다. (M-02) */
export function checkLoginId(loginId: string): Promise<CheckIdResponse> {
  if (env.useMock) return mockCheckId(loginId);
  return request<CheckIdResponse>(`/api/auth/check-id?loginId=${encodeURIComponent(loginId)}`);
}

/** 아이디 가입. 성공하면 바로 로그인 상태가 됩니다. (M-01) */
export function signup(body: SignupRequest): Promise<MemberMe> {
  if (env.useMock) return mockSignup(body);
  return request<MemberMe>("/api/auth/signup", { method: "POST", body });
}

/** 아이디·비밀번호 로그인 (M-05) */
export function login(loginId: string, password: string): Promise<MemberMe> {
  if (env.useMock) return mockLogin(loginId, password);
  return request<MemberMe>("/api/auth/login", { method: "POST", body: { loginId, password } });
}

/** 아이디 찾기. 일치하는 회원이 없으면 404 MEMBER_NOT_FOUND 로 실패합니다. (M-06) */
export function findLoginId(name: string, email: string): Promise<FindIdResponse> {
  if (env.useMock) return mockFindId(name, email);
  return request<FindIdResponse>("/api/auth/id/forgot", { method: "POST", body: { name, email } });
}

export function logout(): Promise<void> {
  if (env.useMock) return mockLogout();
  return request<void>("/api/auth/logout", { method: "POST" });
}

/**
 * 회원 탈퇴. 아이디 회원은 비밀번호를 보내고, 카카오·네이버 회원은 보내지 않습니다.
 * 성공하면 로그인도 함께 풀립니다. (M-13)
 */
export function withdraw(password?: string): Promise<void> {
  if (env.useMock) return mockWithdraw(password);
  return request<void>("/api/members/me", {
    method: "DELETE",
    body: password === undefined ? undefined : { password },
  });
}

/** 로그인 상태. 로그인하지 않았으면 401 LOGIN_REQUIRED 로 실패합니다. */
export function getMe(): Promise<MemberProfile> {
  if (env.useMock) return mockGetMe();
  return request<MemberProfile>("/api/auth/me");
}

/**
 * 카카오·네이버 로그인을 시작하는 주소. fetch 하지 않고 이 주소로 화면을 옮깁니다. (M-08, M-09)
 * 가짜 데이터에서는 카카오·네이버를 거치지 않고 바로 가입 동의 화면으로 갑니다.
 */
export function socialLoginUrl(provider: SocialProvider, next: string): string {
  const query = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  if (env.useMock) return `/signup/social${query}`;
  return `/api/auth/oauth/${provider}${query}`;
}

/** 가입 대기 정보. 없거나 10분이 지났으면 404 SOCIAL_SIGNUP_EXPIRED 로 실패합니다. (M-10) */
export function getSocialPending(): Promise<SocialPending> {
  if (env.useMock) return mockGetSocialPending();
  return request<SocialPending>("/api/auth/oauth/pending");
}

/** 소셜 가입 마무리. 성공하면 바로 로그인 상태가 됩니다. (M-10) */
export function completeSocialSignup(agreements: Agreements): Promise<MemberMe> {
  if (env.useMock) return mockCompleteSocialSignup(agreements);
  return request<MemberMe>("/api/auth/oauth/complete", { method: "POST", body: { agreements } });
}
