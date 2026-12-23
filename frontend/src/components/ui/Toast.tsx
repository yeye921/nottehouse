"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type ToastMessage = { id: number; text: string; action?: { label: string; href: string } };

// 어느 화면에서든 showToast 를 부르면 고객 화면 공통 틀의 <Toaster /> 가 띄웁니다.
const listeners = new Set<(message: ToastMessage) => void>();
let nextId = 1;

export function showToast(text: string, action?: ToastMessage["action"]) {
  const message = { id: nextId++, text, action };
  listeners.forEach((listener) => listener(message));
}

const VISIBLE_MS = 2500;

/**
 * 화면 아래에 잠깐 떴다가 사라지는 알림. 아래 고정 버튼 위에 뜹니다.
 * 관리자 화면처럼 아래에 저장 버튼이 붙어 있는 곳은 placement="top"으로 위에 띄웁니다.
 */
export function Toaster({ placement = "bottom" }: { placement?: "bottom" | "top" }) {
  const [message, setMessage] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const listener = (next: ToastMessage) => setMessage(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed left-(--side-offset) right-0 z-40 flex justify-center px-4",
        placement === "top" ? "top-18" : "bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-8",
      )}
    >
      {message && (
        <div
          key={message.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-4 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg"
        >
          <span>{message.text}</span>
          {message.action && (
            <Link href={message.action.href} className="shrink-0 font-semibold underline underline-offset-2">
              {message.action.label}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
