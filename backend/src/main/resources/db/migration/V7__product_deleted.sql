-- 상품 삭제 (A-13). 지난 주문이 상품을 가리키고 있어서 행을 지우지 않고 표시만 합니다.
alter table product add column deleted boolean not null default false;
