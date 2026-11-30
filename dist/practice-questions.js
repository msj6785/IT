// Parameterized exercises use deterministic cases so a question keeps its ID.
// Add future questions after this file, rather than changing these case counts.
{
  const k = path => 'https://kubernetes.io/docs/' + path + '/';
  const oc = path => 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.18/' + path;
  const man = (name, section) => 'https://man7.org/linux/man-pages/man' + section + '/' + name + '.' + section + '.html';
  const gnu = name => 'https://www.gnu.org/software/coreutils/manual/html_node/' + name + '-invocation.html';
  const rfc = number => 'https://www.rfc-editor.org/rfc/rfc' + number + '.html';
  const systemd = 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html';
  const bash = 'https://www.gnu.org/software/bash/manual/bash.html';
  const cli = oc('html/cli_tools/openshift-cli-oc');
  const routes = oc('html-single/ingress_and_load_balancing/configuring-routes');
  const machine = oc('html/machine_configuration/machine-configs-custom');
  const operator = oc('html/postinstallation_configuration/day-2-operations-for-openshift-container-platform-clusters');
  const supported = oc('html-single/support/index');
  const actions = [
    'web', 'api', 'catalog', 'cache', 'worker', 'report', 'search', 'billing',
    'checkout', 'inventory', 'alerts', 'portal', 'backup', 'ingest', 'metrics',
    'gateway', 'docs', 'sync', 'jobs', 'events', 'stream', 'profile',
  ];
  const name = index => actions[index % actions.length];
  const ns = index => ['dev', 'test', 'stage', 'apps'][index % 4];
  const address = octet => '192.0.2.' + octet;
  const ref = subcommand => k('reference/kubectl/generated/kubectl_' + subcommand);
  const get = ref('get'), logs = ref('logs');
  const service = k('concepts/services-networking/service');
  const resources = k('concepts/configuration/manage-resources-containers');
  const deploy = k('concepts/workloads/controllers/deployment');

  function row(type, prompt, choices, why, how, source, code = '') {
    const [correct, first, second, third] = choices.map(String);
    return [type, prompt, correct, first, second, why, how, code, third, source];
  }
  const network = [
    i => {
      const prefix = 25 + i % 5, size = 2 ** (32 - prefix);
      const start = Math.floor((24 + i * 7) / size) * size, host = start + 2 + Math.floor(i / 5);
      return row('이론', address(host) + '/' + prefix + '의 브로드캐스트 주소는?', [address(start + size - 1), address(start), address(start + size - 2), address(host)],
        '주소 블록은 ' + size + '개이고 시작 주소는 ' + address(start) + '입니다. 마지막 주소가 브로드캐스트입니다.', '마스크로 시작 주소를 구한 뒤 블록 크기에서 1을 빼 더합니다.', rfc(4632));
    },
    i => {
      const prefix = 20 + i % 10;
      const mask = Array.from({length: 4}, (_, j) => 256 - 2 ** (8 - Math.min(8, Math.max(0, prefix - j * 8)))).join('.');
      const neighbors = [-1, 1, 2].map(offset => Array.from({length: 4}, (_, j) => 256 - 2 ** (8 - Math.min(8, Math.max(0, prefix + offset - j * 8)))).join('.'));
      return row('이론', '/' + prefix + '를 포함해 ' + (32 - prefix) + '개 호스트 비트가 필요한 IPv4 서브넷의 점 표기 마스크는? (설계 ' + (i + 1) + ')', [mask, ...neighbors],
        '앞에서부터 ' + prefix + '비트를 1로 하고 뒤를 0으로 채웁니다.', '각 옥텟의 1 비트를 128, 64, 32, 16, 8, 4, 2, 1 순서로 합산합니다.', rfc(4632));
    },
    i => {
      const bytes = 1000 + 250 * i, seq = 50000 + 2000 * i;
      return row('이론', 'SEQ=' + seq + '부터 ' + bytes + '바이트를 순서대로 모두 받았다. 다음 TCP ACK 번호는?', [seq + bytes, seq, seq + bytes - 1, seq + bytes + 1],
        'ACK 번호는 다음에 받고 싶은 바이트의 시퀀스 번호입니다.', 'SYN/FIN이 없으며 앞서 빠진 바이트가 없다는 조건으로 계산합니다.', rfc(9293));
    },
    i => {
      const metric = 100 + i, octet = 10 + i;
      return row('명령어', address(octet) + '로 실제 선택되는 인터페이스와 소스 IP를 확인할 명령은?', ['ip route get ' + address(octet), 'ip link show', 'ip neigh show', 'ss -lnt'],
        'ip route get은 주어진 목적지에 대한 경로 결정을 조회합니다.', '출력에서 dev, src, via를 확인합니다.', man('ip-route',8), 'default via 192.0.2.1 dev eth0 metric ' + metric);
    },
    i => {
      const mbps = [20, 40, 80, 100, 200][i%5], ms = 15 + 5*i;
      const amount = mbps * ms;
      return row('이론', mbps + ' Mbit/s, RTT ' + ms + 'ms인 경로의 대역폭 지연 곱은?', [amount + ' kbit', amount * 8 + ' kbit', amount / 10 + ' kbit', amount * 1000 + ' kbit'],
        'Mbit/s에 ms를 곱하면 kbit로 환산됩니다. 따라서 ' + mbps + ' × ' + ms + ' = ' + amount + 'kbit입니다.', '비트와 바이트, ms와 초를 구분하여 같은 단위로 변환합니다.', rfc(7323));
    },
    i => {
      const port = 8100+i;
      return row('명령어', 'TCP ' + port + '번을 듣는 소켓만 확인하려면?', ["ss -ltn 'sport = :" + port + "'", "ss -lun 'sport = :" + port + "'", "ss -ltn 'sport = :" + (port+1) + "'", 'ip addr show'],
        'ss의 -t는 TCP, -l은 리스너, sport 조건은 로컬 포트를 선택합니다.', 'LISTEN 주소가 루프백 전용인지 함께 확인합니다.', man('ss',8));
    },
    i => {
      const type = ['AAAA','MX','TXT','PTR','CNAME'][i%5], host = name(i)+'.example.test';
      const intent = {AAAA:'IPv6 주소', MX:'메일 교환 호스트', TXT:'텍스트 데이터', PTR:'역방향 이름', CNAME:'별칭 대상'}[type];
      const command = type === 'PTR' ? 'dig -x '+address(30+i) : 'dig '+host+' '+type;
      return row('명령어', (type==='PTR'?address(30+i):host) + '의 DNS ' + intent + '를 조회할 명령은?', [command, 'dig '+host+' A', 'dig '+host+' SOA', 'dig '+host+' NS'],
        '이 조회에 사용하는 레코드는 '+type+'입니다. A는 IPv4 주소를 조회합니다.', '응답 헤더와 ANSWER SECTION을 함께 확인합니다.', type==='AAAA'?rfc(3596):rfc(1035));
    },
    i => {
      const type = i%2 ? 'UDP' : 'TCP', port = 9000+i, flags = i%2 ? '-lun' : '-ltn';
      return row('로그', '다음 출력 유형의 ' + port + '번 ' + type + ' 수신 소켓을 확인하기 좋은 명령은?', ["ss "+flags+" 'sport = :"+port+"'", "ss "+(i%2?'-ltn':'-lun')+" 'sport = :"+port+"'", "ss "+flags+" 'sport = :"+(port+2)+"'", 'ip route show default'],
        '소켓 유형 조건과 포트를 오류에 나온 프로토콜에 맞춥니다.', '리스닝 여부와 바인딩된 로컬 주소를 함께 확인합니다.', man('ss',8), type+' '+port+': local service check');
    },
    i => {
      const host = name(i)+'.example.test', ip = address(40+i);
      return row('옵션', host+'의 로그인 경로를 DNS 변경 전에 '+ip+'에서 확인할 명령은?', ['curl --resolve '+host+':443:'+ip+' https://'+host+'/login', 'curl https://'+ip+'/login', 'curl --resolve '+host+':80:'+ip+' https://'+host+'/login', 'curl --connect-timeout 3 https://'+host+'/login'],
        '--resolve의 호스트와 포트가 URL에 일치할 때 그 IP로 연결합니다.', 'TLS의 이름 검증에는 URL의 호스트 이름을 사용합니다.', 'https://curl.se/docs/manpage.html');
    },
    i => {
      const size = 40 + i*10, speed = [50,100,200,400][i%4];
      const secs = size / speed;
      return row('이론', speed+' Mbit/s 링크로 '+size+' MB를 보내는 이상적인 시간은? (1 MB = 8 Mbit)', [secs*8+'초', secs+'초', secs*4+'초', secs*16+'초'],
        size+' MB를 '+size*8+' Mbit로 바꾼 뒤 '+speed+' Mbit/s로 나눕니다.', '실제 전송에는 헤더, 재전송, 혼잡 등이 영향을 줍니다.', rfc(5136));
    },
    i => {
      const sourceIp = address(50+i), node = address(100+i), dest = address(200+i);
      return row('로그', '다음 캡처 두 줄에서 어떤 변환이 일어났는가? (흐름 '+(i+1)+')', ['출발지가 '+sourceIp+'에서 '+node+'로 바뀌었다.', '목적지가 '+dest+'에서 '+node+'로 바뀌었다.', '두 패킷의 목적지 포트가 달라졌다.', '두 패킷의 IP 주소가 모두 그대로다.'],
        '목적지 IP와 포트가 같고 출발지 주소가 달라졌으므로 SNAT에 해당합니다.', '같은 흐름을 변환 앞뒤에서 캡처했는지 시각과 목적지로 대조합니다.', rfc(2663), sourceIp+':41200 > '+dest+':443\n'+node+':41200 > '+dest+':443');
    },
  ];

  const linux = [
    i => {
      const u = [6,7,5,4][i%4], g = [0,4,5,6,7][i%5], o = i%3;
      const mode = ''+u+g+o;
      return row('옵션', 'chmod '+mode+' '+name(i)+'.sh에서 그룹에 적용되는 숫자 권한은?', [g, (g+1)%8, (g+2)%8, (g+3)%8],
        '숫자 권한은 소유자, 그룹, 기타 사용자 순입니다. 가운데 숫자가 '+g+'입니다.', '4=읽기, 2=쓰기, 1=실행을 더하고 ls -l과 비교합니다.', gnu('chmod'));
    },
    i => {
      const seconds = 5+i*2, file = name(i)+'.log';
      return row('명령어', file+'에서 마지막 '+seconds+'줄을 읽고 후속 로그를 계속 보려면?', ['tail -n '+seconds+' -f '+file, 'head -n '+seconds+' '+file, 'tail -n '+seconds+' '+file, 'wc -l '+file],
        '-n은 처음 보여 줄 줄 수, -f는 이후 따라가기를 켭니다.', '파일이 교체되는 로그 로테이션 환경이라면 tail -F도 확인합니다.', gnu('tail'));
    },
    i => {
      const unit = name(i)+'.service';
      return row('명령어', unit+'의 부팅 시작 설정을 확인하는 명령은?', ['systemctl is-enabled '+unit, 'systemctl is-active '+unit, 'systemctl get-default', 'systemctl list-jobs'],
        'is-enabled는 활성화 구성을, is-active는 현재 상태를 확인합니다.', '실행 상태와 다음 부팅 설정을 각각 확인합니다.', systemd);
    },
    i => {
      const pid = 830+i*73;
      return row('명령어', 'PID '+pid+'의 상태와 메모리 사용량 열을 선택해 출력하려면?', ['ps -p '+pid+' -o pid,stat,rss', 'ps -o pid,stat,rss', 'id '+pid, 'df -h /proc/'+pid],
        '-p가 PID를 선택하고 -o가 열을 정합니다. RSS는 상주 메모리 크기입니다.', '상태 값과 단위는 ps 매뉴얼에서 확인합니다.', man('ps',1));
    },
    i => {
      const dir = '/srv/'+name(i), inode = i%2===0;
      return row('로그', dir+'에서 파일 생성 실패 시 '+(inode?'inode가 남았는지':'파일시스템의 용량이 남았는지')+' 확인할 명령은?', [inode?'df -i '+dir:'df -h '+dir, inode?'df -h '+dir:'df -i '+dir, 'du -sh '+dir, 'free -h'],
        inode?'파일 생성에 inode가 필요합니다. IFree로 남은 개수를 확인합니다.':'df는 경로가 속한 마운트의 여유 용량을 표시합니다.', 'Avail 또는 IFree를 읽고 어떤 파일시스템인지 확인합니다.', gnu('df'), 'write: No space left on device');
    },
    i => {
      const unit = name(i)+'.service', count = i+3;
      return row('옵션', unit+'의 직전 부팅 로그 중 최신 '+count+'줄을 조회할 명령은?', ['journalctl -u '+unit+' -b -1 -n '+count, 'journalctl -u '+unit+' -b 0 -n '+count, 'journalctl -u '+unit+' -b -1 -f', 'journalctl --list-boots'],
        '-b -1은 직전 부팅, -n은 최신 줄 수, -u는 유닛을 선택합니다.', '부팅 로그의 보존 여부는 journalctl --list-boots로 확인합니다.', 'https://www.freedesktop.org/software/systemd/man/latest/journalctl.html');
    },
    i => {
      const log = name(i)+'.log';
      return row('이론', '작업 명령의 일반 출력과 오류를 기존 '+log+' 뒤에 같이 기록하는 구문은?', ['>> '+log+' 2>&1', '> '+log+' 2>&1', '2> '+log, '>> '+log+' 1>&2'],
        '>>로 표준 출력을 추가 모드로 열고, 뒤이어 2>&1로 표준 오류를 그 출력에 연결합니다.', '리디렉션 순서가 결과를 바꿀 수 있습니다.', bash);
    },
    i => {
      const dir = '/mnt/'+name(i);
      return row('로그', dir+'를 umount할 때 target is busy라면 점유 프로세스 조사에 맞는 명령은?', ['fuser -vm '+dir, 'df -i '+dir, 'chmod -v '+dir, 'grep -F '+dir+' /etc/hostname'],
        '-m은 파일시스템을 쓰는 프로세스를 확인하고 -v는 상세 출력합니다.', '작업 셸의 현재 디렉터리가 이 마운트 아래인지도 확인합니다.', man('fuser',1), 'umount: '+dir+': target is busy');
    },
    i => {
      const path = '/var/log/'+name(i), days = 1+i;
      return row('명령어', path+'에서 수정 후 '+days+'일이 채 지나지 않은 일반 파일을 찾으려면?', ['find '+path+' -type f -mtime -'+days, 'find '+path+' -type d -mtime -'+days, 'find '+path+' -type f -mtime +'+days, 'find '+path+' -type l -mtime -'+days],
        '-type f는 일반 파일을 고르고 -mtime의 음수 조건은 지정 일수보다 작은 값을 찾습니다.', '분 단위로 보려면 -mmin을 쓰고 날짜 계산 단위를 확인합니다.', man('find',1));
    },
    i => {
      const path = '/data/'+name(i);
      return row('명령어', path+'가 어느 원격 또는 로컬 스토리지에서 왔는지 바로 조회할 명령은?', ['findmnt -T '+path+' -o SOURCE,TARGET,FSTYPE', 'ls -ld '+path, 'du -sh '+path, 'systemctl list-timers'],
        'findmnt -T는 경로를 포함하는 마운트를 표시합니다.', 'SOURCE, TARGET, FSTYPE에서 원격 서버 정보와 NFS 여부를 읽습니다.', man('findmnt',8));
    },
    i => {
      const rows = 3+i, path=name(i)+'.log';
      return row('옵션', path+'에서 ERROR 직전 '+rows+'줄을 함께 보려면?', ['grep -B '+rows+' ERROR '+path, 'grep -A '+rows+' ERROR '+path, 'grep -C '+rows+' ERROR '+path, 'grep -m '+rows+' ERROR '+path],
        '-B는 앞쪽 문맥, -A는 뒤쪽 문맥, -C는 양쪽 문맥입니다.', '줄 번호가 필요하면 -n을 붙입니다.', 'https://www.gnu.org/software/grep/manual/grep.html');
    },
  ];

  const kubernetes = [
    i => {
      const milli = 150+25*i, replicas = 2+i%4, total=milli*replicas;
      return row('YAML', '아래 Deployment의 파드가 모두 올라왔을 때 앱 컨테이너 CPU requests 합계는? ('+name(i)+')', [total+'m', milli+'m', total*2+'m', (total+replicas)+'m'],
        '앱 컨테이너가 파드마다 '+milli+'m을 요청하므로 '+replicas+'개 합계는 '+total+'m입니다.', '파드마다 컨테이너가 하나이고 오버헤드가 없다는 조건입니다.', resources, 'replicas: '+replicas+'\n# 파드 템플릿의 단일 컨테이너\nresources:\n  requests:\n    cpu: '+milli+'m');
    },
    i => {
      const a=128+16*i, b=64+8*i, total=a+b;
      return row('YAML', '두 앱 컨테이너가 있는 '+name(i)+' 파드의 메모리 requests 합계는?', [total+'Mi', a+'Mi', b+'Mi', total*2+'Mi'],
        '같은 파드의 일반 앱 컨테이너 requests를 합산합니다. '+a+' + '+b+' = '+total+'Mi입니다.', '앱 컨테이너와 initContainer의 계산 방식은 별개로 확인합니다.', resources, name(i)+': '+a+'Mi\nsidecar: '+b+'Mi');
    },
    i => {
      const obj=name(i), namespace=ns(i), pod=obj+'-0';
      return row('로그', namespace+'의 '+pod+'에서 직전 컨테이너 인스턴스 로그를 보는 명령은?', ['kubectl -n '+namespace+' logs '+pod+' --previous', 'kubectl -n '+namespace+' logs '+pod+' --follow', 'kubectl describe node '+pod, 'kubectl -n '+namespace+' get svc '+obj],
        '--previous는 재시작 전 컨테이너의 로그를 요청합니다.', '멀티 컨테이너일 때는 -c로 이름을 지정합니다.', logs, pod+'   0/1   CrashLoopBackOff');
    },
    i => {
      const app=name(i), port=8000+i, nodePort=31000+i;
      return row('YAML', app+' Service에서 클러스터 내부 클라이언트가 Service 주소에 접속할 때 사용할 포트는?', [80+i, port, nodePort, 443],
        '내부에서 Service에 보낼 때 port를 사용합니다. targetPort는 백엔드 포트입니다.', 'kubectl get svc 출력에서 PORT(S)의 앞쪽 숫자를 확인합니다.', service, 'type: NodePort\nports:\n- port: '+(80+i)+'\n  targetPort: '+port+'\n  nodePort: '+nodePort);
    },
    i => {
      const app=name(i), namespace=ns(i);
      return row('명령어', namespace+'에서 '+app+' Service의 EndpointSlice만 확인할 명령은?', ['kubectl -n '+namespace+' get endpointslice -l kubernetes.io/service-name='+app, 'kubectl -n '+namespace+' get pods -l endpoint='+app, 'kubectl get nodes -l app='+app, 'kubectl -n '+namespace+' describe deployment '+app],
        'Service와 연결된 EndpointSlice에는 kubernetes.io/service-name 라벨이 붙습니다.', '주소와 포트를 확인하고 파드의 Ready 여부를 봅니다.', k('tasks/debug/debug-application/debug-service'));
    },
    i => {
      const obj=name(i), namespace=ns(i);
      return row('명령어', namespace+'의 '+obj+' 파드에서 Ready 조건을 최대 60초 기다리는 명령은?', ['kubectl -n '+namespace+' wait --for=condition=Ready pod/'+obj+' --timeout=60s', 'kubectl -n '+namespace+' logs '+obj+' --tail=60', 'kubectl -n '+namespace+' wait --for=delete pod/'+obj+' --timeout=60s', 'kubectl -n '+namespace+' get pod '+obj+' -o name'],
        'kubectl wait은 지정한 조건을 기다립니다. 여기서는 Pod의 Ready 조건입니다.', 'Pod phase와 Ready 조건은 별개의 값입니다.', ref('wait'));
    },
    i => {
      const obj=name(i), namespace=ns(i);
      return row('로그', namespace+'의 '+obj+' PVC가 다음 상태일 때 PVC 자체의 Events를 보려면?', ['kubectl -n '+namespace+' describe pvc '+obj, 'kubectl describe node '+obj, 'kubectl -n '+namespace+' logs '+obj, 'kubectl get svc -n '+namespace],
        'PVC의 Events로 프로비저닝 지연이나 스케줄링 대기 이유를 좁힐 수 있습니다.', '이어서 StorageClass와 관련 파드를 확인합니다.', k('concepts/storage/persistent-volumes'), obj+'   Pending   local-path');
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('옵션', nsName+'에서 app='+app+' 라벨의 파드만 자세한 표로 조회할 명령은?', ['kubectl -n '+nsName+' get pods -l app='+app+' -o wide', 'kubectl -n '+nsName+' get pods -o yaml', 'kubectl -n '+nsName+' get svc -l app='+app, 'kubectl get nodes -l app='+app],
        '-l이 라벨을 걸러 내며 -o wide는 파드 IP와 노드 등 추가 열을 표시합니다.', '실제 라벨이 맞는지 --show-labels로 확인합니다.', get);
    },
    i => {
      const app=name(i), nsName=ns(i), revision=2+i;
      return row('명령어', nsName+'의 '+app+' 배포에서 리비전 '+revision+'의 템플릿을 확인하려면?', ['kubectl -n '+nsName+' rollout history deploy/'+app+' --revision='+revision, 'kubectl -n '+nsName+' rollout status deploy/'+app, 'kubectl -n '+nsName+' get configmap '+app, 'kubectl -n '+nsName+' logs deployment/'+app],
        'rollout history는 이전 리비전을 조회합니다. --revision으로 조회 대상을 지정할 수 있습니다.', '현재 롤아웃 상태는 rollout status로 따로 확인합니다.', deploy);
    },
    i => {
      const app=name(i), wanted=3+i%5, ready=wanted-1-i%2;
      return row('로그', '다음 '+app+' Deployment에서 목표에 비해 Ready 파드가 몇 개 부족한가?', [wanted-ready, wanted, wanted+1, wanted+2],
        'READY 열은 Ready 개수/목표 복제본 수입니다. '+wanted+' - '+ready+'를 계산합니다.', 'kubectl describe deployment와 새 ReplicaSet의 파드 Events를 살펴봅니다.', deploy, 'NAME    READY  UP-TO-DATE\n'+app+'    '+ready+'/'+wanted+'    '+wanted);
    },
    i => {
      const app=name(i), min=5+2*i, hour=i%24;
      return row('YAML', app+' CronJob의 아래 스케줄은 지정된 시간대 기준 언제 실행되나?', [hour+'시 '+min+'분', ((hour+1)%24)+'시 '+min+'분', '매시 '+min+'분', '매일 '+hour+'시 정각'],
        'cron 표현식에서 앞의 두 필드는 분, 시 순입니다.', 'spec.timeZone이 있는지 함께 확인합니다.', k('concepts/workloads/controllers/cron-jobs'), 'schedule: "'+min+' '+hour+' * * *"');
    },
  ];

  const openshift = [
    i => {
      const app=name(i), nsName=ns(i);
      return row('명령어', nsName+' 프로젝트에서 '+app+' Route의 TLS 종료 방식과 대상 서비스를 함께 읽으려면?', ['oc -n '+nsName+' get route '+app+' -o yaml', 'oc -n '+nsName+' get svc '+app+' -o yaml', 'oc -n '+nsName+' get deploy '+app+' -o yaml', 'oc get ingresscontroller '+app],
        'Route의 spec.tls와 spec.to가 각각 TLS와 연결할 백엔드를 보여 줍니다.', 'spec.port도 함께 읽어 실제 전달 포트를 확인합니다.', routes);
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('로그', nsName+'의 '+app+' Route가 다음 상태일 때 라우터 수용 여부를 확인하는 필드는?', ['Route의 status.ingress.conditions', 'Deployment의 spec.replicas', 'Service의 spec.clusterIP', '노드의 status.capacity'],
        'Route가 라우터에 수용됐는지는 Admitted 조건에 표시됩니다.', 'oc -n '+nsName+' describe route '+app+'로 Reason과 Message까지 확인합니다.', routes, app+'.apps.example.test: HTTP 503');
    },
    i => {
      const app=name(i);
      const type = ['edge','reencrypt','passthrough'][i%3];
      const descriptions = ['라우터에서 TLS를 끝내고 백엔드로는 평문으로 전달한다.', '라우터에서 TLS를 종료하고 백엔드로 새 TLS 연결을 사용한다.', '백엔드에서 클라이언트와의 TLS를 종료한다.'];
      return row('YAML', app+' Route의 아래 TLS 설정에서 연결 방식은?', [descriptions[i%3], descriptions[(i+1)%3], descriptions[(i+2)%3], 'API 서버에서 TLS를 종료한다.'],
        type+'는 접속 구간에서 TLS가 어디서 끝나는지 결정합니다.', '라우트 TLS 유형과 백엔드 포트 프로토콜을 맞춰 확인합니다.', routes, 'spec:\n  tls:\n    termination: '+type);
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('명령어', nsName+'의 '+app+' 파드에 실제 적용된 SCC를 조회하려면?', ["oc -n "+nsName+" get pod "+app+" -o jsonpath='{.metadata.annotations.openshift\\.io/scc}'", 'oc get scc '+app+' -o name', 'oc -n '+nsName+' get rolebinding '+app, 'oc -n '+nsName+' get route '+app],
        '생성된 파드의 openshift.io/scc 어노테이션이 적용된 SCC 이름을 알려 줍니다.', '파드에 접근할 수 있으면 해당 어노테이션을 먼저 읽습니다.', oc('html/authentication_and_authorization/managing-pod-security-policies'));
    },
    i => {
      const pool=['worker','master','infra','storage'][i%4], node=pool+'-'+(i+1);
      return row('로그', '다음 '+node+'의 구성 적용 실패를 조사할 때 '+pool+' 풀의 상세 조건 조회는?', ['oc describe mcp '+pool, 'oc get route '+pool, 'oc get pvc -A', 'oc get pods -n '+pool],
        'MachineConfigPool의 Conditions에는 풀 업데이트 상태와 실패 단서가 나타날 수 있습니다.', 'Condition 이후에는 관련 노드 상태 및 machine-config-daemon 로그를 대조합니다.', machine, 'MCP='+pool+' node='+node+' degraded=True');
    },
    i => {
      const co=['authentication','ingress','network','monitoring','image-registry','dns','etcd','machine-config','console','service-ca','storage','kube-apiserver','kube-controller-manager','kube-scheduler','cloud-controller-manager','node-tuning','openshift-apiserver','openshift-controller-manager','operator-lifecycle-manager','marketplace'][i];
      return row('로그', co+' ClusterOperator가 Degraded라면 조건의 상세 메시지를 확인할 명령은?', ['oc describe clusteroperator '+co, 'oc get route '+co+' -A', 'oc get deployment '+co, 'oc get service '+co],
        'ClusterOperator 리소스의 상세 조건에서 Reason과 Message를 확인합니다.', 'Available, Progressing, Degraded를 함께 읽고 발생 시각과 로그를 대조합니다.', operator, co+'    Degraded=True');
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('옵션', nsName+'에서 '+app+' Deployment 로그를 최근 '+(20+i)+'줄로 제한할 명령은?', ['oc -n '+nsName+' logs deploy/'+app+' --tail='+(20+i), 'oc -n '+nsName+' logs deploy/'+app+' --previous', 'oc -n '+nsName+' logs deploy/'+app+' -f', 'oc -n '+nsName+' describe deploy/'+app],
        '--tail은 출력할 최신 로그 줄 수를 지정합니다.', '파드가 여럿이면 어느 파드 로그인지도 확인합니다.', cli);
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('명령어', nsName+'의 '+app+' ImageStream 태그와 참조 정보를 확인하려면?', ['oc -n '+nsName+' describe imagestream '+app, 'oc -n '+nsName+' describe route '+app, 'oc -n '+nsName+' describe pvc '+app, 'oc get scc '+app],
        'ImageStream의 태그는 해당 스트림 리소스에서 조회합니다.', '태그의 현재 이미지 참조가 원하는 digest를 가리키는지 봅니다.', oc('html/images/managing-image-streams'));
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('명령어', nsName+'에서 '+app+'라는 서비스 계정이 Pods를 조회할 수 있는지, 가장 직접적인 권한 확인은? (요청자는 impersonate 가능)', ['oc auth can-i list pods -n '+nsName+' --as=system:serviceaccount:'+nsName+':'+app, 'oc auth can-i list pods -n '+nsName, 'oc get serviceaccount '+app+' -n '+nsName, 'oc project '+nsName],
        '서비스 계정 사용자 이름을 --as에 넣으면 해당 신원으로 동작을 확인합니다.', '자기 권한과 서비스 계정 권한을 구분하고 대상 네임스페이스를 맞춥니다.', k('reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i'));
    },
    i => {
      const app=name(i), nsName=ns(i);
      return row('YAML', app+' 전용 IngressController가 아래 조건이라면 어느 라벨을 Route에 붙여야 하는가?', ['traffic='+nsName+'-'+app, 'traffic='+nsName, 'traffic='+app, 'app='+nsName+'-'+app],
        'routeSelector의 matchLabels에 설정된 키와 값이 Route의 메타데이터 라벨과 맞아야 합니다.', 'namespaceSelector가 따로 있다면 프로젝트 라벨도 확인합니다.', oc('html/ingress_and_load_balancing/configuring-ingress-cluster-traffic'), 'spec:\n  routeSelector:\n    matchLabels:\n      traffic: '+nsName+'-'+app);
    },
    i => {
      const name = 'worker-'+(i+1);
      return row('명령어', name+'에서 kubelet 유닛 로그를 oc CLI로 조회하는 명령은?', ['oc adm node-logs '+name+' -u kubelet', 'oc -n kube-system logs node/'+name, 'oc describe node '+name, 'oc adm node-logs '+name+' --path=kubelet'],
        'node-logs의 -u는 지정 노드의 시스템 저널 유닛을 선택합니다.', '노드 이름과 유닛 이름을 각각 확인한 뒤 장애 시각과 대조합니다.', supported);
    },
  ];

  const groups = [
    ['Network', 192, network],
    ['Linux', 209, linux],
    ['Kubernetes', 208, kubernetes],
    ['OpenShift', 214, openshift],
  ];
  for (let index = 0; index < 214; index++) {
    for (const [category, count, families] of groups) {
      if (index >= count) continue;
      const family = families[index % families.length];
      questions.push([category, ...family(Math.floor(index / families.length))]);
    }
  }
}
