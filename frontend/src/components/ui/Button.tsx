import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary";
/**
 * lg: 화면의 주요 동작(주문하기, 장바구니 담기) · md: 기본 · sm: 목록 안의 작은 동작
 * field: 입력칸 옆에 나란히 두는 버튼(중복 확인, 주소 검색). 입력칸과 같은 44px입니다. (docs/design.md)
 */
type Size = "sm" | "md" | "lg" | "field";

type StyleProps = {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
};

const base =
  "inline-flex items-center justify-center whitespace-nowrap rounded-md transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point " +
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface disabled:text-mute";

const variants: Record<Variant, string> = {
  primary: "border border-ink bg-ink text-white hover:border-ink-soft hover:bg-ink-soft",
  secondary: "border border-control bg-white text-ink hover:border-ink",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-note font-medium",
  md: "h-10 px-4 text-sm font-medium",
  lg: "h-11 px-5 text-sm font-semibold",
  field: "h-11 px-4 text-sm font-medium",
};

function buttonClass({ variant = "primary", size = "md", fullWidth }: StyleProps) {
  return cn(base, variants[variant], sizes[size], fullWidth && "w-full");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleProps;

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleProps;

/** 버튼 모양의 링크. 화면 이동에 씁니다. */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(buttonClass({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}
