-- 개발 서버에서만 넣는 임시 클리커 상품입니다. 화면 확인용이며 1차 품목을 등록하면 지웁니다.
-- 서버는 운영·개발이 같은 설정(db/migration)을 쓰므로, 개발 서버의 DB 이름과 접속 계정일 때만 넣습니다.
-- PC(계정 notteroom)와 운영 서버(계정 notteroom)에서는 아무것도 하지 않습니다.
-- 번호는 관리자 화면에서 등록한 상품과 겹치지 않게 9001부터 씁니다.
-- 사진은 서버 저장소가 아니라 프론트 public 폴더(/curation/...)의 사진을 씁니다. 개발 서버에서는 이미지 주소 앞에 아무것도 붙지 않아 프론트가 바로 보여 줍니다.
do
$$
    begin
        if current_database() <> 'notteroom_dev' or current_user <> 'notteroom_dev' then
            return;
        end if;

        -- 할인 화면(P-10)을 보려고 붕어빵(16%)과 라떼곰(20%)에 정가를 넣습니다.
        insert into product (id, name, price, list_price, description, made_to_order, status, display_order)
        values (9001, '붕어빵 클리커', 15000, 18000, '붕어빵 두 개를 하나씩 누르는 클리커입니다.', true, 'ON_SALE', 1),
               (9002, '얼음 클리커', 17000, null, '얼음 여섯 조각을 하나씩 누르는 클리커입니다.', true, 'ON_SALE', 2),
               (9003, '라떼곰 클리커', 16000, 20000, '라떼 위에 곰 얼굴이 떠 있는 클리커입니다.', true, 'ON_SALE', 3)
        on conflict (id) do update
            set name          = excluded.name,
                price         = excluded.price,
                list_price    = excluded.list_price,
                description   = excluded.description,
                made_to_order = excluded.made_to_order,
                status        = excluded.status,
                display_order = excluded.display_order,
                deleted       = false;

        insert into product_option (id, product_id, name, extra_price, sold_out, display_order)
        select p.id * 10 + o.no, p.id, o.name, o.extra_price, false, o.no
        from product p
                 cross join (values (1, 'HMX V0-T', 0),
                                    (2, '하이무 미드나잇', 0),
                                    (3, '카일 박스 백축', 1000)) as o (no, name, extra_price)
        where p.id between 9001 and 9003
        on conflict (id) do update
            set name          = excluded.name,
                extra_price   = excluded.extra_price,
                sold_out      = excluded.sold_out,
                display_order = excluded.display_order;

        delete from product_image where product_id between 9001 and 9003;
        insert into product_image (product_id, path, kind, display_order)
        values (9001, '/curation/bungeoppang-photo.jpg', 'MAIN', 1),
               (9002, '/curation/ice-photo.jpg', 'MAIN', 1),
               (9003, '/curation/latte-bear-photo.jpg', 'MAIN', 1);
    end
$$;
