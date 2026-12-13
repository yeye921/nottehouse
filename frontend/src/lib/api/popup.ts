import { env } from "@/lib/env";
import { request } from "./client";
import { mockGetPopup } from "./mock/handlers";
import type { Popup } from "./types";

/** 첫 화면 팝업 (P-13). 꺼져 있으면 null */
export async function getPopup(): Promise<Popup | null> {
  if (env.useMock) return mockGetPopup();
  return (await request<Popup | undefined>("/api/popup")) ?? null;
}
