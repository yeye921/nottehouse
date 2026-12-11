-- 찜 (M-14). 회원만, 상품 단위로 저장합니다. 회원당 100개까지는 서버가 지킵니다.
-- 탈퇴(M-13)하면 서버가 지웁니다. 테스트처럼 회원·상품 행을 바로 지워도 함께 지워지게 cascade 로 둡니다.
create table wishlist (
    member_id  bigint      not null references member (id) on delete cascade,
    product_id bigint      not null references product (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (member_id, product_id)
);

create index wishlist_member_created_idx on wishlist (member_id, created_at desc);
