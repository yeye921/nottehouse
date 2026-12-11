#!/bin/sh
# 만든 이미지로 서버를 바꾸고, 새 버전이 응답하는지 확인합니다. DEPLOY_ENV(dev|prod)를 받습니다.
set -eu

case "${DEPLOY_ENV:-}" in
  dev | prod) ;;
  *)
    printf '%s\n' 'DEPLOY_ENV 는 dev 또는 prod 여야 합니다.' >&2
    exit 1
    ;;
esac

read_image() {
  image=$(cat "$1")
  if ! printf '%s\n' "$image" | grep -Eq '^[a-z0-9.-]+(:[0-9]+)?(/[a-z0-9._-]+)+@sha256:[0-9a-f]{64}$'; then
    printf '%s\n' "$1 이미지 이름을 확인할 수 없습니다." >&2
    return 1
  fi
  printf '%s\n' "$image"
}

check_http() {
  response=$(curl --fail --silent --show-error --noproxy '*' --output /dev/null --write-out '%{http_code}' \
    --connect-timeout 3 --max-time 10 --retry 4 --retry-all-errors --retry-delay 2 --retry-max-time 40 "$1")
  printf '%s HTTP %s\n' "$1" "$response"
}

# 배포가 실패하면 원인을 파이프라인 화면에 남깁니다. 권한이 아직 없으면 그 사실만 적고 넘어갑니다.
show_failure() {
  printf '\n===== 배포 실패: %s 서버 상태 =====\n' "$DEPLOY_ENV"
  for app in backend front; do
    selector="app=$app-$DEPLOY_ENV"
    printf '\n--- %s Pod 상태 ---\n' "$app"
    kubectl --namespace "$K8S_NAMESPACE" get pods --selector "$selector" 2>&1 || true
    for pod in $(kubectl --namespace "$K8S_NAMESPACE" get pods --selector "$selector" \
      --output 'jsonpath={.items[*].metadata.name}' 2>/dev/null); do
      printf '\n--- %s 로그 (마지막 80줄) ---\n' "$pod"
      kubectl --namespace "$K8S_NAMESPACE" logs "$pod" --tail=80 2>&1 || true
      restarts=$(kubectl --namespace "$K8S_NAMESPACE" get pod "$pod" \
        --output 'jsonpath={.status.containerStatuses[0].restartCount}' 2>/dev/null || printf 0)
      if [ "${restarts:-0}" -gt 0 ]; then
        printf '\n--- %s 죽기 직전 로그 (마지막 80줄) ---\n' "$pod"
        kubectl --namespace "$K8S_NAMESPACE" logs "$pod" --previous --tail=80 2>&1 || true
      fi
    done
  done
  printf '\n--- 최근 이벤트 ---\n'
  kubectl --namespace "$K8S_NAMESPACE" get events --sort-by=.lastTimestamp 2>&1 | tail -30 || true
}

backend_image=$(read_image backend.image)
frontend_image=$(read_image frontend.image)
nginx_manifest=deploy/k8s/$DEPLOY_ENV-nginx.yaml
nginx_checksum=$(sha256sum "$nginx_manifest")
rendered_manifest=$(mktemp)
trap 'rm -f "$rendered_manifest"' EXIT
sed \
  -e 's|${BACKEND_IMAGE}|'"$backend_image"'|g' \
  -e 's|${FRONTEND_IMAGE}|'"$frontend_image"'|g' \
  -e 's|${NGINX_CONFIG_SHA}|'"${nginx_checksum%% *}"'|g' \
  "deploy/k8s/$DEPLOY_ENV.yaml" > "$rendered_manifest"

# 개발 서버는 main 의 최신 커밋만 올립니다. 그 사이 새 커밋이 들어왔으면 다음 파이프라인이 올립니다.
# 운영 서버는 지난 파이프라인의 버튼을 눌러 이전 버전으로 되돌릴 수 있게 이 확인을 하지 않습니다.
if [ "$DEPLOY_ENV" = dev ]; then
  if [ -n "${CI_SERVER_TLS_CA_FILE:-}" ]; then
    export GIT_SSL_CAINFO="$CI_SERVER_TLS_CA_FILE"
  fi
  git fetch --no-tags --depth=1 origin refs/heads/main
  if ! git diff --quiet "$CI_COMMIT_SHA" FETCH_HEAD -- backend/ frontend/ deploy/ .gitlab-ci.yml; then
    printf '%s\n' '최신 main 의 코드나 배포 설정이 달라 이 파이프라인의 배포를 멈춥니다.' >&2
    exit 1
  fi
fi

kubectl --namespace "$K8S_NAMESPACE" apply --server-side --field-manager=notteroom-ci \
  --dry-run=server -f "$nginx_manifest" -f "$rendered_manifest"
kubectl --namespace "$K8S_NAMESPACE" apply --server-side --field-manager=notteroom-ci \
  -f "$nginx_manifest" -f "$rendered_manifest"

service="http://front-$DEPLOY_ENV.$K8S_NAMESPACE.svc.cluster.local"
if ! {
  kubectl --namespace "$K8S_NAMESPACE" rollout status "deployment/backend-$DEPLOY_ENV" --timeout=5m &&
  kubectl --namespace "$K8S_NAMESPACE" rollout status "deployment/front-$DEPLOY_ENV" --timeout=5m &&
  check_http "$service/" &&
  check_http "$service/api/health" &&
  check_http "$service/api/products"
}; then
  show_failure
  exit 1
fi
