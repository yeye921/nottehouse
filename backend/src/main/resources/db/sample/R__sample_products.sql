-- 예시 상품 7개(클리커 3종, 미니 하우스 무드등 4색)입니다. 운영 서버와 PC 개발 DB에 넣고, 테스트 스키마에는 넣지 않습니다.
-- 크기·무게·사용 시간 같은 수치는 실제로 잰 값이 아니라 예시 값입니다.
-- 번호는 관리자 화면에서 등록한 상품과 겹치지 않게 9001~9007을 씁니다.
-- 사진은 프론트 public 폴더(/curation, /sample)의 파일입니다. /images/ 가 아니어서 Next가 바로 내려 줍니다.
-- 이 파일을 고치면 다음 실행 때 다시 적용되어, 관리자 화면에서 이 상품들을 고친 내용을 덮어씁니다.
-- 되돌릴 때: 이 파일을 지우는 것만으로는 행이 남습니다. update product set deleted = true where id between 9001 and 9007 로 숨깁니다
-- (주문이 없으면 옵션·사진·고시·상품 순서로 지워도 됩니다).

insert into product (id, name, price, list_price, description, made_to_order, status, display_order)
values (9001, '붕어빵 클리커', 15000, 18000, '붕어빵 두 개를 하나씩 누르는 클리커입니다.', true, 'ON_SALE', 1),
       (9002, '얼음 클리커', 17000, null, '얼음 여섯 조각을 하나씩 누르는 클리커입니다.', true, 'ON_SALE', 2),
       (9003, '라떼곰 클리커', 16000, 20000, '라떼 위에 곰 얼굴이 떠 있는 클리커입니다.', true, 'ON_SALE', 3),
       (9004, '미니 하우스 무드등 모던 블랙', 24000, null, '창문으로 불빛이 나오는 집 모양 무드등입니다. AAA 건전지 3개로 켭니다.', true, 'ON_SALE', 4),
       (9005, '미니 하우스 무드등 스카이', 24000, null, '창문으로 불빛이 나오는 집 모양 무드등입니다. AAA 건전지 3개로 켭니다.', true, 'ON_SALE', 5),
       (9006, '미니 하우스 무드등 테라코타', 24000, null, '창문으로 불빛이 나오는 집 모양 무드등입니다. AAA 건전지 3개로 켭니다.', true, 'ON_SALE', 6),
       (9007, '미니 하우스 무드등 세이지', 24000, null, '창문으로 불빛이 나오는 집 모양 무드등입니다. AAA 건전지 3개로 켭니다.', true, 'ON_SALE', 7)
on conflict (id) do update
    set name          = excluded.name,
        price         = excluded.price,
        list_price    = excluded.list_price,
        description   = excluded.description,
        made_to_order = excluded.made_to_order,
        status        = excluded.status,
        display_order = excluded.display_order,
        deleted       = false;

-- 옵션 번호는 상품 번호 × 10 + 순서입니다. 주문이 옵션을 가리키므로 지우지 않고 덮어씁니다.
insert into product_option (id, product_id, name, extra_price, sold_out, display_order)
select p.id * 10 + o.no, p.id, o.name, o.extra_price, false, o.no
from product p
         join (values ('clicker', 1, 'HMX V0-T', 0),
                      ('clicker', 2, '하이무 미드나잇', 0),
                      ('clicker', 3, '카일 박스 백축', 1000),
                      ('lamp', 1, '건전지 미포함', 0),
                      ('lamp', 2, 'AAA 건전지 3개 포함', 2000)) as o (kind, no, name, extra_price)
              on o.kind = case when p.id <= 9003 then 'clicker' else 'lamp' end
where p.id between 9001 and 9007
on conflict (id) do update
    set name          = excluded.name,
        extra_price   = excluded.extra_price,
        sold_out      = excluded.sold_out,
        display_order = excluded.display_order;

