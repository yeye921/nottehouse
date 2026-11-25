import { ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

export default function NotFoundPage() {
  return (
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
  );
}
