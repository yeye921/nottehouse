"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getAdminMe } from "@/lib/api";
import { AdminHeader } from "./AdminHeader";

type State = { status: "loading" } | { status: "ready"; username: string } | { status: "error" };

/** 로그인한 관리자만 안쪽 화면을 봅니다. 로그인하지 않았으면 관리자 로그인 화면으로 보냅니다. (A-01) */
export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getAdminMe()
      .then((me) => {
        if (!cancelled) setState({ status: "ready", username: me.username });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // 403은 쇼핑몰 회원으로 로그인한 상태입니다. 관리자로 다시 로그인하게 보냅니다.
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
        } else {
          setState({ status: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [router, pathname, attempt]);

  if (state.status === "error") {
    return (
      <StateMessage
        title="관리자 화면을 불러오지 못했습니다."
        description="서버가 켜져 있는지 확인한 뒤 다시 시도해 주세요."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  if (state.status === "loading") {
    return (
      <p role="status" className="py-20 text-center text-sm text-sub">
        확인하고 있습니다.
      </p>
    );
  }

  return (
    <>
      <AdminHeader username={state.username} />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
