// Sample outputs are anonymized and reconstructed from observed lab incidents.
const incidents = [
  {
    title:'PVC Pending으로 웹 API 장애',
    summary:'새 DB 파드가 Pending이고 웹에서 API 요청이 502를 반환합니다.',
    source:'https://kubernetes.io/docs/concepts/storage/storage-classes/',
    steps:[
      ['웹 프록시에서 어떤 구간부터 확인할까?', 'connect() failed (111: Connection refused) while connecting to upstream\nGET /api/ready → 502', ['API 파드와 API Service의 엔드포인트 상태를 본다.','웹 파드 이미지를 즉시 다시 빌드한다.','브라우저의 DNS 캐시만 초기화한다.'], 'upstream 오류가 가리키는 API부터 확인해 웹과 API 사이를 좁힙니다.'],
      ['API readiness 로그가 DB 연결 실패를 보고한다. DB가 뜨지 않는 원인은?', 'db-0   Pending\ndata-db-0   Pending   longhorn\nPVC event: ExternalProvisioning\nlonghorn-system: No resources found', ['Longhorn StorageClass의 프로비저너가 없어 PV 생성이 대기 중이다.','DB 비밀번호가 틀렸다고 확정한다.','API Service의 NodePort가 충돌했다.'], 'PVC 이벤트와 Longhorn 파드 부재를 함께 확인합니다. 미바인딩 PVC를 교체해야 할 때는 실제 볼륨 연결 여부를 먼저 봅니다.'],
      ['홈랩용 StorageClass로 변경한 뒤 어떤 결과를 확인할까?', 'data-db-0   Bound   local-path\ndb-0   1/1   Running\napi   1/1   Running', ['NodePort에서 /api/ready를 호출하고 문제 제출이 저장되는지 확인한다.','웹의 HTML이 열리면 끝낸다.','DB 파드의 이름만 확인한다.'], '서비스 진입점에서 실제 요청까지 검증해야 복구 범위가 확인됩니다.'],
    ],
    notes:['기본 Longhorn StorageClass는 남아 있었지만 프로비저너가 동작하지 않아 PVC가 바인딩되지 않았다.','PVC의 ExternalProvisioning, 빈 VOLUME, longhorn-system 파드 없음.','PVC Bound → DB·API Ready → NodePort /api/ready 200 → 실제 제출 후 기록 확인.'],
  },
  {
    title:'NFS 마운트 접근 거부',
    summary:'백업 클라이언트에서 서버의 다른 경로를 마운트하니 access denied가 발생합니다.',
    source:'https://man7.org/linux/man-pages/man5/exports.5.html',
    steps:[
      ['실패 원인을 좁힐 첫 확인은?', 'mount.nfs: access denied by server while mounting 192.0.2.20:/root/backup', ['서버에서 exportfs -v를 실행해 내보낸 경로와 클라이언트 범위를 본다.','백업 파일을 지운다.','클라이언트 디스크를 포맷한다.'], '서버까지 요청이 왔으므로 우선 서버가 허용하는 export 경로와 클라이언트를 확인합니다.'],
      ['다음 결과를 보면 어떤 불일치가 있는가?', 'exportfs -v\n/backup  192.0.2.0/24(rw,sync,root_squash)\nrequested path: /root/backup', ['요청 경로는 /root/backup이고 서버가 내보낸 경로는 /backup이다.','rw 설정이 마운트 자체를 금지한다.','같은 이름의 로컬 디렉터리가 이미 있어서 접근 거부가 났다.'], '실제 export 경로와 클라이언트가 요청한 원격 경로가 달랐습니다.'],
      ['경로를 맞춘 다음 실제 백업 쓰기까지 검증하려면?', 'findmnt -T /mnt/backup\nSOURCE               FSTYPE\n192.0.2.20:/backup   nfs4', ['백업 프로세스와 같은 권한으로 승인된 테스트 디렉터리에 파일을 쓰고 다시 읽는다.','findmnt 출력만 확인한다.','다른 서버에서 ping만 실행한다.'], '마운트가 돼도 root squash나 디렉터리 권한 때문에 쓰기가 별도로 실패할 수 있습니다.'],
    ],
    notes:['클라이언트가 서버에 내보내지 않은 /root/backup을 요청했다.','exportfs -v에는 /backup만 표시됐다.','findmnt로 SOURCE를 확인한 뒤 백업 실행 계정으로 테스트 파일의 쓰기와 읽기를 검증한다.'],
  },
  {
    title:'Velero BSL Unavailable',
    summary:'MinIO를 다시 구성한 뒤 새 백업이 FailedValidation 상태로 남습니다.',
    source:'https://velero.io/docs/main/troubleshooting/',
    steps:[
      ['먼저 조회할 대상은?', 'NAME           STATUS             STORAGE LOCATION\ndaily-lab      FailedValidation   default', ['백업 describe의 검증 메시지와 default BSL 상태','NodePort의 포트 범위','복원 대상 네임스페이스의 앱 로그'], '요청이 검증 중 거절됐다면 우선 Backup의 검증 메시지와 BSL을 함께 봅니다.'],
      ['아래 오류가 가리키는 원인은?', 'BSL default: Unavailable\nStatus message: 404 NoSuchBucket', ['BSL이 요청한 버킷을 저장소에서 찾을 수 없다.','스토리지 자격 증명 오류로 반드시 확정된다.','PVC 스냅샷 플러그인이 모든 노드에서 정상이다.'], '응답이 NoSuchBucket이면 설정과 실제 버킷 존재를 대조합니다. 저장소 URL과 올바른 MinIO 인스턴스인지도 확인합니다.'],
      ['목적지 버킷을 맞춘 뒤 복구 검증을 끝내려면?', 'BSL default: Available\nbackup smoke-check: Completed', ['격리된 네임스페이스로 시험 복원해 필요한 리소스와 데이터를 확인한다.','Available만 봐도 볼륨 파일의 복원이 보장된다.','기존 백업들을 모두 삭제한다.'], '저장소 상태와 시험 복원 결과를 각각 확인해야 실제 복구 가능성을 판단할 수 있습니다.'],
    ],
    notes:['BSL이 참조한 MinIO 버킷이 없어 백업 검증이 실패했다.','Backup FailedValidation, default BSL Unavailable, 저장소 응답 404 NoSuchBucket.','BSL Available과 시험 백업 Completed를 확인한 뒤 격리된 복원으로 데이터까지 검증한다.'],
  },
  {
    title:'OpenShift reencrypt Route 503',
    summary:'라우트가 503을 반환하지만 백엔드 파드는 Ready입니다. TLS 장애 사례의 단서를 단계별로 확인합니다.',
    source:'https://docs.redhat.com/en/documentation/openshift_container_platform/4.18/observability/ingress_and_load_balancing/routes',
    steps:[
      ['DNS나 클라이언트 쪽보다 먼저 어느 구간을 좁힐까?', 'HTTP/1.1 503 Service Unavailable\nRoute Admitted=True\nService endpoints: 10.254.2.31:8443 ready', ['라우터에서 준비된 백엔드로 연결하는 구간을 조사한다.','Route가 수용되지 않았다고 판단한다.','Service 엔드포인트가 없다고 결론 내린다.'], 'Route 수용과 엔드포인트 존재는 확인됐습니다. 라우터 로그를 바탕으로 백엔드 연결을 조사합니다.'],
      ['아래 모의 로그를 읽고 무엇을 대조할까?', 'termination: reencrypt\nbackend TLS handshake failed: certificate verify failed', ['Route의 destination CA와 백엔드가 실제 내보내는 인증서 체인을 대조한다.','브라우저의 쿠키 값과 Deployment 라벨을 대조한다.','PVC의 용량과 보존 정책을 바꾼다.'], 'reencrypt는 라우터에서 백엔드로 새로운 TLS 연결을 맺습니다. 검증 실패가 있는 구간과 인증서 발급 체인을 비교합니다.'],
      ['체인 설정을 맞춘 뒤 어디에서 최종 확인할까?', 'backend TLS handshake: ok\nGET https://app.apps.example.test/health → 200', ['Route 주소로 실제 앱 요청을 보내고 라우터에 동일한 오류가 재발하지 않는지 본다.','백엔드 파드 Ready만 확인한다.','인증서 파일 이름이 맞는지만 확인한다.'], 'Route 경유 응답과 라우터의 백엔드 연결 오류 모두 확인합니다.'],
    ],
    notes:['이 모의 사례에서는 라우터가 reencrypt 백엔드의 인증서 체인을 검증하지 못했다.','Route Admitted·Endpoint Ready, 라우터 백엔드 TLS 인증서 검증 실패.','신뢰 체인을 대조한 뒤 외부 Route에서 실제 요청 성공과 라우터 오류 소멸을 확인한다.'],
  },
  {
    title:'Harbor 이미지 다운로드 실패',
    summary:'Harbor에 이미지를 올렸지만 새 Deployment가 ImagePullBackOff 상태입니다.',
    source:'https://kubernetes.io/docs/concepts/containers/images/',
    steps:[
      ['오류 원인을 구체적으로 확인할 방법은?', 'infra-web   0/1   ImagePullBackOff', ['kubectl describe pod로 Events의 이미지 풀 실패 메시지를 확인한다.','앱 컨테이너 안에서 curl을 실행한다.','NodePort를 임의로 바꾼다.'], '컨테이너가 시작되기 전의 오류이므로 먼저 이벤트를 확인합니다.'],
      ['아래 단서에 맞는 조치는?', 'Failed to pull image harbor.lab.local/project/web:1.0\ndial tcp 192.0.2.20:443: connect: connection refused\n정상 Harbor 접속 주소: harbor.lab.local:30772', ['이미지 참조에 올바른 레지스트리 포트를 맞추고 pull Secret도 해당 주소용인지 확인한다.','DB 비밀번호를 바꾼다.','현재 이미지를 무조건 latest로 변경한다.'], '기본 HTTPS 포트로 접근했으나 실제 레지스트리 엔드포인트는 다른 포트입니다.'],
      ['수정 후 무엇을 확인할까?', 'Successfully pulled image harbor.lab.local:30772/project/web:1.0\ninfra-web   1/1   Running', ['Deployment 롤아웃 완료 후 서비스 접속도 검증한다.','Harbor 프로젝트 목록만 본다.','실패한 옛 파드를 계속 수동으로 지운다.'], '이미지 다운로드 이후 readiness와 실제 앱 요청까지 확인합니다.'],
    ],
    notes:['이미지 참조에 Harbor의 실제 NodePort가 빠져 기본 HTTPS 포트로 연결했다.','Pod Events의 :443 connection refused와 정상 접속 주소 :30772가 달랐다.','태그·포트·Secret 확인 → 롤아웃 → 파드 Ready → 서비스 실제 응답 확인.'],
  },
];

