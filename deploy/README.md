# 서버 배포

AWS Lightsail 서버 한 대(서울, 메모리 2GB)에 Docker로 쇼핑몰 전체를 올립니다. 사진과 DB 백업은 AWS S3에 둡니다.

<br>

## 구성

```
고객 → Caddy(HTTPS) → nginx ─┬ /api, /images → 백엔드(Spring) → PostgreSQL(같은 서버), S3(사진)
                              └─ 나머지 → 프론트(Next)
```

- Caddy가 HTTPS 인증서를 Let's Encrypt에서 자동으로 받고 갱신합니다.
- `/api`와 `/images`를 나누는 일은 nginx가 합니다. PC 개발에서는 Next 개발 서버가 같은 일을 합니다.
- 컨테이너가 죽거나 서버가 다시 켜지면 저절로 다시 켜집니다(`restart: unless-stopped`).
- 이미지는 GitHub Actions가 만들어 GHCR(`ghcr.io/yeye921/nottehouse-backend`, `-frontend`)에 올립니다. 서버에서는 빌드하지 않습니다.

<br>

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `compose.yaml` | 서버에서 DB, 백엔드, 프론트, nginx, Caddy를 함께 켜는 설정 |
| `Caddyfile` | 도메인과 HTTPS. 오픈 전에는 검색에 나오지 않게 막아 둡니다 |
| `nginx.conf` | `/api`, `/images`는 백엔드로, 나머지는 프론트로 넘깁니다 |
| `server.env.example` | 서버 `.env`의 양식. 실제 값이 든 `.env`는 서버에만 둡니다 |
| `deploy.sh` | 서버에서 새 이미지로 바꿔 켜고, 백엔드가 켜졌는지 확인합니다 |
| `backup.sh` | DB를 S3의 `backups/`에 백업합니다. 매일 cron이 부릅니다 |
| `backend.Dockerfile`, `frontend.Dockerfile` | 이미지 만드는 법 |
| `../.github/workflows/ci.yml` | main에 올리면 검사(lint, 빌드, 백엔드 테스트) 후 이미지를 만듭니다 |
| `../.github/workflows/deploy.yml` | 손으로 실행하는 배포. 서버에 접속해 `deploy.sh`를 부릅니다 |

<br>

## 처음 한 번

### 1. AWS 준비

1. **S3 버킷**: 서울 리전(`ap-northeast-2`)에 만듭니다. "퍼블릭 액세스 차단"은 켠 채로 둡니다. 사진은 백엔드가 읽어서 내려주므로 버킷을 공개하지 않습니다.
2. **S3 수명 주기 규칙**: 버킷의 관리 탭에서 접두사 `backups/`, "객체의 현재 버전 만료" 14일로 만듭니다. 오래된 백업이 저절로 지워집니다.
3. **IAM 사용자**: 이 버킷만 읽고 쓸 수 있는 정책을 붙이고 액세스 키를 만듭니다. 키는 서버 `.env`에만 넣습니다.

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       { "Effect": "Allow", "Action": ["s3:ListBucket"], "Resource": "arn:aws:s3:::버킷이름" },
       { "Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::버킷이름/*" }
     ]
   }
   ```

4. **Lightsail 인스턴스**: 서울, Linux/Unix, OS만(Ubuntu 24.04 LTS), 메모리 2GB 요금제.
   - 고정 IP를 만들어 붙입니다. 다시 켜도 IP가 바뀌지 않습니다.
   - 네트워킹 탭의 방화벽에 HTTPS(443)를 추가합니다. SSH(22)와 HTTP(80)는 처음부터 열려 있습니다. HTTP는 Caddy가 인증서를 받을 때와 HTTPS로 넘길 때 씁니다.
   - 자동 스냅샷을 켭니다. 서버 전체를 하루 한 번 보관합니다.
5. **도메인 DNS**: `nottehouse.com`과 `www.nottehouse.com`의 A 레코드를 고정 IP로 둡니다.

### 2. 서버 준비

SSH로 서버에 접속해 한 번만 실행합니다.

```sh
# Docker 설치
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"   # 다시 접속해야 적용됩니다

# 메모리가 모자라도 멈추지 않게 2GB 스왑을 둡니다
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

