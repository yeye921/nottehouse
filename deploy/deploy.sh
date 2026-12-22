#!/usr/bin/env bash
# 서버에서 새 이미지로 바꿔 켭니다. GitHub Actions 의 Deploy 가 부르고, 서버에서 직접 실행해도 됩니다.
#   ./deploy.sh <이미지 태그>      예: ./deploy.sh 7c6fb4c53ac7935ea7c6b6e5c74472d269dd4c48
# 되돌릴 때는 이전 태그를 넣어 다시 실행합니다. 이전 태그는 실행할 때 화면에 찍힙니다.
set -euo pipefail
cd "$(dirname "$0")"

tag="${1:?이미지 태그를 넣어 주세요}"
if [[ ! "$tag" =~ ^[A-Za-z0-9._-]+$ ]]; then
  echo "태그에 쓸 수 없는 글자가 있습니다: $tag" >&2
  exit 1
fi
[[ -f .env ]] || { echo ".env 가 없습니다. server.env.example 을 복사해 채워 주세요." >&2; exit 1; }

previous="$(grep -E '^IMAGE_TAG=' .env | cut -d= -f2- || true)"
echo "이전 태그: ${previous:-없음}"
echo "새 태그:   $tag"

if grep -qE '^IMAGE_TAG=' .env; then
  sed -i.bak "s/^IMAGE_TAG=.*/IMAGE_TAG=$tag/" .env && rm -f .env.bak
else
  echo "IMAGE_TAG=$tag" >> .env
fi

docker compose pull backend frontend
docker compose up -d --remove-orphans

# 백엔드는 켜질 때 테이블을 맞추느라 시간이 걸립니다. 2분까지 기다립니다.
for _ in $(seq 1 40); do
  if docker compose exec -T nginx wget -qO- http://backend:8080/api/health 2>/dev/null | grep -q UP; then
    # 바뀐 설정 파일(nginx.conf, Caddyfile)은 컨테이너를 새로 만들지 않으면 다시 읽어야 적용됩니다.
    docker compose exec -T nginx nginx -s reload
    docker compose exec -T -w /etc/caddy caddy caddy reload --config /etc/caddy/Caddyfile
    echo "배포 완료: 백엔드가 켜졌습니다."
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 3
done

echo "백엔드가 2분 안에 켜지지 않았습니다. 'docker compose logs backend' 로 원인을 보고, 필요하면 ./deploy.sh ${previous:-<이전 태그>} 로 되돌립니다." >&2
exit 1
