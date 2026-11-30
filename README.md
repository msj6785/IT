# 인프라 드릴

Network, Linux, Kubernetes, OpenShift를 연습하는 한국어 사지선다 퀴즈입니다. 각 문제의 정답 확인 화면에서 해설, 확인 방법, 관련 공식 문서를 볼 수 있습니다.

```bash
python3 -m http.server 8000 --directory dist
```

[로컬 사이트](http://localhost:8000)에서 실행합니다. 즐겨찾기와 학습 기록은 사용하는 브라우저에 저장됩니다.

문제는 `dist/questions.js`와 `dist/more-questions.js`에 있습니다. 기존 즐겨찾기와 학습 기록이 같은 문제를 가리키도록 새 문항은 문제 은행 끝에 추가합니다.

## Harbor와 Kubernetes에 올리기

Kubernetes 모드에서는 Nginx가 정적 파일과 API를 같은 주소로 제공합니다. FastAPI는 로그인, 즐겨찾기, 날짜별 풀이와 출석 기록을 MariaDB에 저장합니다. 현재 학습 계정은 Secret으로 지정한 개인용 계정 1개입니다.

### 1. Harbor 이미지 빌드 및 업로드

아래는 Git 저장소 루트에서 실행합니다. 프로젝트 `ocl-project`를 쓰며, 주소나 태그를 변경하면 `deploy/kustomization.yaml`에도 같은 값을 넣습니다.

```bash
REGISTRY=harbor.lab.local
PROJECT=ocl-project
TAG=1.0.0
podman login "$REGISTRY"
podman build -f deploy/frontend.Dockerfile -t "$REGISTRY/$PROJECT/infra-drill-web:$TAG" .
podman build -f backend/Dockerfile -t "$REGISTRY/$PROJECT/infra-drill-api:$TAG" .
podman push "$REGISTRY/$PROJECT/infra-drill-web:$TAG"
podman push "$REGISTRY/$PROJECT/infra-drill-api:$TAG"
```

### 2. 네임스페이스와 Secret 생성

`harbor-secret`이 `news-ns`에 있고 같은 Harbor 프로젝트에 대한 pull 권한이 있는 경우 아래처럼 새 네임스페이스에 복사할 수 있습니다. Secret이 다른 네임스페이스에 있으면 출발지 이름을 바꾸세요.

```bash
kubectl create namespace infra-drill
kubectl -n news-ns get secret harbor-secret -o json |
  jq '{apiVersion:"v1", kind:"Secret", metadata:{name:"harbor-secret"}, type, data}' |
  kubectl -n infra-drill create -f -
```

배포 전에 아래 명령을 Bash에서 한 번 실행합니다. 생성한 로그인 비밀번호는 따로 보관합니다.

```bash
(
  umask 077
  config_file=$(mktemp)
  trap 'rm -f "$config_file"' EXIT
  read -r -s -p '학습 로그인 비밀번호: ' app_password
  printf '\n'
  test -n "$app_password" || exit 1
  {
    printf 'APP_USERNAME=bravo\n'
    printf 'APP_PASSWORD=%s\n' "$app_password"
    printf 'DB_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    printf 'MARIADB_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    printf 'SESSION_SECRET=%s\n' "$(openssl rand -hex 32)"
  } > "$config_file"
  kubectl -n infra-drill create secret generic infra-drill-config --from-env-file="$config_file"
)
```

### 3. 배포 및 접속

```bash
kubectl get storageclass
kubectl apply -k deploy/
kubectl -n infra-drill get pods,pvc,svc
kubectl -n infra-drill rollout status deployment/infra-drill-api
kubectl -n infra-drill rollout status deployment/infra-drill-web
```

MariaDB는 2Gi PVC를 써서 파드가 재생성되어도 데이터를 유지합니다. 기본 StorageClass로 동적 프로비저닝할 수 있어야 합니다. 기본 클래스가 없는 클러스터라면 배포 전에 `volumeClaimTemplates`에 사용할 StorageClass를 지정하거나 그 PVC에 맞는 PV를 준비하세요. 기존 MariaDB를 사용한다면 앱 전용 DB와 사용자를 먼저 만들고, API의 DB 환경 변수 및 Secret을 실제 서버에 맞춘 뒤 내장 DB StatefulSet과 Service를 제외하세요.

Ingress를 사용하려면 `infra-drill.lab.local`을 Ingress Controller로 해석되게 설정하고, 해당 호스트용 인증서와 키로 TLS Secret을 생성합니다.

```bash
kubectl -n infra-drill create secret tls infra-drill-tls --cert=./tls.crt --key=./tls.key
kubectl -n infra-drill apply -f deploy/ingress.yaml
```

브라우저에서 `https://infra-drill.lab.local`에 접속해 `bravo`로 로그인합니다. 호스트나 IngressClass 이름이 다르면 `deploy/ingress.yaml`을 수정하세요.

Ingress 구성 전 로컬에서 잠깐 확인하려면 API Deployment의 `COOKIE_SECURE`를 임시로 `false`로 바꾸고 포트포워딩합니다. 확인이 끝나면 `kubectl apply -k deploy/`로 복구합니다.

```bash
kubectl -n infra-drill set env deploy/infra-drill-api COOKIE_SECURE=false
kubectl -n infra-drill rollout status deploy/infra-drill-api
kubectl -n infra-drill port-forward svc/infra-drill-web 8080:80
```

`http://localhost:8080`에서 확인합니다. 기존 정적 사이트의 브라우저 기록은 주소별로 따로 저장됩니다. 정적 사이트에서 JSON으로 내보내고 새 배포에서 로그인 후 가져오면 DB에 병합됩니다.

문항을 추가할 때 `dist/question-ids.json`의 끝에도 같은 순서로 고유 ID를 추가하고 두 이미지를 같은 릴리스로 빌드합니다.
