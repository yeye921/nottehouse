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
  body?: unknown;
};

/** `/api/...` 경로를 불러 JSON 응답을 돌려줍니다. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body } = options;

  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      // 로그인 세션 쿠키를 함께 보냅니다.
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    throw new ApiError(
      response.status,
      errorBody?.code ?? "UNKNOWN",
      errorBody?.message ?? FALLBACK_MESSAGE,
    );
  }

  return (await response.json()) as T;
}
