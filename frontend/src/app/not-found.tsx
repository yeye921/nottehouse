import { Footer } from "@/components/layout/Footer";
import { HouseMark } from "@/components/layout/HouseMark";
import { Logo } from "@/components/layout/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

// 어느 묶음에도 속하지 않는 주소에서도 보이는 화면이라 로고 줄과 꼬리말을 직접 넣습니다. 옆 메뉴는 두지 않습니다.
export default function NotFoundPage() {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 w-full max-w-wide items-center gap-2 px-4 md:h-16 lg:px-6">
          <HouseMark />
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 flex-col">
      <StateMessage
        title="페이지를 찾을 수 없습니다."
        description="주소가 바뀌었거나 삭제된 페이지입니다."
        action={
          <ButtonLink href="/" variant="secondary">
            상품 보러 가기
          </ButtonLink>
        }
      />
      </main>
      <Footer />
    </>
  );
}
