#!/usr/bin/env bash
# 처음 설정. 서버(master-01)에서 서버 접속 권한이 있는 사람이 서버마다 한 번 실행합니다.
#   bash deploy/bootstrap.sh dev    # 개발 서버
#   bash deploy/bootstrap.sh prod   # 운영 서버
# 비밀값은 화면에 보이지 않게 입력받아 Secret 에만 저장합니다. 이미 있는 Secret 은 건드리지 않습니다.
set +x
set -euo pipefail

env_name=${1:-}
case "$env_name" in
  dev | prod) ;;
  *)
    printf '%s\n' '사용법: bash deploy/bootstrap.sh dev|prod' >&2
    exit 1
    ;;
esac

base_dir=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
namespace=notteroom

kubectl config current-context
kubectl -n gitlab-runner get serviceaccount default -o name

if [ -z "$(kubectl get namespace "$namespace" --ignore-not-found -o name)" ]; then
  kubectl create namespace "$namespace"
fi

# 입력을 숨겨서 받습니다. 빈 값이 허용된 항목은 Enter 로 넘어갑니다.
ask() {
  local label=$1 allow_empty=$2 value
  IFS= read -r -s -p "$label: " value </dev/tty
  printf '\n' >&2
  if [ -z "$value" ] && [ "$allow_empty" != yes ]; then
    printf '%s\n' "$label 을(를) 입력해야 합니다." >&2
    exit 1
  fi
  printf '%s' "$value"
}

backend_secret="backend-$env_name"
if [ -z "$(kubectl -n "$namespace" get secret "$backend_secret" --ignore-not-found -o name)" ]; then
  printf '%s\n' "[$env_name] 백엔드 비밀값을 입력합니다. 화면에는 보이지 않습니다."
  db_password=$(ask "DB 비밀번호 (계정 $( [ "$env_name" = dev ] && echo notteroom_dev || echo notteroom ))" no)
  toss_secret_key=$(ask '토스 시크릿 키 (test_gsk_ 또는 live_gsk_)' no)
  s3_access_key=$(ask 'S3 접근 키' no)
  s3_secret_key=$(ask 'S3 비밀 키' no)
  admin_username=$(ask '첫 관리자 아이디 (관리자가 이미 있으면 Enter)' yes)
  admin_password=$(ask '첫 관리자 비밀번호 10자 이상 (관리자가 이미 있으면 Enter)' yes)
  kubectl -n "$namespace" create secret generic "$backend_secret" \
    --from-literal=DB_PASSWORD="$db_password" \
    --from-literal=TOSS_SECRET_KEY="$toss_secret_key" \
    --from-literal=S3_ACCESS_KEY="$s3_access_key" \
    --from-literal=S3_SECRET_KEY="$s3_secret_key" \
    --from-literal=ADMIN_INITIAL_USERNAME="$admin_username" \
    --from-literal=ADMIN_INITIAL_PASSWORD="$admin_password" >/dev/null
  unset db_password toss_secret_key s3_access_key s3_secret_key admin_username admin_password
  printf '%s\n' "$backend_secret Secret 을 만들었습니다."
else
  printf '%s\n' "$backend_secret Secret 이 이미 있어 건너뜁니다."
fi

front_secret="front-$env_name"
if [ -z "$(kubectl -n "$namespace" get secret "$front_secret" --ignore-not-found -o name)" ]; then
  toss_client_key=$(ask "[$env_name] 토스 클라이언트 키 (test_gck_ 또는 live_gck_)" no)
  kubectl -n "$namespace" create secret generic "$front_secret" \
    --from-literal=TOSS_CLIENT_KEY="$toss_client_key" >/dev/null
  unset toss_client_key
  printf '%s\n' "$front_secret Secret 을 만들었습니다."
else
  printf '%s\n' "$front_secret Secret 이 이미 있어 건너뜁니다."
fi

# 이미지 내려받기 인증. 값은 GitLab 이 배포할 때마다 넣습니다(deploy/ci/prepare-registry.sh).
if [ -z "$(kubectl -n "$namespace" get secret notteroom-nexus --ignore-not-found -o name)" ]; then
  printf '%s' '{"auths":{}}' | kubectl -n "$namespace" create secret docker-registry notteroom-nexus \
    --from-file=/dev/stdin >/dev/null
fi

kubectl apply --server-side -f "$base_dir/k8s/ci-rbac.yaml"
printf '%s\n' "처음 설정을 마쳤습니다. GitLab 에서 main 파이프라인을 실행하면 배포됩니다."
