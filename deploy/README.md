# notteroom 서버 배포

사내 서버(쿠버네티스)에 개발 서버와 운영 서버를 올립니다. 구성은 같은 Next.js + Spring Boot 인 cell_sports 를 따랐습니다.

## 구성

```
고객 → haproxy(HTTPS) → front Pod ─┬ nginx ─ /api, /images → backend Pod → PostgreSQL, S3
                                  └─ 나머지 → 같은 Pod 의 Next
```

- haproxy 는 도메인만 보고 front Pod 로 넘깁니다. `/api` 를 나누는 일은 front Pod 안의 nginx 가 합니다.
- 개발 서버와 운영 서버는 같은 이미지를 씁니다. 서버마다 다른 값은 환경 변수와 Secret 으로 넣습니다.

| 항목 | 개발 서버 | 운영 서버 |
| --- | --- | --- |
| 주소 | `https://notteroom-dev.delete.team` (확정 전) | 확정 전 |
| 네임스페이스 | `notteroom` | `notteroom` |
| 이름 | `backend-dev`, `front-dev` | `backend-prod`, `front-prod` |
| NodePort | `30097` (확정 전) | `30098` (확정 전) |
| DB | `notteroom_dev` (계정 `notteroom_dev`) | `notteroom` (계정 `notteroom`) |
| S3 버킷 | `notteroom-dev` | `notteroom` |
| 토스 키 | 테스트 키 | 테스트 키 → 카드사 심사 후 실결제 키 |
| 검색 노출 | 막음 (`X-Robots-Tag: noindex`) | 허용 |
| 배포 | main 에 합치면 자동 | GitLab 에서 `deploy_prod` 버튼 |

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `backend.Dockerfile`, `frontend.Dockerfile` | 이미지 만드는 법. 각각 `backend/`, `frontend/` 폴더를 기준으로 만듭니다 |
| `k8s/dev.yaml`, `k8s/prod.yaml` | 서버에 띄울 프로그램(Deployment)과 주소(Service) |
| `k8s/dev-nginx.yaml`, `k8s/prod-nginx.yaml` | front Pod 안 nginx 설정 |
| `k8s/ci-rbac.yaml` | GitLab 이 notteroom 네임스페이스에서 할 수 있는 일 |
| `bootstrap.sh` | 처음 설정. 네임스페이스, Secret, GitLab 배포 권한을 만듭니다 |
| `ci/*.sh` | GitLab 자동 배포가 실행하는 스크립트 (이미지 만들기, Nexus 인증, 서버 반영) |
| `../.gitlab-ci.yml` | 자동 배포 순서 |

## 처음 설정 (서버마다 한 번)

서버 접속 권한이 있는 사람이 합니다.

1. PostgreSQL 에 DB 와 계정을 만듭니다. (표의 DB 칸)
2. S3 버킷을 만들고 접근 키를 준비합니다. 버킷은 외부에 공개하지 않아도 됩니다. 사진은 백엔드가 읽어서 내려줍니다.
3. GitLab 프로젝트의 **Settings → CI/CD → Variables** 에 `NEXUS_USERNAME`, `NEXUS_PASSWORD` 를 넣습니다. (Masked)
4. 서버(master-01)의 notteroom 저장소에서 처음 설정 스크립트를 실행합니다. 비밀값은 화면에 보이지 않게 입력받습니다.

   ```sh
   bash deploy/bootstrap.sh dev    # 운영은 prod
   ```

   | 묻는 값 | 들어가는 곳 |
   | --- | --- |
   | DB 비밀번호, 토스 시크릿 키, S3 접근 키·비밀 키, 첫 관리자 아이디·비밀번호, 카카오·네이버 로그인 키 | `backend-dev` Secret |
   | 토스 클라이언트 키 | `front-dev` Secret |

   - 카카오·네이버 키는 개발 서버에 개발 앱(notteroom-dev) 키를, 운영 서버에 운영 앱(notteroom) 키를 넣습니다.
   - 이미 만든 Secret 의 값은 바꾸지 않습니다. 나중에 생긴 항목(카카오·네이버 키)이 빠져 있으면 그것만 물어서 더하고 백엔드를 다시 켭니다. 그래서 다시 실행해도 됩니다.

5. haproxy 에 주소를 추가합니다. 도메인 → 노드의 NodePort. 헬스 체크는 `GET /healthz` 가 200 인지 봅니다. `X-Forwarded-For` 와 `X-Forwarded-Proto: https` 를 넘겨야 합니다(요청 횟수 제한과 로그인 쿠키에 씁니다). cell_sports 의 `deploy/dev/README.md` "HAProxy 연결"과 같은 방식입니다.
6. GitLab 의 **Build → Pipelines** 에서 main 파이프라인을 한 번 실행합니다.

## 배포

| 하고 싶은 것 | 방법 |
| --- | --- |
| 개발 서버에 올리기 | main 에 합칩니다. `backend/`, `frontend/`, `deploy/`, `.gitlab-ci.yml` 이 바뀌었으면 자동으로 올라갑니다 |
| 운영 서버에 올리기 | 개발 서버에서 확인한 뒤, 그 파이프라인의 `deploy_prod` 재생(▶) 버튼을 누릅니다 |
| 운영을 이전 버전으로 되돌리기 | 이전 파이프라인(30일 이내)의 `deploy_prod` 버튼을 누릅니다 |
| 비밀값 바꾸기 | `kubectl -n notteroom edit secret backend-dev` 후 `kubectl -n notteroom rollout restart deployment/backend-dev` |
| 실결제 키로 바꾸기 | `backend-prod` 의 `TOSS_SECRET_KEY` 와 `front-prod` 의 `TOSS_CLIENT_KEY` 를 바꾸고 두 Deployment 를 다시 시작합니다 |

배포 스크립트는 새 버전이 다 뜬 뒤 첫 화면, `/api/health`, `/api/products` 가 200 인지 확인합니다.

## 확인과 문제 해결

```sh
kubectl -n notteroom get pods
kubectl -n notteroom logs deployment/backend-dev
kubectl -n notteroom logs deployment/front-dev -c frontend
curl -fsS https://notteroom-dev.delete.team/api/health
```

- 백엔드는 켜질 때 Flyway 로 테이블을 맞춥니다. 실패하면 새 버전이 뜨지 않고 이전 버전이 그대로 남습니다.
- 사진 저장소 값(S3_*)이 빠지면 백엔드가 켜지지 않습니다. 설정을 빠뜨린 것을 바로 알 수 있게 일부러 그렇게 했습니다.

## 서버 담당자의 답을 받으면 바꿀 곳

- [ ] NodePort 번호: `k8s/dev.yaml`, `k8s/prod.yaml` 의 `nodePort`
- [ ] DB 접속: 두 파일의 `DB_URL`, `FLYWAY_URL`, `DB_USERNAME` (PgBouncer 를 쓰지 않으면 `DB_URL` 을 5432 로 바꾸고 `FLYWAY_URL` 은 지웁니다)
- [ ] 주소: `../.gitlab-ci.yml` 의 `environment.url`, 이 문서의 표
- [ ] S3 주소가 다르면: 두 파일의 `S3_ENDPOINT`