delete from product_image where product_id between 9001 and 9007;
insert into product_image (product_id, path, kind, display_order)
values (9001, '/curation/bungeoppang-photo.jpg', 'MAIN', 1),
       (9002, '/curation/ice-photo.jpg', 'MAIN', 1),
       (9003, '/curation/latte-bear-photo.jpg', 'MAIN', 1),
       (9004, '/curation/lamp-black.jpg', 'MAIN', 1),
       (9004, '/curation/mood-lamp.jpg', 'MAIN', 2),
       (9005, '/curation/lamp-sky.jpg', 'MAIN', 1),
       (9006, '/curation/lamp-terracotta.jpg', 'MAIN', 1),
       (9007, '/curation/lamp-sage.jpg', 'MAIN', 1);

-- 상세 이미지는 상품별 2장과, 종류별로 함께 쓰는 안내 1장입니다.
insert into product_image (product_id, path, kind, display_order)
select p.id, d.path, 'DETAIL', d.no
from product p
         cross join lateral (values (11, '/sample/' || p.id || '/detail-1.jpg'),
                                    (12, '/sample/' || p.id || '/detail-2.jpg'),
                                    (13, case when p.id <= 9003 then '/sample/common/care-clicker.jpg'
                                              else '/sample/common/care-lamp.jpg' end)) as d (no, path)
where p.id between 9001 and 9007;

-- 상품 정보 고시 (P-09). 품목은 "기타 재화" 기준에 재질·크기를 더했습니다.
delete from product_info_notice where product_id between 9001 and 9007;
insert into product_info_notice (product_id, label, content, display_order)
select p.id, n.label, n.content, n.no
from product p
         join (values (9001, '48 × 92 × 24 mm, 약 32 g'),
                      (9002, '56 × 62 × 22 mm, 약 45 g'),
                      (9003, '지름 58 × 높이 26 mm, 약 30 g'),
                      (9004, '70 × 70 × 105 mm, 약 85 g (건전지 제외)'),
                      (9005, '70 × 70 × 105 mm, 약 85 g (건전지 제외)'),
                      (9006, '70 × 70 × 105 mm, 약 85 g (건전지 제외)'),
                      (9007, '70 × 70 × 105 mm, 약 85 g (건전지 제외)')) as s (id, size) on s.id = p.id
         cross join lateral (values (1, '품명 및 모델명', p.name),
                                    (2, '재질', case when p.id <= 9003 then 'PLA, 기계식 스위치' else 'PLA, LED 모듈' end),
                                    (3, '크기·무게', s.size),
                                    (4, '전원', case when p.id <= 9003 then null else 'AAA 건전지 3개 (1.5 V × 3)' end),
                                    (5, '법에 의한 인증·허가 사항', '해당 없음'),
                                    (6, '제조자(수입자)', '노뜨하우스'),
                                    (7, '제조국', '대한민국'),
                                    (8, '취급 시 주의사항',
                                     case when p.id <= 9003
                                              then '고온(55℃ 안팎)에서 변형됩니다. 물에 담그지 않습니다. 작은 부품이 있어 영유아의 손이 닿지 않는 곳에 둡니다.'
                                          else '고온(55℃ 안팎)에서 변형됩니다. 물에 담그지 않습니다. 오래 쓰지 않을 때는 건전지를 빼서 보관합니다.' end),
                                    (9, '품질보증기준', '관련 법 및 소비자분쟁해결기준에 따름'),
                                    (10, 'A/S 책임자', '노뜨하우스 고객센터')) as n (no, label, content)
where p.id between 9001 and 9007
  and n.content is not null;

-- 카테고리 (P-11). 관리자 화면에서 바꾼 이름·순서를 덮어쓰지 않도록 같은 이름이 없을 때만 넣습니다.
insert into category (name, display_order)
select c.name, (select coalesce(max(display_order), 0) from category) + c.no
from (values (1, '클리커'), (2, '무드등')) as c (no, name)
where not exists (select 1 from category where category.name = c.name);

-- 관리자 화면에서 다른 층으로 옮겼으면 그대로 둡니다.
insert into product_category (product_id, category_id)
select p.id, c.id
from product p
         join category c on c.name = case when p.id <= 9003 then '클리커' else '무드등' end
where p.id between 9001 and 9007
  and not exists (select 1 from product_category pc where pc.product_id = p.id);
