import InnerLayout from "@/app/(shop)/(inner)/layout";
import ShopLayout from "@/app/(shop)/layout";
import { ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

// 어느 주소에서 나와도 다른 고객 화면과 같은 머리말·옆 메뉴·흰 벽 안에 보이게 고객 화면 틀을 그대로 씁니다.
export default function NotFoundPage() {
  return (
    <ShopLayout>
      <InnerLayout>
        <main className="flex flex-1 flex-col">
          <StateMessage
            icon="search"
            title="페이지를 찾을 수 없습니다."
            description="주소가 바뀌었거나 삭제된 페이지입니다."
            action={
              <div className="flex gap-2">
                <ButtonLink href="/" variant="secondary">
                  첫 화면으로
                </ButtonLink>
                <ButtonLink href="/products">전체 상품 보기</ButtonLink>
              </div>
            }
          />
        </main>
      </InnerLayout>
    </ShopLayout>
  );
}
