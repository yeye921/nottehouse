#!/bin/sh
# 서버가 Nexus 에서 이미지를 내려받을 수 있게 notteroom-nexus Secret 의 인증 값을 넣습니다.
set +x
set -eu

: "${NEXUS_USERNAME:?GitLab 변수에 Nexus 계정(NEXUS_USERNAME)을 넣어야 합니다}"
: "${NEXUS_PASSWORD:?GitLab 변수에 Nexus 계정의 비밀번호(NEXUS_PASSWORD)를 넣어야 합니다}"
auth=$(printf '%s:%s' "$NEXUS_USERNAME" "$NEXUS_PASSWORD" | base64 | tr -d '\r\n')
unset NEXUS_USERNAME NEXUS_PASSWORD
config=$(printf '{"auths":{"%s":{"auth":"%s"}}}' "$NEXUS_REGISTRY" "$auth" | base64 | tr -d '\r\n')

if ! printf '{"apiVersion":"v1","kind":"Secret","metadata":{"name":"notteroom-nexus"},"type":"kubernetes.io/dockerconfigjson","data":{".dockerconfigjson":"%s"}}\n' "$config" |
  kubectl -n "$K8S_NAMESPACE" apply --server-side --field-manager=notteroom-ci --force-conflicts -f - >/dev/null 2>&1; then
  printf '%s\n' 'Nexus 이미지 인증을 넣지 못했습니다. 처음 설정(deploy/bootstrap.sh)을 했는지 확인합니다.' >&2
  exit 1
fi
printf '%s\n' 'notteroom-nexus 이미지 인증 등록 완료'
