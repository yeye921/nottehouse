import { env } from "@/lib/env";
import type { ApiErrorBody } from "./types";

const FALLBACK_MESSAGE = "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";

/** 서버가 성공이 아닌 응답을 주었거나 서버에 닿지 못했을 때 던집니다. */
export class ApiError extends Error {
  constructor(
    /** HTTP 상태 코드. 서버에 닿지 못했으면 0 */
    readonly status: number,
    /** docs/api.md의 오류 코드 (예: PRODUCT_NOT_FOUND) */
    readonly code: string,
    /** 고객에게 그대로 보여줄 수 있는 한국어 문장 */
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON으로 보낼 본문 */
  body?: unknown;
  /** 파일을 보낼 때 쓰는 본문. body와 함께 쓰지 않습니다. */
  formData?: FormData;
};

/** 브라우저는 화면과 같은 주소의 /api 를, Next 서버는 백엔드 주소를 직접 부릅니다. */
function baseUrl(): string {
  return typeof window === "undefined" ? env.serverApiBaseUrl : "";
}

const NETWORK_ERROR_MESSAGE = "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.";
const CSRF_COOKIE = "XSRF-TOKEN";

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const found = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return found ? decodeURIComponent(found.slice(prefix.length)) : null;
}

/**
 * 관리자 쓰기 요청에 담을 CSRF 토큰. 쿠키가 아직 없으면 서버에서 먼저 받습니다. (docs/api.md 관리자 공통)
 */
async function csrfToken(): Promise<string> {
  const existing = readCookie(CSRF_COOKIE);
  if (existing) return existing;
  try {
    await fetch(`${baseUrl()}/api/admin/csrf`, { credentials: "include" });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", NETWORK_ERROR_MESSAGE);
  }
  return readCookie(CSRF_COOKIE) ?? "";
}

/** `/api/...` 경로를 불러 JSON 응답을 돌려줍니다. 본문이 없는 응답(204)이면 undefined를 돌려줍니다. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, formData } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && path.startsWith("/api/admin/")) {
    headers["X-XSRF-TOKEN"] = await csrfToken();
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method,
      headers,
      body: formData ?? (body === undefined ? undefined : JSON.stringify(body)),
      // 로그인 세션 쿠키를 함께 보냅니다.
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    throw new ApiError(
      response.status,
      errorBody?.code ?? "UNKNOWN",
      errorBody?.message ?? FALLBACK_MESSAGE,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
