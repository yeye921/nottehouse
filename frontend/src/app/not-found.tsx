import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

// 어느 묶음에도 속하지 않는 주소에서도 보이는 화면이라 머리말·꼬리말을 직접 넣습니다.
export default function NotFoundPage() {
  return (
    <>
      <Header />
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
