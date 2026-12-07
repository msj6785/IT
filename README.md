# 인프라 드릴

Network, Linux, Kubernetes, OpenShift, Docker, Velero를 분야별 1,000문제씩 총 6,000문제 연습하는 한국어 사지선다 퀴즈입니다. 각 문제의 정답 확인 화면에서 해설, 확인 방법, 관련 공식 문서를 볼 수 있습니다.

```bash
python3 -m http.server 8000 --directory dist
```

[로컬 사이트](http://localhost:8000)에서는 브라우저에 기록을 저장합니다. 쿠버네티스 배포에서는 MariaDB에 개인 학습 기록을 저장합니다.

## 문항 출처

네트워크관리사, 리눅스마스터, 정보통신기사, 정보보안기사, 정보처리기사의 공개 검정 안내와 출제기준을 주제 선정에 참고했습니다. 문항과 해설은 직접 작성했으며, 각 해설에서는 해당 기술의 참조 문서를 확인할 수 있습니다.

- [ICQA 네트워크관리사](https://www.icqa.or.kr/cn/page/network)
- [KAIT 리눅스마스터](https://kait.or.kr/user/MainMenuList.do?cateSeq=5&menuSeq=119&tabId=6)
- [KCA 정보통신·정보보안 출제기준](https://www.cq.or.kr/qh_cusgm10_001.do)
- [Q-Net 정보처리기사](https://www.q-net.or.kr/crf005.do?id=crf00503&jmCd=1320)

## Harbor 이미지 빌드 및 업로드

Git 저장소 루트에서 실행합니다. 이미지 주소와 태그를 변경하면 `deploy/kustomization.yaml`에도 같은 값을 넣습니다.

```bash
REGISTRY=harbor.lab.local:30772
IMAGE="$REGISTRY/ocl-project"
WEB_TAG=1.9.1
API_TAG=1.9.0

podman login "$REGISTRY" &&
podman build -f deploy/frontend.Dockerfile -t "$IMAGE/infra-drill-web:$WEB_TAG" . &&
podman build -f backend/Dockerfile -t "$IMAGE/infra-drill-api:$API_TAG" . &&
podman push "$IMAGE/infra-drill-web:$WEB_TAG" &&
podman push "$IMAGE/infra-drill-api:$API_TAG"
```

## Kubernetes 배포

기존 설치를 업데이트할 때는 이미 생성된 네임스페이스와 Secret을 재사용합니다. MariaDB 볼륨과 DB 비밀번호를 유지하세요.

새로 설치할 때는 `infra-drill` 네임스페이스를 만들고 Harbor 이미지 풀 Secret `harbor-secret`을 생성합니다. 다음 예시는 기존 Secret에 레지스트리 포트까지 포함한 인증 정보가 있을 때 사용할 수 있습니다.

```bash
kubectl create namespace infra-drill
kubectl -n news-ns get secret harbor-secret -o json |
  jq '{apiVersion:"v1",kind:"Secret",metadata:{name:"harbor-secret"},type,data}' |
  kubectl -n infra-drill create -f -
```

새 설치의 DB Secret은 다음처럼 생성합니다. `APP_USERNAME`은 로그인 입력란에 쓰던 계정 이름이며 기존 학습 기록을 찾는 키로 사용합니다.

```bash
(
  umask 077
  config_file=$(mktemp) || exit 1
  trap 'rm -f "$config_file"' EXIT
  {
    printf 'APP_USERNAME=bravo\n'
    printf 'DB_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    printf 'MARIADB_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)"
  } > "$config_file"
  kubectl -n infra-drill create secret generic infra-drill-config --from-env-file="$config_file"
)
```

`local-path` StorageClass가 동작하는 홈랩 기준입니다. MariaDB는 2Gi PVC에 저장합니다.

```bash
kubectl apply -k deploy/
kubectl -n infra-drill rollout status deployment/infra-drill-api
kubectl -n infra-drill rollout status deployment/infra-drill-web
kubectl -n infra-drill get pods,pvc,svc
```

집 내부망에서 `http://192.168.56.102:31708`에 접속합니다. 네트워크에서 NodePort에 도달하는 기기는 로그인 없이 기록을 조회하고 수정할 수 있으므로 인터넷에 포트를 공개하지 마세요.

이전에 생성한 앱 전용 Ingress와 TLS Secret은 `kubectl -n infra-drill delete ingress infra-drill --ignore-not-found` 및 `kubectl -n infra-drill delete secret infra-drill-tls --ignore-not-found`로 정리합니다.

문제를 추가할 때는 `dist/question-ids.json`의 끝에 같은 순서로 고유 ID를 추가하고 두 이미지를 같은 릴리스로 빌드합니다.

## 일일 학습 목표

일일 목표는 5문제부터 50문제까지 5문제 단위로 선택합니다. 기존 목표가 6~9문제였다면 현재 목표는 10문제로 올림합니다. 완료된 출석과 과거 풀이 이력은 당시 값으로 보관합니다.

## 복습 일정

정답을 제출한 뒤 **복습하기**를 선택한 문제만 자동 복습에 등록됩니다. 마지막 풀이일부터 한국 시간 기준 1일, 2일, 3일, 7일, 30일 간격으로 출제되며 이후에는 30일 간격을 사용합니다. **복습하지 않기**를 선택하거나 기본값으로 두면 자동 복습에 나오지 않습니다. 기존에 풀었던 문제도 자동 등록하지 않습니다.

## Android 앱

인프라 드릴 APK는 홈랩의 웹 화면과 MariaDB 기록을 사용하는 Android 앱입니다. 앱에서 **서버 주소**를 눌러 노드의 내부 IPv4 또는 Tailscale IPv4와 NodePort를 지정할 수 있습니다. 초기값은 `http://192.168.56.102:31708/`입니다. 집 PC가 VirtualBox Host-only 네트워크를 쓰는 경우 휴대폰에서는 Tailscale로 연결한 노드의 IPv4 주소를 입력합니다.

직접 빌드할 때는 Android Studio에서 `android/`를 열고 SDK 35를 설치한 뒤 Debug APK를 빌드합니다. Android SDK 35, JDK 17 이상, Gradle 8.11.1 환경에서는 아래 명령도 사용할 수 있습니다.

```bash
cd android
gradle :app:assembleDebug
```

APK는 `app/build/outputs/apk/debug/app-debug.apk`에 생성됩니다. APK를 설치한 뒤 앱에서 지정하는 서버의 학습 기록을 사용합니다. 앱은 서버 접속이 가능한 동안 문제를 불러오고 제출합니다.

## 오답 복습

학습 기록의 날짜별 풀이 내역에서 오답 해설을 열어 틀린 이유를 선택하면 오답 복습에서 같은 분야의 문제를 추천합니다. 온라인에서는 오답 이유가 MariaDB에 저장됩니다.

**전체 출석**에서는 일일 목표를 달성한 모든 날짜와 총 출석일을 확인할 수 있습니다. 정답 제출 후 **이 문제 출제 제외**를 누르면 해당 문제를 다시 출제하지 않습니다. 기존 풀이 기록과 즐겨찾기 해설은 열람할 수 있습니다.
