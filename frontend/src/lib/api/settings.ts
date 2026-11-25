import { env } from "@/lib/env";
import { request } from "./client";
import { mockGetShippingSetting } from "./mock/handlers";
import type { ShippingSetting } from "./types";

/** 배송비 기준 (O-05) */
export function getShippingSetting(): Promise<ShippingSetting> {
  if (env.useMock) return mockGetShippingSetting();
  return request<ShippingSetting>("/api/settings/shipping");
}