let incidentIndex = null, incidentStep = 0, incidentChoice = null, incidentCorrect = 0, incidentComplete = false;
let incidentNotes = {};
try { incidentNotes = JSON.parse(localStorage.getItem('infra-drill-incident-notes') || '{}') ?? {}; } catch {}

function incidentLab() {
  if (incidentIndex === null) return '<section class="card"><h2>장애 사례</h2>'+incidents.map((item,index)=>
    '<div class="list-row"><div><strong>'+escape(item.title)+'</strong><p>'+escape(item.summary)+'</p></div><button class="secondary" data-incident="'+index+'">실습 시작</button></div>'
  ).join('')+'</section>';
  const item=incidents[incidentIndex];
  const header='<section class="card question"><button class="secondary" data-incident-action="back">← 사례 목록</button><h2 id="incident-title" tabindex="-1">'+escape(item.title)+'</h2>';
  if (incidentStep >= item.steps.length) {
    const labels=['원인 한 줄','근거가 된 출력','복구 확인 방법'];
    const saved=incidentNotes[incidentIndex] ?? [];
    return header+'<p>첫 선택 기준 '+incidentCorrect+' / '+item.steps.length+' 정답</p><form id="incident-notes">'+labels.map((label,index)=>
      '<label class="incident-note">'+label+'<textarea required maxlength="1500" name="note-'+index+'" rows="2">'+escape(saved[index]??'')+'</textarea></label>'
    ).join('')+'<button class="primary" type="submit">정리 저장 · 예시 답안 보기</button></form>'
      +(incidentComplete?'<div class="response" id="incident-result" tabindex="-1">'+labels.map((label,index)=>'<p><b>'+label+'</b> · '+escape(item.notes[index])+'</p>').join('')+'<p>작성 내용은 이 브라우저에 저장됩니다.</p></div>':'')
      +'<p><a class="source" href="'+item.source+'" target="_blank" rel="noopener noreferrer">공식 문서 보기 ↗</a></p></section>';
  }
  const [prompt, code, options, why]=item.steps[incidentStep];
  // Move the correct answer between positions without changing it after selection.
  const rotation=(incidentIndex+incidentStep+1)%options.length;
  const choices=options.map((_,index)=>(index+rotation)%options.length);
  return header+'<p class="counter">단계 '+(incidentStep+1)+' / '+item.steps.length+'</p><h3>'+escape(prompt)+'</h3><pre><code>'+escape(code)+'</code></pre><div class="options">'+
    choices.map((choice,index)=>'<button class="option '+(incidentChoice!==null?(choice===0?'good':choice===incidentChoice?'bad':''):'')+'" data-incident-choice="'+choice+'" '+(incidentChoice!==null?'disabled':'')+'><b>'+('ABC'[index])+'</b>'+escape(options[choice])+'</button>').join('')+'</div>'
    +(incidentChoice!==null?'<div class="response" id="incident-feedback" tabindex="-1"><strong>'+(incidentChoice===0?'정답입니다':'다른 부분을 확인해 보세요')+'</strong><p>'+escape(why)+'</p><button class="primary" data-incident-action="next">'+(incidentStep+1===item.steps.length?'장애 정리하기':'다음 단서')+'</button></div>':'')+'</section>';
}
function handleIncidentButton(dataset) {
  if (dataset.incident !== undefined) {
    incidentIndex=Number(dataset.incident); incidentStep=0; incidentChoice=null; incidentCorrect=0; incidentComplete=false;
    render('#incident-title'); return true;
  }
  if (dataset.incidentChoice !== undefined && incidentChoice===null) {
    incidentChoice=Number(dataset.incidentChoice);
    if (incidentChoice===0) incidentCorrect++;
    render('#incident-feedback'); return true;
  }
  if (dataset.incidentAction==='next') {
    incidentStep++; incidentChoice=null; render('#incident-title'); return true;
  }
  if (dataset.incidentAction==='back') {
    incidentIndex=null; render('[data-incident]'); return true;
  }
  return false;
}
function finishIncident(form) {
  const values=new FormData(form);
  incidentNotes[incidentIndex]=[0,1,2].map(index=>String(values.get('note-'+index)).trim());
  if (incidentNotes[incidentIndex].some(note=>!note)) return;
  try {
    localStorage.setItem('infra-drill-incident-notes',JSON.stringify(incidentNotes));
  } catch {
    $('storage-status').textContent='브라우저에 정리를 저장할 수 없습니다.';
  }
  incidentComplete=true;
  render('#incident-result');
}
