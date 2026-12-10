"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, findLoginId } from "@/lib/api";

/** 아이디 찾기 (M-06). 이름·이메일이 맞으면 일부를 가린 아이디를 바로 보여줍니다. */
export function FindIdForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [maskedLoginId, setMaskedLoginId] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!name.trim() || !email.trim()) {
      setError("이름과 이메일을 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await findLoginId(name.trim(), email.trim());
      setMaskedLoginId(result.maskedLoginId);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "아이디를 찾지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  if (maskedLoginId) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 rounded-md bg-surface px-4 py-8">
          <p className="text-sm text-sub">가입하신 아이디</p>
          <p className="text-xl font-semibold tracking-wide text-ink">{maskedLoginId}</p>
        </div>
        <p className="text-center text-xs text-sub">개인정보 보호를 위해 아이디 일부를 가려서 보여드립니다.</p>
        <ButtonLink href="/login" size="lg" fullWidth>
          로그인하기
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-sub">가입할 때 입력한 이름과 이메일을 입력해 주세요.</p>
        <Input
          label="이름"
          autoComplete="name"
          value={name}
          disabled={submitting}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label="이메일"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          value={email}
          disabled={submitting}
          onChange={(event) => setEmail(event.target.value)}
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? "찾고 있습니다" : "아이디 찾기"}
        </Button>
      </form>
      {/* 소셜 회원은 이름·이메일을 받지 않아 여기서 찾을 수 없습니다. (M-06) */}
      <p className="rounded-md bg-surface px-4 py-3 text-sm text-sub">
        카카오·네이버로 가입하셨다면 해당 버튼으로 로그인해 주세요.
      </p>
    </div>
  );
}
