"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, completeSocialSignup, getSocialPending, type SocialPending } from "@/lib/api";
import { notifyAuthChange, safeNextPath } from "@/lib/authEvents";
import { providerLabel } from "@/lib/member";

type State =
  | { status: "loading" }
  | { status: "ready"; pending: SocialPending }
  | { status: "expired" }
  | { status: "error" };

const policyLink = "text-point underline underline-offset-2";

/** 카카오·네이버로 처음 온 사람의 약관 동의 (M-10). 아이디·비밀번호는 만들지 않습니다. */
export function SocialSignupForm() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [age14, setAge14] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const allAgreed = terms && privacy && age14;

  useEffect(() => {
    let cancelled = false;
    getSocialPending()
      .then((pending) => {
        if (!cancelled) setState({ status: "ready", pending });
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setState(caught instanceof ApiError && caught.status === 404 ? { status: "expired" } : { status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const setAll = (checked: boolean) => {
    setTerms(checked);
    setPrivacy(checked);
    setAge14(checked);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || state.status !== "ready") return;
    if (!allAgreed) {
      setError("필수 동의 항목에 동의해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await completeSocialSignup({ terms, privacy, age14 });
      notifyAuthChange();
      router.replace(safeNextPath(state.pending.next));
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        setState({ status: "expired" });
      } else {
        setError(caught instanceof ApiError ? caught.message : "가입하지 못했습니다. 다시 시도해 주세요.");
      }
      setSubmitting(false);
    }
  };

  if (state.status === "loading") {
    return (
      <p role="status" className="py-16 text-center text-sm text-sub">
        가입 정보를 확인하고 있습니다.
      </p>
    );
  }

  if (state.status === "expired") {
    return (
      <StateMessage
        title="가입 시간이 지났습니다."
        description="처음부터 다시 로그인해 주세요."
        action={<ButtonLink href="/login">로그인으로</ButtonLink>}
      />
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="가입 정보를 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  const label = providerLabel[state.pending.provider];

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <p className="text-sm text-sub">
        {state.pending.nickname ? `${state.pending.nickname}님, ` : ""}
        {label} 계정으로 가입합니다. 약관에 동의하면 가입이 끝납니다.
      </p>

      <fieldset className="flex flex-col gap-3 rounded-md border border-line p-4">
        <legend className="sr-only">약관 동의</legend>
        <Checkbox
          label={<span className="font-medium">전체 동의</span>}
          checked={allAgreed}
          disabled={submitting}
          onChange={(event) => setAll(event.target.checked)}
        />
        <div className="border-t border-line" />
        <Checkbox
          label={
            <>
              [필수]{" "}
              <Link href="/terms" target="_blank" className={policyLink}>
                이용약관
              </Link>{" "}
              동의
            </>
          }
          checked={terms}
          disabled={submitting}
          onChange={(event) => {
            setTerms(event.target.checked);
            setError(null);
          }}
        />
        <Checkbox
          label={
            <>
              [필수]{" "}
              <Link href="/privacy" target="_blank" className={policyLink}>
                개인정보 수집·이용
              </Link>{" "}
              동의
            </>
          }
          checked={privacy}
          disabled={submitting}
          onChange={(event) => {
            setPrivacy(event.target.checked);
            setError(null);
          }}
        />
        <Checkbox
          label="[필수] 만 14세 이상입니다"
          checked={age14}
          disabled={submitting}
          onChange={(event) => {
            setAge14(event.target.checked);
            setError(null);
          }}
        />
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? "가입하고 있습니다" : "동의하고 가입하기"}
      </Button>
    </form>
  );
}
