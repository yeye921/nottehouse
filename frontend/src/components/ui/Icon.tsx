import type { SVGProps } from "react";
import { cn } from "@/lib/cn";

// 화면에 쓰는 선 아이콘. 다른 아이콘(Select, CurationSlider)과 같은 16 격자·1.5 굵기로 그립니다.
const paths = {
  "chevron-left": <path d="M10 3.5L5.5 8l4.5 4.5" />,
  "chevron-right": <path d="M6 3.5L10.5 8 6 12.5" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.25" />
      <path d="M10.5 3.5V3.25A1.25 1.25 0 009.25 2h-6A1.25 1.25 0 002 3.25v6a1.25 1.25 0 001.25 1.25h.25" />
    </>
  ),
  check: <path d="M3.5 8.5l3 3 6-7" />,
} as const;

export type IconName = keyof typeof paths;

type IconProps = SVGProps<SVGSVGElement> & { name: IconName };

export function Icon({ name, className, ...props }: IconProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
