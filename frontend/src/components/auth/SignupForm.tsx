"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { ApiError, checkLoginId, signup } from "@/lib/api";
import { cn } from "@/lib/cn";
import { notifyAuthChange, safeNextPath } from "@/lib/authEvents";

// 화면에서 먼저 안내하는 규칙. 최종 확인은 서버가 합니다. (docs/api.md 회원 가입)
const LOGIN_ID = /^[a-z][a-z0-9]{3,15}$/;
const MOBILE_PHONE = /^01\d{8,9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGIN_ID_RULE = "영문 소문자로 시작하는 영문 소문자·숫자 4~16자";

type Field = "loginId" | "password" | "passwordConfirm" | "name" | "phone" | "email" | "agreements";
type Errors = Partial<Record<Field, string>>;
/** 아이디 중복 확인 결과. 확인한 아이디가 바뀌면 다시 확인해야 합니다. */
type IdCheck = { loginId: string; available: boolean } | null;

const digitsOnly = (value: string) => value.replace(/\D/g, "");

const policyLink = "text-point underline underline-offset-2";
const loginIdToneClass = { error: "text-danger", ok: "text-point", hint: "text-sub" } as const;

/** 아이디 가입 (M-01~M-04). 가입하면 바로 로그인되고 주소의 next 로 돌아갑니다. */
export function SignupForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [age14, setAge14] = useState(false);
  const [idCheck, setIdCheck] = useState<IdCheck>(null);
  const [checkingId, setCheckingId] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const allAgreed = terms && privacy && age14;
  const idChecked = idCheck !== null && idCheck.loginId === loginId;

  const setAll = (checked: boolean) => {
    setTerms(checked);
    setPrivacy(checked);
    setAge14(checked);
  };

  const handleCheckId = async () => {
    if (checkingId) return;
    if (!LOGIN_ID.test(loginId)) {
      setErrors((prev) => ({ ...prev, loginId: `아이디는 ${LOGIN_ID_RULE}로 입력해 주세요.` }));
      return;
    }
    setCheckingId(true);
    setErrors((prev) => ({ ...prev, loginId: undefined }));
    try {
      const { available } = await checkLoginId(loginId);
      setIdCheck({ loginId, available });
    } catch (caught) {
      setErrors((prev) => ({
        ...prev,
        loginId: caught instanceof ApiError ? caught.message : "확인하지 못했습니다. 다시 시도해 주세요.",
      }));
    } finally {
      setCheckingId(false);
    }
  };

  const validate = (): Errors => {
    const found: Errors = {};
    if (!LOGIN_ID.test(loginId)) found.loginId = `아이디는 ${LOGIN_ID_RULE}로 입력해 주세요.`;
    else if (!idChecked) found.loginId = "아이디 중복 확인을 해 주세요.";
    else if (!idCheck?.available) found.loginId = "이미 사용 중이거나 쓸 수 없는 아이디입니다.";
    if (password.length < 8 || password.length > 64) found.password = "비밀번호는 8~64자로 입력해 주세요.";
    if (passwordConfirm !== password) found.passwordConfirm = "비밀번호가 서로 다릅니다.";
    if (!name.trim()) found.name = "이름을 입력해 주세요.";
    if (!MOBILE_PHONE.test(digitsOnly(phone))) found.phone = "휴대폰 번호를 확인해 주세요.";
    if (!EMAIL.test(email.trim())) found.email = "이메일 주소를 확인해 주세요.";
    if (!allAgreed) found.agreements = "필수 동의 항목에 동의해 주세요.";
    return found;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await signup({
        loginId,
        password,
        name: name.trim(),
        phone: digitsOnly(phone),
        email: email.trim(),
        agreements: { terms, privacy, age14 },
      });
      notifyAuthChange();
      router.replace(next);
      router.refresh();
    } catch (caught) {
      setSubmitting(false);
      if (!(caught instanceof ApiError)) {
        setFormError("가입하지 못했습니다. 다시 시도해 주세요.");
        return;
      }
      // 서버가 알려준 칸 옆에 문구를 보여줍니다.
      if (caught.code === "LOGIN_ID_TAKEN" || caught.code === "LOGIN_ID_INVALID") {
        setIdCheck(null);
        setErrors({ loginId: caught.message });
      } else if (caught.code === "EMAIL_TAKEN") {
        setErrors({ email: caught.message });
      } else if (caught.code === "AGREEMENT_REQUIRED") {
        setErrors({ agreements: caught.message });
      } else {
        setFormError(caught.message);
      }
    }
  };

  // 아이디 칸 아래 문구: 오류 → 확인 결과 → 규칙 안내 순서로 하나만 보여줍니다.
  const loginIdTone: "error" | "ok" | "hint" = errors.loginId
    ? "error"
    : idChecked
      ? idCheck?.available
        ? "ok"
        : "error"
      : "hint";
  const loginIdMessage =
    errors.loginId ??
    (idChecked
      ? idCheck?.available
        ? "사용할 수 있는 아이디입니다."
        : "이미 사용 중이거나 쓸 수 없는 아이디입니다."
      : LOGIN_ID_RULE);

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-8">
      <Group title="계정 정보">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-end gap-2">
            {/* 입력칸이 기본 최소 폭보다 줄어들어야 좁은 화면에서 버튼이 밀려나지 않습니다. */}
            <div className="min-w-0 flex-1">
              <Input
                label="아이디"
                autoComplete="username"
                autoCapitalize="none"
                maxLength={16}
                value={loginId}
                disabled={submitting}
                aria-invalid={loginIdTone === "error" ? true : undefined}
                aria-describedby="signup-login-id-message"
                onChange={(event) => setLoginId(event.target.value.toLowerCase())}
              />
            </div>
            <Button
              variant="secondary"
              size="field"
              className="shrink-0"
              disabled={submitting || checkingId}
              onClick={handleCheckId}
            >
              {checkingId ? "확인 중" : "중복 확인"}
            </Button>
          </div>
          <p id="signup-login-id-message" className={cn("text-xs", loginIdToneClass[loginIdTone])}>
            {loginIdMessage}
          </p>
        </div>
        <Input
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          value={password}
          disabled={submitting}
          error={errors.password}
          hint="8자 이상"
          onChange={(event) => setPassword(event.target.value)}
        />
        <Input
          label="비밀번호 확인"
          type="password"
          autoComplete="new-password"
          value={passwordConfirm}
          disabled={submitting}
          error={errors.passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
        />
      </Group>
      <Group title="내 정보">
        <Input
          label="이름"
          autoComplete="name"
          maxLength={50}
          value={name}
          disabled={submitting}
          error={errors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label="휴대폰 번호"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="01012345678"
          value={phone}
          disabled={submitting}
          error={errors.phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <Input
          label="이메일"
          type="email"
          autoComplete="email"
          maxLength={100}
          value={email}
          disabled={submitting}
          error={errors.email}
          hint="아이디 찾기와 비밀번호 재설정에 씁니다."
          onChange={(event) => setEmail(event.target.value)}
        />
      </Group>

      <Group title="약관 동의">
        <div className="flex flex-col gap-3 rounded-lg border border-line p-4">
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
            onChange={(event) => setTerms(event.target.checked)}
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
            onChange={(event) => setPrivacy(event.target.checked)}
          />
          <Checkbox
            label="[필수] 만 14세 이상입니다"
            checked={age14}
            disabled={submitting}
            error={errors.agreements}
            onChange={(event) => setAge14(event.target.checked)}
          />
        </div>
      </Group>

      <div className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? "가입하고 있습니다" : "가입하기"}
        </Button>
      </div>
    </form>
  );
}

/** 가입 입력칸 묶음. 긴 입력란을 성격별로 나눠 보여 줍니다. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 w-full border-b border-ink pb-2 text-sm font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}
