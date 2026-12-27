import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { signupBenefit } from "@/content/signupBenefit";

/** 로그인 화면의 가입 혜택 띠 (CP-11) */
export function SignupBenefitBanner() {
  if (!signupBenefit.enabled) return null;
  return (
    <Link
      href="/signup"
      className="group mt-6 flex h-11 items-center justify-center gap-1 rounded-lg bg-paper px-4 text-note text-ink transition-colors hover:bg-surface md:mt-8"
    >
      <span>
        {signupBenefit.lead} <strong className="font-semibold text-point-strong">{signupBenefit.benefit}</strong>{" "}
        받기
      </span>
      <Icon name="chevron-right" className="size-3.5 text-sub" />
    </Link>
  );
}
