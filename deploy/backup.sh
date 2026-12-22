#!/usr/bin/env bash
# DB를 S3 버킷의 backups/ 아래에 백업합니다. 서버의 cron 이 매일 부릅니다. (deploy/README.md)
#   0 4 * * * $HOME/nottehouse/backup.sh >> $HOME/nottehouse/backup.log 2>&1
# 오래된 백업은 S3 수명 주기 규칙(14일)이 지웁니다.
set -euo pipefail
cd "$(dirname "$0")"
# 백업에는 손님 정보가 들어 있어 나만 읽을 수 있게 만듭니다.
umask 077

env_value() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2-; }

bucket="$(env_value S3_BUCKET)"
export AWS_ACCESS_KEY_ID="$(env_value S3_ACCESS_KEY)"
export AWS_SECRET_ACCESS_KEY="$(env_value S3_SECRET_KEY)"
export AWS_DEFAULT_REGION="$(env_value S3_REGION)"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
file="nottehouse-$(date +%Y%m%d-%H%M).dump"

docker compose exec -T db pg_dump -U nottehouse -d nottehouse -Fc > "$work/$file"
if [[ ! -s "$work/$file" ]]; then
  echo "$(date '+%F %T') 백업 실패: 파일이 비어 있습니다." >&2
  exit 1
fi

# 값을 명령줄에 쓰지 않고 환경 변수 이름만 넘깁니다.
docker run --rm -v "$work:/backup:ro" \
  -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION \
  amazon/aws-cli s3 cp "/backup/$file" "s3://$bucket/backups/$file" --only-show-errors

echo "$(date '+%F %T') 백업 완료: backups/$file ($(du -h "$work/$file" | cut -f1))"
