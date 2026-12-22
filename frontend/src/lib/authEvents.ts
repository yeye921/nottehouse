// 로그인·로그아웃이 일어나면 헤더처럼 로그인 상태를 보여주는 곳이 다시 확인하도록 알립니다.
const EVENT = "nottehouse:auth-change";

export function notifyAuthChange() {
  window.dispatchEvent(new Event(EVENT));
}

export function onAuthChange(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** 로그인 뒤 돌아갈 주소. 다른 사이트로 보내지 않게 이 사이트 안의 경로만 받습니다. */
export function safeNextPath(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
