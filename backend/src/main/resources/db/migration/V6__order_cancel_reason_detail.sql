-- 취소 사유가 "기타"일 때 고객이 직접 쓴 사유 (PAY-09)
alter table orders add column cancel_reason_detail varchar(100);
