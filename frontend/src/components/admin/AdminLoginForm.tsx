"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/shadcn/button";
import { Card } from "@/components/shadcn/card";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { ApiError, adminLogin } from "@/lib/api";
import { site } from "@/config/site";
import { useAdminScope } from "./ui";

/** 로그인 뒤에 돌아갈 주소. 관리자 화면 안의 주소만 받습니다. */
function safeNext(value: string | null): string {
  return value && value.startsWith("/admin/") && !value.startsWith("//") ? value : "/admin/orders";
}

/** 관리자 로그인 (A-01) */
export function AdminLoginForm() {
  const router = useRouter();
  useAdminScope();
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
    <Card className="gap-0 px-6 py-8 shadow-xs sm:px-8">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <h1 className="mb-1 text-lg font-semibold text-ink">
          {site.logoText} <span className="font-normal text-sub">관리자</span>
        </h1>
        <div className="grid gap-2">
          <Label htmlFor="admin-username">아이디</Label>
          <Input
            id="admin-username"
            autoComplete="username"
            value={username}
            disabled={submitting}
            className="bg-white"
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="admin-password">비밀번호</Label>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            disabled={submitting}
            className="bg-white"
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-alert-soft px-3 py-2.5 text-sm text-alert">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={submitting} className="mt-1 w-full">
          {submitting ? "확인하고 있습니다" : "로그인"}
        </Button>
      </form>
    </Card>
  );
}
