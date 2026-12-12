-- 할인 표시 (P-10). 정가가 있으면 할인 상품이고, 판매가(price)보다 커야 합니다.
alter table product add column list_price integer check (list_price is null or list_price > price);
