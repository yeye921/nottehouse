import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { signupBenefit } from "@/content/signupBenefit";

/**
 * 로그인 화면의 가입 혜택 띠 (CP-11). 양옆을 반원으로 파고 점선으로 잘라 쿠폰 모양을 냅니다.
 * 파인 자리는 바탕과 같은 흰색이라, 옅은 테두리를 둘러 모양이 보이게 합니다.
 */
export function SignupBenefitBanner() {
  if (!signupBenefit.enabled) return null;
  return (
    <Link
      href="/signup"
      className="group relative mt-8 flex items-stretch rounded-lg bg-point-soft text-ink md:mt-10"
    >
      <span aria-hidden className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full border border-point/40 bg-white [clip-path:inset(0_0_0_50%)]" />
      <span aria-hidden className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full border border-point/40 bg-white [clip-path:inset(0_50%_0_0)]" />
      <span className="flex flex-1 flex-col gap-1 px-6 py-4">
        <span className="text-sm font-semibold md:text-base">{signupBenefit.title}</span>
        <span className="text-note text-sub">{signupBenefit.description}</span>
      </span>
      <span className="flex items-center gap-0.5 border-l-[1.5px] border-dashed border-point/40 px-5 text-note font-semibold text-point-strong group-hover:underline group-hover:underline-offset-2">
        받기
        <Icon name="chevron-right" className="size-3.5" />
      </span>
    </Link>
  );
}
