-- 개발용 테스트 상품입니다. 프론트의 가짜 데이터(frontend/src/lib/api/mock/data.ts)와 같은 내용입니다.
-- 관리자 화면이 생기기 전까지 화면을 확인하는 데 씁니다. 운영 설정에서는 실행하지 않습니다.
-- 이 파일을 고치면 다음 실행 때 다시 적용됩니다. 여러 번 실행해도 결과가 같게 씁니다.

-- 할인 화면(P-10)을 보려고 1번(20%)과 3번(18%)에만 정가를 넣습니다.
insert into product (id, name, price, list_price, description, made_to_order, status, display_order)
values (1, '클리커 A', 19000, 24000, '누르면 딸깍 소리가 나는 클리커입니다.', true, 'ON_SALE', 1),
       (2, '클리커 B', 21000, null, '손에 쏙 들어오는 둥근 모양의 클리커입니다.', true, 'SOLD_OUT', 2),
       (3, '클리커 C', 18000, 22000, '열쇠고리에 달 수 있는 작은 클리커입니다.', false, 'ON_SALE', 3),
       (4, '클리커 D', 22000, null, '스위치 두 개를 번갈아 누르는 클리커입니다.', false, 'ON_SALE', 4)
on conflict (id) do update
    set name          = excluded.name,
        price         = excluded.price,
        list_price    = excluded.list_price,
        description   = excluded.description,
        made_to_order = excluded.made_to_order,
        status        = excluded.status,
        display_order = excluded.display_order;

insert into product_option (id, product_id, name, extra_price, sold_out, display_order)
select p.id * 10 + o.no, p.id, o.name, o.extra_price, (p.id = 1 and o.no = 3), o.no
from product p
         cross join (values (1, 'HMX V0-T', 0),
                            (2, '하이무 미드나잇', 0),
                            (3, '카일 박스 백축', 1000)) as o (no, name, extra_price)
where p.id between 1 and 4
on conflict (id) do update
    set name          = excluded.name,
        extra_price   = excluded.extra_price,
        sold_out      = excluded.sold_out,
        display_order = excluded.display_order;

delete from product_image where product_id between 1 and 4;

-- 1~3번의 대표 사진은 실제 클리커 사진입니다(프론트 public/curation 의 사진과 같은 파일). 화면 인상을 실제에 가깝게 보려고 넣었습니다.
-- 넣을 사진이 없는 4번과 상세 설명 사진은 임시 그림 그대로입니다.
insert into product_image (product_id, path, kind, display_order)
values (1, '/images/products/1/main-1.jpg', 'MAIN', 1),
       (1, '/images/products/1/detail-1.svg', 'DETAIL', 2),
       (2, '/images/products/2/main-1.jpg', 'MAIN', 1),
       (2, '/images/products/2/detail-1.svg', 'DETAIL', 2),
       (3, '/images/products/3/main-1.jpg', 'MAIN', 1),
       (3, '/images/products/3/detail-1.svg', 'DETAIL', 2),
       (4, '/images/products/4/main-1.svg', 'MAIN', 1),
       (4, '/images/products/4/main-2.svg', 'MAIN', 2),
       (4, '/images/products/4/detail-1.svg', 'DETAIL', 3);

-- 위에서 번호를 직접 넣었으므로, 다음에 자동으로 매겨질 번호를 그 뒤로 맞춥니다.
select setval(pg_get_serial_sequence('product', 'id'), (select max(id) from product));
select setval(pg_get_serial_sequence('product_option', 'id'), (select max(id) from product_option));

-- 카테고리 (P-11). 3번은 두 카테고리에 넣어 여러 층에 나오는 모습을 봅니다.
-- 관리자 화면에서 바꾼 이름·순서를 덮어쓰지 않도록 이미 있으면 그대로 둡니다.
insert into category (id, name, display_order)
values (1, '클리커', 1),
       (2, '키링', 2),
       (3, '무드등', 3)
on conflict do nothing;

insert into product_category (product_id, category_id)
values (1, 1), (2, 1), (3, 1), (4, 1), (3, 2)
on conflict do nothing;

select setval(pg_get_serial_sequence('category', 'id'), (select max(id) from category));
