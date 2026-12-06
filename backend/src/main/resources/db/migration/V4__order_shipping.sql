-- 송장과 발송 시각 (A-06, A-07)
alter table orders add column courier varchar(30);
alter table orders add column tracking_number varchar(30);
alter table orders add column shipped_at timestamptz;

-- 관리자 주문 목록은 최신 주문부터 봅니다.
create index orders_created_at_idx on orders (created_at desc);
