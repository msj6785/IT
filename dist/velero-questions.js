// 20 practice families with 50 stable cases each.
{
  const base = 'https://velero.io/docs/main/';
  const families = [
    ['로그','{b}가 FailedValidation이고 BSL에 다음 메시지가 있다. 먼저 볼 것은?', '설정한 버킷 이름과 실제 버킷의 존재','PV nodeAffinity','Deployment 복제본 수','CronJob의 시작 시간','NoSuchBucket은 요청한 버킷을 찾지 못했음을 뜻합니다.','kubectl -n velero describe backupstoragelocation {n}', 'troubleshooting','404 NoSuchBucket'],
    ['명령어','{b} 백업의 리소스별 상세 상태를 보려면?', 'velero backup describe {b} --details','velero backup get','velero restore get','kubectl -n {n} get pvc','backup describe --details로 선택한 백업을 자세히 조회합니다.','에러의 리소스 이름과 유형을 확인합니다.','troubleshooting'],
    ['명령어','{b} 백업의 실행 로그를 직접 읽으려면?', 'velero backup logs {b}','velero backup describe {b}','velero restore describe {b}','velero schedule get','backup logs는 해당 백업의 작업 로그를 조회합니다.','실패 객체, 시각, 요청 ID가 있는지 확인합니다.','troubleshooting'],
    ['옵션','{b}에 {n} 네임스페이스만 포함할 옵션은?', '--include-namespaces {n}','--exclude-namespaces {n}','--include-resources {n}','--storage-location {n}','include-namespaces는 백업할 네임스페이스 범위를 지정합니다.','describe에서 실제 포함 범위를 확인합니다.','resource-filtering'],
    ['옵션','{b}에 {n} 네임스페이스만 제외할 옵션은?', '--exclude-namespaces {n}','--include-namespaces {n}','--exclude-resources {n}','--storage-location {n}','exclude-namespaces는 이름이 같은 네임스페이스를 제외합니다.','클러스터 범위 리소스의 포함 여부도 함께 봅니다.','resource-filtering'],
    ['옵션','{b} 백업의 보존 기간을 {d}일로 정하려면?', '--ttl {h}h','--ttl {d}h','--schedule {h}h','--wait {d}','Go duration에서 하루를 24h로 계산합니다.','backup describe의 Expiration을 확인합니다.','how-velero-works'],
    ['옵션','복원 작업에서 원본 백업 {b}를 지정하는 옵션은?', '--from-backup {b}','--from-schedule {b}','--storage-location {b}','--include-namespaces {b}','restore create의 --from-backup에 백업 이름을 넣습니다.','작업 완료 후 대상의 리소스와 데이터를 검사합니다.','restore-reference'],
    ['옵션','{b}의 {n} 네임스페이스를 {n}-recovery로 복원하려면?', '--namespace-mappings {n}:{n}-recovery','--namespace-mappings {n}-recovery:{n}','--exclude-namespaces {n}','--from-schedule {n}-recovery','namespace-mappings는 원본:대상 순서입니다.','이름이 달라지면 앱 내부의 참조도 확인합니다.','restore-reference'],
    ['YAML','아래 {b} 설정의 오브젝트 백업 대상은?', 'BackupStorageLocation {n}','VolumeSnapshotLocation {n}','PVC {n}','모든 BSL에 동시에 저장','storageLocation은 오브젝트 백업을 저장할 BSL을 가리킵니다.','kubectl -n velero get backupstoragelocation {n} -o yaml','locations','spec:\n  storageLocation: {n}'],
    ['이론','{b}의 오브젝트 저장소와 별도로, 지원되는 스냅샷 플러그인의 위치를 설정하는 리소스는?', 'VolumeSnapshotLocation','PodVolumeRestore','StorageClass','Schedule','VSL은 지원되는 볼륨 스냅샷 플러그인의 위치 설정을 담습니다.','CSI 등 실제 사용 방식의 위치 설정을 확인합니다.','locations'],
    ['로그','{b}의 아래 상태에서 복원 전에 가장 중요한 확인은?', '실패한 리소스와 필수 데이터가 포함됐는지','백업 태그 문자열만','노드 수만','대상 PVC부터 삭제','PartiallyFailed는 오류가 있었음을 뜻합니다. 필요한 데이터가 살아 있는지 점검해야 합니다.','describe --details와 backup logs를 함께 봅니다.','troubleshooting','Phase: PartiallyFailed\nErrors: {d}'],
    ['명령어','{b}에 속한 File System Backup 볼륨 작업만 조회하려면?', 'kubectl -n velero get podvolumebackups -l velero.io/backup-name={b}','kubectl -n velero get podvolumerestores','kubectl -n {n} get service','velero schedule get','PodVolumeBackup은 파일시스템 볼륨 백업의 진행을 기록합니다.','작업 메시지와 해당 node-agent 로그를 확인합니다.','file-system-backup'],
    ['YAML','FSB 기본 적용 모드에서 {n} 파드의 cache 볼륨을 제외할 앤노테이션은?', 'backup.velero.io/backup-volumes-excludes: cache','backup.velero.io/backup-volumes: cache','velero.io/backup-name: cache','velero.io/skip-namespace: cache','기본 FSB 모드의 제외 앤노테이션은 파드 볼륨 이름을 받습니다.','마운트 경로 대신 spec.volumes.name을 확인합니다.','file-system-backup'],
    ['명령어','{n} 복구 후 {b}라는 복원 작업의 상세 상태를 보려면?', 'velero restore describe {b} --details','velero backup describe {b} --details','velero schedule get','velero backup logs {b}','restore describe는 복원 작업의 상태를 보여 줍니다.','복원 대상 앱이 기대한 데이터를 실제로 읽는지 검증합니다.','restore-reference'],
    ['이론','다른 클러스터에서 {b}를 복원하면서 공유 BSL을 ReadOnly로 두는 목적은?', '공유 위치에 백업 쓰기 등의 변경을 제한한다.','모든 복원 Pod를 읽기 전용으로 바꾼다.','백업 TTL을 무제한으로 만든다.','원본 스케줄을 삭제한다.','읽기 전용 위치는 기존 백업을 읽되 해당 위치에 대한 변경을 제한합니다.','복원 전에 저장소 접근과 백업 호환성을 확인합니다.','migration-case'],
    ['YAML','{b}에 연결된 아래 BSL에서 버킷 안의 오브젝트 경로를 구분하는 값은?', '{n}/daily','{n}-bucket','velero','ReadWrite','prefix가 버킷 내부 오브젝트 키 앞부분을 구분합니다.','버킷과 prefix를 모두 대조합니다.','api-types/backupstoragelocation','spec:\n  objectStorage:\n    bucket: {n}-bucket\n    prefix: {n}/daily'],
    ['로그','{b}의 오브젝트 스토리지 요청이 아래 오류를 보였다. 먼저 볼 축은?', '자격 증명과 실패한 버킷 API 권한','NodePort 범위','파드 CPU limit','PVC 파일시스템 종류','AccessDenied의 정확한 원인은 실패한 API와 적용 정책에 따라 달라집니다.','서버 로그의 요청 ID와 BSL 자격 증명을 대조합니다.','troubleshooting','403 AccessDenied'],
    ['로그','{b} 업로드 완료 요청에 아래 오류가 났다. 원인을 좁힐 첫 방법은?', '같은 요청 ID의 저장소 로그와 업로드 오류를 비교한다.','스케줄 빈도를 늘린다.','API 버전을 즉시 내린다.','백업을 성공으로 처리한다.','오류 코드만으로 네트워크 문제와 저장소 장애를 구분할 수 없습니다.','발생 시각, 요청 ID, 서버 및 저장소 상태를 확인합니다.','troubleshooting','CompleteMultipartUpload: 400 IncompleteBody'],
    ['이론','{b}가 Completed로 끝났다. 복구 준비를 검증할 방법은?', '격리된 환경에서 시험 복원하고 데이터와 앱 동작을 확인한다.','Completed 상태만 확인한다.','Backup 오브젝트 이름만 확인한다.','오브젝트 스토리지의 파일 개수만 센다.','백업 실행 성공과 복원 성공은 별도 단계입니다.','복원 후 핵심 데이터와 사용자 기능을 시험합니다.','restore-reference'],
    ['옵션','{b}에서 PV 오브젝트 종류만 제외하려면?', '--exclude-resources persistentvolumes','--exclude-namespaces persistentvolumes','--include-resources persistentvolumes','--storage-location persistentvolumes','리소스 제외는 오브젝트 범위에 적용됩니다.','볼륨 데이터의 FSB나 스냅샷 정책도 별도로 봅니다.','resource-filtering'],
  ];
  const apps = ['web','api','db','cache','jobs','metrics','files','search','ops','logs'];
  for (let index=0; index<50; index++) {
    const namespace=apps[index%apps.length]+'-'+(index+1);
    const values={n:namespace,b:'daily-'+namespace,d:index+2,h:(index+2)*24};
    const fill = value => value.replace(/\{([nbdh])\}/g, (_,key)=>values[key]);
    for (const [type,prompt,correct,a,b,c,explanation,check,source,code=''] of families) {
      questions.push(['Velero',type,fill(prompt),fill(correct),fill(a),fill(b),fill(explanation),fill(check),fill(code),fill(c),base+source+'/']);
    }
  }
}
