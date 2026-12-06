"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, adminLogin } from "@/lib/api";
import { site } from "@/config/site";

/** 로그인 뒤에 돌아갈 주소. 관리자 화면 안의 주소만 받습니다. */
function safeNext(value: string | null): string {
  return value && value.startsWith("/admin/") && !value.startsWith("//") ? value : "/admin/products";
}

/** 관리자 로그인 (A-01) */
export function AdminLoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!username.trim() || !password) {
      setError("아이디와 비밀번호를 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await adminLogin(username.trim(), password);
      router.replace(next);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "로그인하지 못했습니다. 다시 시도해 주세요.");
      setPassword("");
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <h1 className="text-lg font-semibold text-ink">
        {site.logoText} <span className="font-normal text-sub">관리자</span>
      </h1>
      <Input
        label="아이디"
        autoComplete="username"
        value={username}
        disabled={submitting}
        onChange={(event) => setUsername(event.target.value)}
      />
      <Input
        label="비밀번호"
        type="password"
        autoComplete="current-password"
        value={password}
        disabled={submitting}
        onChange={(event) => setPassword(event.target.value)}
      />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? "확인하고 있습니다" : "로그인"}
      </Button>
    </form>
  );
}
