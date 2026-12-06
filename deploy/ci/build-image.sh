#!/bin/sh
# GitLab 이 이미지를 만들어 Nexus 에 올립니다. IMAGE_COMPONENT(backend|frontend)와 IMAGE_REPOSITORY 를 받습니다.
# cell_sports 의 같은 스크립트를 따랐습니다.
set +x
set -eu

if ! printf '%s\n' "$NEXUS_REGISTRY" | grep -Eq '^[a-z0-9][a-z0-9.-]*(:[0-9]+)?$'; then
  printf '%s\n' 'NEXUS_REGISTRY에는 호스트명과 선택 포트만 지정합니다.' >&2
  exit 1
fi

: "${NEXUS_USERNAME:?GitLab 변수에 Nexus 게시 계정(NEXUS_USERNAME)을 넣어야 합니다}"
: "${NEXUS_PASSWORD:?GitLab 변수에 Nexus 게시 계정의 비밀번호(NEXUS_PASSWORD)를 넣어야 합니다}"
export DOCKER_CONFIG=/kaniko/.docker
mkdir -p "$DOCKER_CONFIG"
trap 'rm -f "$DOCKER_CONFIG/config.json"' EXIT
rm -f "$DOCKER_CONFIG/config.json"
registry_auth=$(printf '%s:%s' "$NEXUS_USERNAME" "$NEXUS_PASSWORD" | base64 | tr -d '\r\n')
(umask 077; printf '{"auths":{"%s":{"auth":"%s"}}}\n' "$NEXUS_REGISTRY" "$registry_auth" > "$DOCKER_CONFIG/config.json")
unset registry_auth NEXUS_USERNAME NEXUS_PASSWORD

umask 022
/kaniko/executor \
  --context "dir://$CI_PROJECT_DIR/$IMAGE_COMPONENT" \
  --dockerfile "$CI_PROJECT_DIR/deploy/$IMAGE_COMPONENT.Dockerfile" \
  --destination "$NEXUS_REGISTRY/$IMAGE_REPOSITORY:$CI_COMMIT_SHA-$CI_JOB_ID" \
  --image-name-with-digest-file "$CI_PROJECT_DIR/$IMAGE_COMPONENT.image"
