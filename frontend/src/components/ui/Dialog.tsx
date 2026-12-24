"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";

type DialogMessage = { id: number; text: string; action?: { label: string; href: string } };

// 어느 화면에서든 showDialog 를 부르면 고객 화면 공통 틀의 <DialogHost /> 가 띄웁니다.
const listeners = new Set<(message: DialogMessage) => void>();
let nextId = 1;

/** 화면 가운데에 확인 창을 띄웁니다. action 을 주면 "취소"와 그 버튼을, 없으면 "확인" 하나를 둡니다. */
export function showDialog(text: string, action?: DialogMessage["action"]) {
  const message = { id: nextId++, text, action };
  listeners.forEach((listener) => listener(message));
}

export function DialogHost() {
  const [message, setMessage] = useState<DialogMessage | null>(null);
  const firstButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const listener = (next: DialogMessage) => setMessage(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    firstButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMessage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [message]);

  if (!message) return null;

  const close = () => setMessage(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div aria-hidden onClick={close} className="popup-in absolute inset-0 bg-ink/40" />
      <div
        key={message.id}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`dialog-${message.id}`}
        className="popup-in relative w-full max-w-80 rounded-lg bg-white px-5 pt-7 pb-5 text-center shadow-lg"
      >
        <p id={`dialog-${message.id}`} className="text-base text-ink">
          {message.text}
        </p>
        <div className="mt-6 flex gap-2">
          {message.action ? (
            <>
              <Button ref={firstButton} variant="secondary" fullWidth onClick={close}>
                취소
              </Button>
              <ButtonLink href={message.action.href} fullWidth onClick={close}>
                {message.action.label}
              </ButtonLink>
            </>
          ) : (
            <Button ref={firstButton} fullWidth onClick={close}>
              확인
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