mkdir -p ~/nottehouse
```

`deploy/server.env.example`을 서버의 `~/nottehouse/.env`로 옮겨 값을 채우고, `chmod 600 ~/nottehouse/.env`로 나만 읽게 합니다.

- `DB_PASSWORD`, `ADMIN_INITIAL_PASSWORD`는 PC 개발용과 다르게, 길고 무작위로 정합니다. (`openssl rand -hex 24`)
- 오픈 전에는 토스 테스트 키를 넣고, 계약이 끝나면 라이브 키로 바꿉니다.

### 3. GitHub 준비

1. 처음으로 main에 올리면 CI가 이미지를 GHCR에 올립니다. GitHub 프로필의 Packages에서 `nottehouse-backend`, `nottehouse-frontend`를 각각 열어 Package settings에서 **Public**으로 바꿉니다. 이미지에는 비밀값이 없고, 공개해야 서버가 로그인 없이 받을 수 있습니다.
2. 배포용 SSH 키를 따로 만듭니다. (PC에서)

   ```sh
   ssh-keygen -t ed25519 -N "" -C "github-deploy" -f nottehouse-deploy
   ```

   공개 키(`nottehouse-deploy.pub`)를 서버의 `~/.ssh/authorized_keys`에 한 줄 더합니다.
3. 저장소 Settings → Environments에서 `production` 환경을 만들고 비밀값 네 개를 넣습니다.

   | 이름 | 값 |
   | --- | --- |
   | `SSH_HOST` | 고정 IP |
   | `SSH_USER` | `ubuntu` |
   | `SSH_PRIVATE_KEY` | `nottehouse-deploy` 파일 내용 (개인 키) |
   | `SSH_KNOWN_HOSTS` | PC에서 `ssh-keyscan -t ed25519 고정IP` 결과 |

   다 넣었으면 PC의 개인 키 파일은 지웁니다.

### 4. 백업 예약

서버에서 `crontab -e`로 한 줄을 넣습니다. 매일 새벽 4시에 백업합니다.

```
0 4 * * * $HOME/nottehouse/backup.sh >> $HOME/nottehouse/backup.log 2>&1
```

<br>

## 배포하기

1. main에 올리고 CI가 끝나기를 기다립니다. (Actions 탭의 CI가 초록색)
2. Actions → **Deploy** → Run workflow. 커밋 번호를 비우면 main의 최신 커밋을 배포합니다.
3. 처음 배포하면 Caddy가 인증서를 받느라 1분쯤 걸립니다.

되돌리기: Deploy를 다시 실행하면서 이전 커밋 번호(40자리)를 넣습니다. 서버에서 `./deploy.sh 이전커밋번호`를 실행해도 됩니다. 이전 번호는 배포할 때 로그에 찍힙니다.

<br>

## 오픈할 때

- `Caddyfile`에서 `X-Robots-Tag` 줄을 지우고 배포합니다. 검색에 나오기 시작합니다.
- 서버 `.env`의 토스 키를 라이브 키로 바꾸고 `docker compose up -d`로 다시 켭니다.
- 카카오·네이버 개발자 앱에 Redirect URI를 등록합니다.
  - `https://nottehouse.com/api/auth/oauth/kakao/callback`
  - `https://nottehouse.com/api/auth/oauth/naver/callback`

<br>

## 확인

- `https://도메인/api/health`가 `{"status":"UP"}`이면 백엔드가 켜져 있고 DB에 닿습니다.
- 서버에서 `docker compose ps`로 컨테이너 상태를, `docker compose logs -f backend`로 로그를 봅니다.
- 백업: `~/nottehouse/backup.log`와 S3의 `backups/`.

<br>

## 백업에서 되살리기

```sh
cd ~/nottehouse
# S3에서 백업 파일을 받아 온 뒤 (예: nottehouse-20270101-0400.dump)
docker compose stop backend
docker compose exec -T db pg_restore -U nottehouse -d nottehouse --clean --if-exists < nottehouse-20270101-0400.dump
docker compose start backend
```

<br>

## PC에서 이미지 만들기

저장소 맨 위 폴더에서 실행합니다. 백엔드 테스트는 DB가 있어야 해서 이미지를 만들 때는 돌리지 않습니다. (CI에서 돌립니다)

```sh
docker build -f deploy/backend.Dockerfile backend
docker build -f deploy/frontend.Dockerfile frontend
```

<br>

## 환경 변수

`compose.yaml`이 서버 `.env`의 값을 각 컨테이너에 나눠 넣습니다. 각 값의 뜻은 `server.env.example`에 있습니다.

- 백엔드는 `SPRING_PROFILES_ACTIVE=server`로 켜집니다. 테스트 상품을 넣지 않고, 사진을 S3에 저장합니다.
- 프론트는 `TOSS_CLIENT_KEY`와 `API_INTERNAL_URL`(백엔드 주소)만 받습니다.
