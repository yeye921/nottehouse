import type { SVGProps } from "react";
import { cn } from "@/lib/cn";

// 화면에 쓰는 선 아이콘. 다른 아이콘(Select, CurationSlider)과 같은 16 격자·1.5 굵기로 그립니다.
const paths = {
  "chevron-left": <path d="M10 3.5L5.5 8l4.5 4.5" />,
  "chevron-right": <path d="M6 3.5L10.5 8 6 12.5" />,
  "chevron-down": <path d="M3.5 6l4.5 4.5L12.5 6" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.25" />
      <path d="M10.5 3.5V3.25A1.25 1.25 0 009.25 2h-6A1.25 1.25 0 002 3.25v6a1.25 1.25 0 001.25 1.25h.25" />
    </>
  ),
  check: <path d="M3.5 8.5l3 3 6-7" />,
  user: (
    <>
      <circle cx="8" cy="5.25" r="2.75" />
      <path d="M2.75 14c.55-2.55 2.65-4.1 5.25-4.1s4.7 1.55 5.25 4.1" />
    </>
  ),
  heart: (
    <path d="M8 13.25S2 9.6 2 5.9C2 4.3 3.3 3 4.9 3c1.3 0 2.4.7 3.1 1.8C8.7 3.7 9.8 3 11.1 3 12.7 3 14 4.3 14 5.9c0 3.7-6 7.35-6 7.35z" />
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5l3 3" />
    </>
  ),
  menu: <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />,
  box: (
    <>
      <path d="M2.5 5L8 2l5.5 3v6L8 14l-5.5-3z" />
      <path d="M2.5 5L8 8l5.5-3M8 8v6" />
    </>
  ),
  card: (
    <>
      <rect x="2" y="3.75" width="12" height="8.5" rx="1" />
      <path d="M2 6.5h12M4.5 9.75h2.5" />
    </>
  ),
  truck: (
    <>
      <path d="M1.75 4h7.5v6.5h-7.5zM9.25 6.5h2.6l2.4 2.3v1.7h-5" />
      <circle cx="4.5" cy="11.75" r="1.25" />
      <circle cx="11.5" cy="11.75" r="1.25" />
    </>
  ),
  bag: (
    <>
      <path d="M3.25 5.5h9.5l-.75 8.1a1 1 0 01-1 .9H5a1 1 0 01-1-.9z" />
      <path d="M5.75 5.5V4.6a2.25 2.25 0 014.5 0v.9" />
    </>
  ),
  ticket: (
    <>
      <path d="M2 4.5h12v2a1.5 1.5 0 000 3v2H2v-2a1.5 1.5 0 000-3z" />
      <path d="M10.25 6.25v3.5" strokeDasharray="1 1.25" />
    </>
  ),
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
