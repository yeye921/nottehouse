"use client";

import { useSyncExternalStore } from "react";
import { getMe, type MemberMe } from "@/lib/api";
import { onAuthChange } from "@/lib/authEvents";
import { saveLastLogin } from "@/lib/member";

// 머리말과 옆 메뉴가 함께 쓰므로 로그인 상태를 한 번만 확인해 나눠 씁니다.
let me: MemberMe | null | undefined;
let stopAuthListener: (() => void) | null = null;
const listeners = new Set<() => void>();

function load() {
  getMe()
    .then((profile) => {
      me = profile;
      // 소셜 로그인은 카카오·네이버를 거쳐 돌아오므로, 로그인 상태를 확인할 때 최근 방법을 저장합니다. (M-11)
      saveLastLogin(profile.provider);
    })
    .catch(() => {
      me = null;
    })
    .finally(() => listeners.forEach((listener) => listener()));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    load();
    stopAuthListener = onAuthChange(load);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopAuthListener?.();
      stopAuthListener = null;
    }
  };
}

/** 로그인한 회원. 확인 중이면 undefined, 로그인하지 않았으면 null 입니다. */
export function useMe(): MemberMe | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => me,
    () => undefined,
  );
}
