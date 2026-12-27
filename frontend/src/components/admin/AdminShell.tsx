"use client";

import { Menu, Package, PanelTop, ReceiptText, Settings, Tags, TicketPercent, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { site } from "@/config/site";
import { adminLogout, getAdminOrders } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAdminScope } from "./ui";

const navItems = [
  { href: "/admin/orders", label: "주문", icon: ReceiptText },
  { href: "/admin/products", label: "상품", icon: Package },
  { href: "/admin/categories", label: "카테고리", icon: Tags },
  { href: "/admin/coupons", label: "쿠폰", icon: TicketPercent },
  { href: "/admin/popup", label: "팝업", icon: PanelTop },
  { href: "/admin/settings", label: "설정", icon: Settings },
];

/** 처리할 주문 수: 결제 완료(발송 준비 전), 취소 요청, 처리 중인 반품·교환 */
function useOrderTodo(pathname: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    getAdminOrders()
      .then((data) => {
        if (cancelled) return;
        setCount((data.counts.PAID ?? 0) + (data.counts.CANCEL_REQUESTED ?? 0) + data.openReturnCount);
      })
      // 숫자는 참고용이라 불러오지 못하면 보여주지 않습니다.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // 화면을 옮길 때마다 새로 셉니다. 주문을 처리하고 나오면 숫자가 줄어듭니다.
  }, [pathname]);
  return count;
}

function Nav({ pathname, todo, onNavigate }: { pathname: string; todo: number; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5 px-2.5 py-2">
      {navItems.map((item) => {
        const current = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-md px-3 text-sm",
              current ? "bg-hover font-semibold text-ink" : "text-sub hover:bg-surface hover:text-ink",
            )}
          >
            <item.icon aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1">{item.label}</span>
            {item.href === "/admin/orders" && todo > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-todo-soft px-1.5 text-xs font-semibold text-todo">
                {todo}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Logo() {
  return (
    <span className="text-base font-semibold text-ink">
      {site.logoText} <span className="text-sm font-normal text-sub">관리자</span>
    </span>
  );
}

/** 관리자 화면 틀. 넓은 화면은 왼쪽 메뉴, 폰은 위쪽 막대의 메뉴 버튼으로 엽니다. (A-01) */
export function AdminShell({ username, children }: { username: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const todo = useOrderTodo(pathname);
  useAdminScope();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const handleLogout = async () => {
    setLeaving(true);
    try {
      await adminLogout();
    } finally {
      router.replace("/admin/login");
    }
  };

  const account = (
    <div className="flex items-center justify-between border-t border-line px-5 py-4 text-sm">
      <span className="truncate text-sub">{username}</span>
      <button
        type="button"
        onClick={handleLogout}
        disabled={leaving}
        className="shrink-0 text-ink underline underline-offset-2 hover:text-sub disabled:text-mute"
      >
        로그아웃
      </button>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-1 bg-paper">
      <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col border-r border-line bg-white lg:flex">
        <Link href="/admin/orders" className="flex h-14 items-center px-5">
          <Logo />
        </Link>
        <Nav pathname={pathname} todo={todo} />
        <div className="mt-auto">{account}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-line bg-white px-1 lg:hidden">
          <button
            type="button"
            aria-label="메뉴 열기"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="relative flex size-11 items-center justify-center text-ink"
          >
            <Menu className="size-5" />
            {todo > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-todo" />}
          </button>
          <Logo />
          <span className="size-11" />
        </header>

        {children}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="메뉴 닫기"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/30"
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-white shadow-lg">
            <div className="flex h-13 items-center justify-between pl-5 pr-1">
              <Logo />
              <button
                type="button"
                aria-label="메뉴 닫기"
                onClick={() => setOpen(false)}
                className="flex size-11 items-center justify-center text-sub"
              >
                <X className="size-4" />
              </button>
            </div>
            <Nav pathname={pathname} todo={todo} onNavigate={() => setOpen(false)} />
            <div className="mt-auto">{account}</div>
          </aside>
        </div>
      )}
    </div>
  );
}
