#!/usr/bin/env bash
# 처음 설정. 서버(master-01)에서 서버 접속 권한이 있는 사람이 서버마다 한 번 실행합니다.
#   bash deploy/bootstrap.sh dev    # 개발 서버
#   bash deploy/bootstrap.sh prod   # 운영 서버
# 비밀값은 화면에 보이지 않게 입력받아 Secret 에만 저장합니다. 이미 있는 Secret 의 값은 바꾸지 않고,
# 나중에 생긴 항목(카카오·네이버 로그인 키)이 빠져 있으면 그것만 물어서 더합니다. 여러 번 실행해도 됩니다.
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

# 키는 영문·숫자·기호 몇 개뿐이라, 그 밖의 글자가 있으면 복사를 잘못한 것으로 봅니다.
ask_key() {
  local value
  value=$(ask "$1" no)
  if ! printf '%s' "$value" | grep -Eq '^[A-Za-z0-9._~-]+$'; then
    printf '%s\n' "$1 에 쓸 수 없는 글자가 있습니다. 앞뒤 공백 없이 다시 붙여 넣어 주세요." >&2
    exit 1
  fi
  printf '%s' "$value"
}

social_keys='KAKAO_CLIENT_ID KAKAO_CLIENT_SECRET NAVER_CLIENT_ID NAVER_CLIENT_SECRET'
social_app=$( [ "$env_name" = dev ] && echo 'notteroom-dev' || echo 'notteroom' )

backend_secret="backend-$env_name"
backend_changed=no
if [ -z "$(kubectl -n "$namespace" get secret "$backend_secret" --ignore-not-found -o name)" ]; then
  printf '%s\n' "[$env_name] 백엔드 비밀값을 입력합니다. 화면에는 보이지 않습니다."
  db_password=$(ask "DB 비밀번호 (계정 $( [ "$env_name" = dev ] && echo notteroom_dev || echo notteroom ))" no)
  toss_secret_key=$(ask '토스 시크릿 키 (test_gsk_ 또는 live_gsk_)' no)
  s3_access_key=$(ask 'S3 접근 키' no)
  s3_secret_key=$(ask 'S3 비밀 키' no)
  admin_username=$(ask '첫 관리자 아이디 (관리자가 이미 있으면 Enter)' yes)
  admin_password=$(ask '첫 관리자 비밀번호 10자 이상 (관리자가 이미 있으면 Enter)' yes)
  kakao_client_id=$(ask_key "카카오 REST API 키 (앱 $social_app)")
  kakao_client_secret=$(ask_key "카카오 클라이언트 시크릿 (앱 $social_app)")
  naver_client_id=$(ask_key "네이버 Client ID (앱 $social_app)")
  naver_client_secret=$(ask_key "네이버 Client Secret (앱 $social_app)")
  kubectl -n "$namespace" create secret generic "$backend_secret" \
    --from-literal=DB_PASSWORD="$db_password" \
    --from-literal=TOSS_SECRET_KEY="$toss_secret_key" \
    --from-literal=S3_ACCESS_KEY="$s3_access_key" \
    --from-literal=S3_SECRET_KEY="$s3_secret_key" \
    --from-literal=ADMIN_INITIAL_USERNAME="$admin_username" \
    --from-literal=ADMIN_INITIAL_PASSWORD="$admin_password" \
    --from-literal=KAKAO_CLIENT_ID="$kakao_client_id" \
    --from-literal=KAKAO_CLIENT_SECRET="$kakao_client_secret" \
    --from-literal=NAVER_CLIENT_ID="$naver_client_id" \
    --from-literal=NAVER_CLIENT_SECRET="$naver_client_secret" >/dev/null
  unset db_password toss_secret_key s3_access_key s3_secret_key admin_username admin_password \
    kakao_client_id kakao_client_secret naver_client_id naver_client_secret
  backend_changed=yes
  printf '%s\n' "$backend_secret Secret 을 만들었습니다."
else
  # 값은 꺼내지 않고 항목 이름만 봅니다.
  existing_keys=$(kubectl -n "$namespace" get secret "$backend_secret" \
    -o go-template='{{range $k, $v := .data}}{{$k}}{{"\n"}}{{end}}')
  patch=''
  for key in $social_keys; do
    if ! printf '%s\n' "$existing_keys" | grep -qx "$key"; then
      case "$key" in
        KAKAO_CLIENT_ID) label='카카오 REST API 키' ;;
        KAKAO_CLIENT_SECRET) label='카카오 클라이언트 시크릿' ;;
        NAVER_CLIENT_ID) label='네이버 Client ID' ;;
        NAVER_CLIENT_SECRET) label='네이버 Client Secret' ;;
      esac
      [ -n "$patch" ] || printf '%s\n' "[$env_name] $backend_secret 에 없는 로그인 키를 입력합니다. 화면에는 보이지 않습니다."
      value=$(ask_key "$label (앱 $social_app)")
      patch="$patch${patch:+,}\"$key\":\"$value\""
    fi
  done
  if [ -n "$patch" ]; then
    # 값이 명령 줄에 드러나지 않게 표준 입력으로 넘깁니다.
    printf '{"stringData":{%s}}' "$patch" |
      kubectl -n "$namespace" patch secret "$backend_secret" --type merge --patch-file /dev/stdin >/dev/null
    unset patch value
    backend_changed=yes
    printf '%s\n' "$backend_secret Secret 에 빠진 로그인 키를 더했습니다."
  else
    printf '%s\n' "$backend_secret Secret 에 필요한 값이 다 있어 건너뜁니다."
  fi
fi

# Secret 은 Pod 가 켜질 때만 읽으므로, 바꿨으면 이미 떠 있는 백엔드를 다시 켭니다.
if [ "$backend_changed" = yes ] &&
  [ -n "$(kubectl -n "$namespace" get deployment "$backend_secret" --ignore-not-found -o name)" ]; then
  kubectl -n "$namespace" rollout restart "deployment/$backend_secret"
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
