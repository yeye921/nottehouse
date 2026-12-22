import { useSyncExternalStore } from "react";
import type { MemberMe, MemberProvider } from "@/lib/api";

export const providerLabel: Record<MemberProvider, string> = {
  ID: "아이디",
  KAKAO: "카카오",
  NAVER: "네이버",
};

/** 화면에 부를 이름. 소셜 회원은 닉네임이고, 닉네임도 없으면 가입한 방법으로 부릅니다. */
export function memberDisplayName(me: MemberMe & { provider: MemberProvider }): string {
  return me.name || `${providerLabel[me.provider]} 회원`;
}

// 최근 로그인한 방법은 이 브라우저에만 저장합니다. (M-11)
const LAST_LOGIN_KEY = "nottehouse.lastLogin";

export function saveLastLogin(provider: MemberProvider) {
  try {
    window.localStorage.setItem(LAST_LOGIN_KEY, provider);
  } catch {
    // 저장소를 막아 둔 브라우저에서는 표시만 빠집니다.
  }
}

export function readLastLogin(): MemberProvider | null {
  try {
    const value = window.localStorage.getItem(LAST_LOGIN_KEY);
    return value === "ID" || value === "KAKAO" || value === "NAVER" ? value : null;
  } catch {
    return null;
  }
}

function subscribeLastLogin(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** 최근 로그인한 방법. 저장소는 브라우저에만 있어 서버에서 그릴 때는 null 입니다. */
export function useLastLogin(): MemberProvider | null {
  return useSyncExternalStore(subscribeLastLogin, readLastLogin, () => null);
}
