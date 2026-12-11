"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";

/**
 * 옆 메뉴의 상태. null 이면 손대지 않은 상태로, 넓은 화면의 첫 화면(지붕이 있는 화면)에서만 열려 있고
 * 좁은 화면과 그 밖의 화면(상품 상세·장바구니·결제 등)에서는 닫혀 있습니다.
 * 화면 폭과 지붕([data-roof])이 있는지는 CSS 가 판단하므로 서버에서 그린 모습과 브라우저의 첫 모습이 같습니다.
 */
type MenuState = boolean | null;

const SideMenuContext = createContext<{ state: MenuState; open: () => void }>({
  state: null,
  open: () => {},
});

const isWide = () => window.matchMedia("(min-width: 64rem)").matches;

type ShopFrameProps = {
  children: ReactNode;
  /** 스토어 아래에 놓을 층 메뉴 */
  floorLinks: ReactNode;
};

/** 고객 화면의 틀. 왼쪽에 옆 메뉴를 두고, 넓은 화면에서는 메뉴 폭만큼 본문을 밉니다. */
export function ShopFrame({ children, floorLinks }: ShopFrameProps) {
  const [state, setState] = useState<MenuState>(null);

  // 넓은 화면에서 닫으면 닫힌 채로 두고, 좁은 화면에서는 원래(닫힘)로 돌립니다.
  const close = () => setState(isWide() ? false : null);
  // 좁은 화면에서는 메뉴가 화면을 덮으므로, 다른 곳으로 가면 닫습니다.
  const closeOnNarrow = () => {
    if (!isWide()) setState(null);
  };

  useEffect(() => {
    if (state !== true) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isWide()) setState(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  return (
    <SideMenuContext.Provider value={{ state, open: () => setState(true) }}>
      <div
        aria-hidden
        onClick={close}
        className={cn(
          "fixed inset-0 z-20 bg-ink/30 transition-opacity duration-300 lg:hidden",
          state === true ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        aria-label="메뉴"
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-62 flex-col overflow-y-auto border-r border-line bg-white px-6.5 pb-6.5 text-ink transition-[translate,visibility] duration-300",
          state === null &&
            "max-lg:invisible max-lg:-translate-x-full [body:not(:has([data-roof]))_&]:invisible [body:not(:has([data-roof]))_&]:-translate-x-full",
          state === false && "invisible -translate-x-full",
        )}
      >
        <div className="-mr-1.5 flex h-12 shrink-0 items-center justify-between md:h-14">
          <Link href="/" onClick={closeOnNarrow} className="font-display text-xl tracking-tight">
            {site.logoText}
          </Link>
          <button
            type="button"
            aria-label="메뉴 닫기"
            onClick={close}
            className="flex size-8 items-center justify-center"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        <nav className="mt-6 flex flex-col gap-1.5">
          <Link href="/" onClick={closeOnNarrow} className={menuTitleClass}>
            홈
          </Link>
          <MenuGroup title="스토어" defaultOpen>
            <div onClick={closeOnNarrow} className="contents">
              {floorLinks}
            </div>
          </MenuGroup>
          <MenuGroup title="안내">
            {site.policyLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={closeOnNarrow} className={subLinkClass}>
                {link.label.replace(" 안내", "")}
              </Link>
            ))}
          </MenuGroup>
        </nav>
      </aside>

      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-300",
          state === true && "lg:pl-62 lg:[--side-offset:15.5rem]",
          state === null &&
            "lg:[body:has([data-roof])_&]:pl-62 lg:[body:has([data-roof])_&]:[--side-offset:15.5rem]",
        )}
      >
        {children}
      </div>
    </SideMenuContext.Provider>
  );
}

const menuTitleClass =
  "flex w-full items-center gap-2.5 py-2 text-left text-xl font-semibold tracking-[-0.02em]";

/** 옆 메뉴의 작은 항목. 층 메뉴(FloorNav)도 같은 모양을 씁니다. */
export const subLinkClass =
  "flex items-baseline gap-2 py-1.5 text-lg font-medium text-sub transition-colors hover:text-ink";

function MenuGroup({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={menuTitleClass}
      >
        {title}
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cn("size-3 fill-current transition-transform", open && "rotate-180")}
        >
          <path d="M1 3.5h10L6 9.5z" />
        </svg>
      </button>
      {open && <div className="flex flex-col pb-4 pt-1">{children}</div>}
    </div>
  );
}

/** 옆 메뉴가 열려 있는지. 넓은 화면에서 열려 있으면 머리말의 로고를 숨기는 데 씁니다. */
export function useSideMenuState(): MenuState {
  return useContext(SideMenuContext).state;
}

/** 옆 메뉴를 여는 버튼. 메뉴가 열려 있을 때는 자리만 남기지 않고 사라집니다. */
export function MenuButton({ className }: { className?: string }) {
  const { state, open } = useContext(SideMenuContext);
  return (
    <button
      type="button"
      aria-label="메뉴 열기"
      onClick={open}
      className={cn(
        "-ml-2.5 flex size-10 shrink-0 items-center justify-center text-ink",
        state === null && "lg:[body:has([data-roof])_&]:hidden",
        state === true && "lg:hidden",
        className,
      )}
    >
      <Icon name="menu" className="size-5.5" />
    </button>
  );
}
