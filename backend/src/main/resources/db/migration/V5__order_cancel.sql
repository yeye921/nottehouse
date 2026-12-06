-- 취소 신청과 승인 (PAY-09, PAY-10, A-08)
alter table orders add column cancel_reason varchar(30);
alter table orders add column cancel_requested_at timestamptz;
-- 관리자가 취소 요청을 되돌릴 때 돌아갈 상태 (결제 완료 또는 제작·배송 준비 중)
alter table orders add column cancel_requested_from varchar(20);
alter table orders add column canceled_at timestamptz;
