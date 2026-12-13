-- 첫 화면 팝업 (P-13, A-16). 한 번에 하나만 두므로 한 줄만 둡니다.
create table popup (
    id         integer primary key check (id = 1),
    enabled    boolean      not null default false,
    image_path varchar(500),
    link_url   varchar(500),
    -- 그림이 없으면 켤 수 없습니다.
    check (not enabled or image_path is not null)
);

insert into popup (id, enabled) values (1, false);
