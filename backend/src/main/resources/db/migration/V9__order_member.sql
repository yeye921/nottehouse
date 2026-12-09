-- 회원 주문은 주문한 회원을 기록합니다. 비회원 주문은 비어 있습니다.
-- 탈퇴해도 주문 기록은 남기므로(M-13) 회원 행을 지우지 않고 개인정보만 비웁니다.
alter table orders add column member_id bigint references member (id);
create index orders_member_id_idx on orders (member_id);
