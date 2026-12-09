import { env } from "@/lib/env";
import { request } from "./client";
import { mockCheckId, mockGetMe, mockLogin, mockLogout, mockSignup } from "./mock/auth";
import type { CheckIdResponse, MemberMe, MemberProfile, SignupRequest } from "./types";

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

export function logout(): Promise<void> {
  if (env.useMock) return mockLogout();
  return request<void>("/api/auth/logout", { method: "POST" });
}

/** 로그인 상태. 로그인하지 않았으면 401 LOGIN_REQUIRED 로 실패합니다. */
export function getMe(): Promise<MemberProfile> {
  if (env.useMock) return mockGetMe();
  return request<MemberProfile>("/api/auth/me");
}
