import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Ticket } from "@/components/ui/Ticket";
import { signupBenefit } from "@/content/signupBenefit";

/** 로그인 화면의 가입 혜택 띠 (CP-11) */
export function SignupBenefitBanner() {
  if (!signupBenefit.enabled) return null;
  return (
    <Link href="/signup" className="group mt-8 block md:mt-10">
      <Ticket
        stub={
          <span className="flex items-center gap-0.5 text-note font-semibold text-point-strong group-hover:underline group-hover:underline-offset-2">
            받기
            <Icon name="chevron-right" className="size-3.5" />
          </span>
        }
      >
        <span className="text-sm font-semibold text-ink md:text-base">{signupBenefit.title}</span>
        <span className="mt-1 text-note text-sub">{signupBenefit.description}</span>
      </Ticket>
    </Link>
  );
}
