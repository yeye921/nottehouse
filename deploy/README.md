# 서버 배포

배포할 곳은 아직 정하지 않았습니다. 정해지면 이 문서에 올리는 방법을 적습니다.
지금 있는 것은 어디에 올리든 쓰는 이미지 만드는 설정과 nginx 설정입니다.

## 구성

```
고객 → (HTTPS) → nginx ─┬ /api, /images → 백엔드(Spring) → PostgreSQL, S3
                        └─ 나머지 → 프론트(Next)
```

- `/api`와 `/images`를 나누는 일은 nginx가 합니다. PC 개발에서는 Next 개발 서버가 같은 일을 합니다.
- 개발 서버와 운영 서버는 같은 이미지를 씁니다. 서버마다 다른 값은 실행할 때 환경 변수로 넣습니다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `backend.Dockerfile` | 백엔드 이미지 만드는 법. `backend/` 폴더를 기준으로 만듭니다 |
| `frontend.Dockerfile` | 프론트 이미지 만드는 법. `frontend/` 폴더를 기준으로 만듭니다 |
| `nginx.conf` | 프론트 앞에 두는 nginx 설정. 백엔드와 Next 주소는 배포 방식에 맞게 고칩니다 |

## 이미지 만들기

저장소 맨 위 폴더에서 실행합니다.

```sh
docker build -f deploy/backend.Dockerfile backend
docker build -f deploy/frontend.Dockerfile frontend
```

백엔드 테스트는 DB가 있어야 해서 이미지를 만들 때는 돌리지 않습니다. 합치기 전에 PC에서 `./gradlew test`로 돌립니다.

## 서버에서 넣을 환경 변수

### 백엔드

| 이름 | 값 |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `server` (서버용 설정을 씁니다. 테스트 상품을 넣지 않고, 사진을 S3에 저장합니다) |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL 접속 정보 |
| `FLYWAY_URL` | (선택) 테이블 변경만 다른 주소로 붙어야 할 때. 비우면 `DB_URL`을 씁니다 |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | 사진 저장소. 빠지면 백엔드가 켜지지 않습니다(설정을 빠뜨린 것을 바로 알 수 있게) |
| `SITE_URL` | 사이트 주소(`https://…`). 카카오·네이버에 등록한 Redirect URI와 앞부분이 같아야 합니다 |
| `TOSS_SECRET_KEY` | 토스 시크릿 키 |
| `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD` | 첫 관리자 계정. 관리자가 한 명도 없을 때만 쓰입니다 |
| `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET`, `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 소셜 로그인 키 |

### 프론트

| 이름 | 값 |
| --- | --- |
| `TOSS_CLIENT_KEY` | 토스 클라이언트 키 |
| `API_INTERNAL_URL` | Next 서버가 상품 목록·상세를 부를 백엔드 주소 |

## 확인

- 백엔드: `GET /api/health`가 200이면 서버가 켜져 있고 DB에 닿습니다.
- nginx: `GET /healthz`가 200을 돌려줍니다.
- 백엔드는 켜질 때 Flyway로 테이블을 맞춥니다. 실패하면 켜지지 않습니다.
