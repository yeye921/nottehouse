"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, login } from "@/lib/api";
import { notifyAuthChange, safeNextPath } from "@/lib/authEvents";
import { useLastLogin } from "@/lib/member";
import { RecentBadge, SocialLoginButtons } from "./SocialLoginButtons";

// 카카오·네이버에서 돌아왔을 때 주소에 붙는 오류 (docs/api.md 소셜 로그인)
const socialErrors: Record<string, string> = {
  social_canceled: "로그인을 취소했습니다.",
  social_failed: "로그인하지 못했습니다. 다시 시도해 주세요.",
  social_unavailable: "지금은 이 방법으로 로그인할 수 없습니다. 아이디로 로그인해 주세요.",
};

/** 아이디·비밀번호 로그인 (M-05). 로그인하면 주소의 next 로 돌아갑니다. */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const socialError = socialErrors[searchParams.get("error") ?? ""] ?? null;
  const lastWasId = useLastLogin() === "ID";
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!loginId.trim() || !password) {
      setError("아이디와 비밀번호를 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(loginId.trim(), password);
      notifyAuthChange();
      router.replace(next);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "로그인하지 못했습니다. 다시 시도해 주세요.");
      setSubmitting(false);
    }
  };

  const signupHref = next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <div className="flex flex-col gap-6">
      {socialError && (
        <p role="alert" className="text-sm text-danger">
          {socialError}
        </p>
      )}
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2 md:gap-2.5">
        <Input
          label="아이디"
          hideLabel
          large
          autoComplete="username"
          autoCapitalize="none"
          value={loginId}
          disabled={submitting}
          onChange={(event) => setLoginId(event.target.value)}
        />
        <Input
          label="비밀번호"
          hideLabel
          large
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
        <div className="relative mt-2">
          <Button type="submit" size="lg" fullWidth disabled={submitting} className="md:h-12">
            {submitting ? "로그인하고 있습니다" : "로그인"}
          </Button>
          {lastWasId && <RecentBadge />}
        </div>
      </form>
      <div className="-mt-1 flex items-center justify-center gap-3 text-note text-sub md:mt-0 md:gap-4 md:text-sm">
        <Link href="/id/forgot" className="hover:text-ink">
          아이디 찾기
        </Link>
        <span aria-hidden className="h-3 w-px bg-line" />
        <Link href={signupHref} className="font-medium text-ink hover:text-ink-soft">
          회원가입
        </Link>
      </div>
      {/* 쇼핑몰들처럼 아이디 로그인 아래에 간편 로그인을 둡니다. */}
      <div className="flex flex-col gap-4 pt-4 md:gap-5 md:pt-6">
        <div className="flex items-center gap-3 text-xs text-sub md:text-note">
          <span className="h-px flex-1 bg-line" />
          SNS 계정으로 간편 로그인
          <span className="h-px flex-1 bg-line" />
        </div>
        <SocialLoginButtons next={next} />
      </div>
    </div>
  );
}
