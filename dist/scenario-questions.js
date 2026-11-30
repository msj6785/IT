// Each factory produces 50 stable cases. Keep the order and case count stable.
{
  const rfc = n => 'https://www.rfc-editor.org/rfc/rfc' + n + '.html';
  const man = (n, s) => 'https://man7.org/linux/man-pages/man' + s + '/' + n + '.' + s + '.html';
  const gnu = n => 'https://www.gnu.org/software/coreutils/manual/html_node/' + n + '-invocation.html';
  const k = p => 'https://kubernetes.io/docs/' + p + '/';
  const ref = n => k('reference/kubectl/generated/kubectl_' + n);
  const oc = p => 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.18/' + p;
  const routes = oc('html-single/ingress_and_load_balancing/configuring-routes');
  const cli = oc('html/cli_tools/openshift-cli-oc');
  const routeApi = oc('html/network_apis/route-route-openshift-io-v1');
  const ingress = oc('html/ingress_and_load_balancing/configuring-ingress-cluster-traffic');
  const mco = oc('html/machine_configuration/machine-configs-custom');
  const scc = oc('html/authentication_and_authorization/managing-pod-security-policies');
  const svc = k('concepts/services-networking/service');
  const deploy = k('concepts/workloads/controllers/deployment');
  const resources = k('concepts/configuration/manage-resources-containers');
  const probes = k('concepts/workloads/pods/probes');
  const volumes = k('concepts/storage/persistent-volumes');
  const systemctl = 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html';
  const journal = 'https://www.freedesktop.org/software/systemd/man/latest/journalctl.html';
  const curl = 'https://curl.se/docs/manpage.html';
  const grep = 'https://www.gnu.org/software/grep/manual/grep.html';
  const ns = i => ['dev', 'qa', 'stage', 'apps', 'ops'][i % 5];
  const app = i => ['api','batch','cache','db','edge','files','jobs','metrics','web','worker'][i % 10] + '-' + (i + 1);
  const pod = i => app(i) + '-0';
  const ip = last => '198.51.100.' + last;
  const row = (type, prompt, choices, explanation, check, source, code = '') => {
    const [correct, a, b, c] = choices.map(String);
    return [type, prompt, correct, a, b, explanation, check, code, c, source];
  };
  const minus = (value, unit) => [value, value - 1, value + 1, value + 3].map(n => n + unit);

  const network = [
    i => {
      const size = 4 * 2 ** (i % 4), base = Math.floor((i * 3 + 25) / size) * size;
      const cidr = 32 - Math.log2(size), address = ip(i * 3 + 25);
      return row('이론', address + '/' + cidr + '가 속한 IPv4 서브넷에서 마지막 사용 가능 호스트 주소는?', [ip(base+size-2), ip(base+size-1), ip(base), ip(base+size)],
        '네트워크 주소는 '+ip(base)+', 브로드캐스트는 '+ip(base+size-1)+'입니다. 마지막 호스트는 브로드캐스트 바로 앞입니다.', '이 문제는 일반 브로드캐스트 서브넷을 기준으로 합니다.', rfc(4632));
    },
    i => {
      const needed = 8 + i * 5, bits = Math.ceil(Math.log2(needed + 2)), prefix = 32 - bits;
      return row('이론', 'IPv4 호스트 '+needed+'대에 주소를 주는 가장 작은 일반 서브넷의 CIDR은?', ['/'+prefix,'/'+(prefix+1),'/'+(prefix-1),'/'+(prefix-2)],
        '호스트 비트 '+bits+'개면 네트워크·브로드캐스트 주소를 제외하고 '+(2**bits-2)+'개를 사용할 수 있습니다.', '한 단계 작은 서브넷이 요구량을 못 채우는지도 확인합니다.', rfc(4632));
    },
    i => {
      const start = 1000 + 700*i, length = 100+i, extra = 70+i;
      return row('이론', 'TCP 수신자가 다음 '+app(i)+' 흐름을 받았다. 빈 구간이 남은 상태의 누적 ACK는?', [start+length,start+length+extra,start,start+length+1],
        '누적 ACK는 아직 받지 못한 첫 바이트를 가리킵니다. 뒤쪽 세그먼트를 받았어도 빈 구간을 건너뛰지 않습니다.', 'SACK이 있더라도 누적 ACK의 의미는 같습니다.', rfc(9293), '기대 SEQ: '+start+'\n수신: SEQ='+start+', LEN='+length+'\n수신: SEQ='+(start+length+extra)+', LEN=40');
    },
    i => {
      const seconds=300+10*i, elapsed=20+2*i;
      return row('이론', app(i)+' DNS 응답의 TTL이 '+seconds+'초였다. '+elapsed+'초 뒤 같은 캐시에서 남은 TTL은? (상한 적용 없음)', minus(seconds-elapsed,'초'),
        '초기 TTL에서 지나간 시간을 뺍니다. 결과는 '+(seconds-elapsed)+'초입니다.', 'dig로 같은 해석기에 연속 요청해 TTL의 감소를 확인합니다.', rfc(1035));
    },
    i => {
      const initial=32+i, hops=1+i%7;
      return row('이론', 'IPv6 패킷의 Hop Limit이 '+initial+'이다. '+hops+'대의 라우터가 한 번씩 전달한 직후 값은?', minus(initial-hops,''),
        '라우터를 지나면 Hop Limit이 1씩 줄어듭니다.', '프레임을 중계하는 L2 스위치 수와 IP의 홉을 구분합니다.', rfc(8200));
    },
    i => {
      const packet=800+8*i, count=50+i;
      return row('이론', packet+'바이트 패킷을 '+count+'개 보냈을 때 헤더·재전송을 추가로 고려하지 않은 전송량은?', minus(packet*count*8,' bit'),
        '패킷 크기와 개수를 곱하고 바이트를 비트로 바꿉니다.', '네트워크 속도 단위가 bit/s인지 byte/s인지 확인합니다.', rfc(5136));
    },
    i => {
      const port=4000+i, path=app(i), tcp=i%2===0;
      const flags=tcp?'-tan':'-uan';
      return row('명령어', path+'의 '+port+'번 로컬 '+(tcp?'TCP':'UDP')+' 소켓을 연결·리스닝 상태 모두 포함해 조회하는 명령은?', ["ss "+flags+" 'sport = :"+port+"'", "ss "+(tcp?'-uan':'-tan')+" 'sport = :"+port+"'", "ss "+flags+" 'dport = :"+port+"'", 'ip route list'],
        '-a는 리스닝과 비리스닝 소켓을 포함합니다. sport는 로컬 포트, dport는 상대 포트 조건입니다.', '통신 프로토콜에 맞게 -t 또는 -u를 사용합니다.', man('ss',8));
    },
    i => {
      const port=8100+i, domain=app(i)+'.example.test', timeout=2+i%9;
      return row('옵션', domain+'의 '+port+' 포트에서 연결 단계만 '+timeout+'초로 제한하는 curl 명령은?', ['curl --connect-timeout '+timeout+' http://'+domain+':'+port,'curl --max-time '+timeout+' http://'+domain+':'+port,'curl --retry '+timeout+' http://'+domain+':'+port,'curl --max-redirs '+timeout+' http://'+domain+':'+port],
        '--connect-timeout은 연결이 성립할 때까지 시간을 제한합니다. --max-time은 전체 요청 시간을 제한합니다.', '응답까지 기다리는 시간을 따로 제한할 필요가 있는지 구분합니다.', curl);
    },
    i => {
      const port=8200+i, domain=app(i)+'.example.test';
      return row('명령어', domain+':'+port+'에서 HTTP 응답 헤더를 확인하되 본문 요청은 피하려면?', ['curl -I http://'+domain+':'+port,'curl -i http://'+domain+':'+port,'curl -s http://'+domain+':'+port,'curl -L http://'+domain+':'+port],
        '-I는 HTTP의 HEAD 요청을 사용합니다. -i는 GET 응답의 헤더와 본문을 함께 표시할 수 있습니다.', '서버가 HEAD를 허용하는지 상태 코드도 확인합니다.', curl);
    },
    i => {
      const ipAddress=ip(10+i), localPort=44000+i, port=443+i;
      return row('로그', '아래 ' + app(i) + ' 캡처에서 두 방향 중 무엇을 관찰했는가?', ['클라이언트 SYN과 서버 SYN-ACK','서버 SYN과 클라이언트 FIN','SYN 전송 없이 데이터 ACK만','양쪽 모두 RST'],
        '첫 패킷은 SYN, 반환 패킷은 SYN과 ACK가 함께 설정됐습니다.', '연결 시작이 끝났는지는 마지막 클라이언트 ACK도 확인해야 합니다.', rfc(9293), ipAddress+':'+localPort+' > 203.0.113.10:'+port+' Flags [S]\n203.0.113.10:'+port+' > '+ipAddress+':'+localPort+' Flags [S.]');
    },
    i => {
      const destination=40+i, prefix=25+i%3, block=2**(32-prefix), base=Math.floor(destination/block)*block;
      return row('로그', '아래 라우팅 테이블에서 '+ip(destination)+'에 적용될 인터페이스는?', ['eth2','eth1','eth0','lo'],
        '목적지가 모든 해당 경로에 포함될 때 가장 긴 프리픽스가 우선입니다.', 'ip route get으로 실제 경로 선택을 확인합니다.', man('ip-route',8), ip(base)+'/'+prefix+' dev eth2\n198.51.100.0/24 dev eth1\ndefault dev eth0');
    },
    i => {
      const serviceName=app(i), response=[401,403,404,405,502,503,504][i%7];
      const diagnoses={401:'인증 정보를 확인한다.',403:'요청은 이해됐지만 수행이 거부된 이유를 확인한다.',404:'요청 경로의 리소스를 찾을 수 있는지 확인한다.',405:'응답의 Allow 헤더로 허용 메서드를 확인한다.',502:'프록시가 받은 업스트림 응답을 조사한다.',503:'서비스가 일시적으로 처리 불가한 이유를 조사한다.',504:'업스트림의 응답 지연과 제한 시간을 조사한다.'};
      const codes=Object.keys(diagnoses);
      return row('로그', serviceName+'의 HTTP '+response+' 응답에서 상태 코드 의미에 맞는 첫 확인은?', [diagnoses[response],...[1,2,3].map(n=>diagnoses[codes[(i+n)%7]])],
        'HTTP '+response+' 상태의 의미를 바탕으로 해당 구간부터 점검합니다.', '상태 코드만으로 원인을 확정하지 말고 응답 헤더와 서버 로그도 확인합니다.', rfc(9110));
    },
    i => {
      const queried=app(i)+'.example.test', nameServer=ip(70+i);
      return row('명령어', nameServer+' DNS 서버에 '+queried+'의 IPv6 주소를 직접 질의하려면?', ['dig @'+nameServer+' '+queried+' AAAA','dig '+queried+' A','dig @'+nameServer+' '+queried+' MX','dig -x '+nameServer],
        '@는 질의할 DNS 서버를 선택하고 AAAA는 IPv6 주소 레코드입니다.', 'ANSWER와 실제로 응답한 SERVER를 함께 확인합니다.', rfc(3596));
    },
    i => {
      const client=ip(10+i), translated=ip(90+i), port=50000+i;
      return row('로그', app(i)+' 흐름에 대해 아래의 SNAT 이후 출발지 포트는?', [port+200,port,443,8443],
        '두 번째 줄에서 소스 IP와 포트가 변경되고 목적지는 유지됐습니다.', '서로 같은 연결을 비교할 때 시각과 변환 상태를 함께 확인합니다.', rfc(2663), client+':'+port+' > 203.0.113.5:443\n'+translated+':'+(port+200)+' > 203.0.113.5:443');
    },
    i => {
      const mtu=1200+4*i;
      return row('이론', 'IPv4 옵션과 TCP 옵션이 각각 없고 링크 MTU가 '+mtu+'바이트라면 단일 패킷의 TCP 데이터 최대 크기는?', [mtu-40,mtu-20,mtu,mtu-60],
        '기본 IPv4 헤더 20바이트와 기본 TCP 헤더 20바이트를 제외합니다.', '옵션이나 터널 헤더가 추가되면 유효한 데이터 공간은 줄어듭니다.', rfc(6691));
    },
  ];

  const linux = [
    i => {
      const owner=4+i%4, group=i%8, other=(i+3)%8;
      const bits=n=>[4,2,1].map((bit,j)=>n&bit?'rwx'[j]:'-').join('');
      return row('옵션', app(i)+' 일반 파일을 chmod '+owner+group+other+'로 변경하면 그룹 권한 표기는?', [group,group+1,group+2,group+3].map(n=>bits(n%8)),
        '가운데 숫자 '+group+'가 그룹의 읽기(4), 쓰기(2), 실행(1) 비트를 지정합니다.', 'ls -l에서 소유자 다음 3자리를 확인합니다.', gnu('chmod'));
    },
    i => {
      const mask=[0o022,0o027,0o077,0o002,0o032][i%5], mode=0o777&~mask;
      return row('이론', app(i)+' 프로세스가 umask '+mask.toString(8).padStart(3,'0')+'에서 권한 0777로 디렉터리를 만들면 적용되는 모드는? (기본 ACL 없음)', [mode,0o777,mode ^ 0o100,mode ^ 0o001].map(n=>'0'+n.toString(8)),
        '요청한 모드에서 umask가 지정한 비트를 끕니다.', '파일과 디렉터리는 프로그램이 요청하는 기본 모드부터 다를 수 있습니다.', man('umask',2));
    },
    i => {
      const block=4*2**(i%3), count=100+i;
      return row('옵션', 'dd에서 bs='+block+'K count='+count+'를 지정했다. 항상 블록 전체를 읽었다면 처리량은 몇 KiB인가?', minus(block*count,' KiB'),
        'K 접미사를 붙인 bs는 1024바이트 단위입니다. 블록 수와 블록 크기를 곱합니다.', '부분 블록과 EOF가 있으면 실제 읽은 양이 다를 수 있습니다.', gnu('dd'));
    },
    i => {
      const dir='/var/log/'+app(i), depth=1+i%4;
      return row('명령어', dir+'에서 시작점 기준 최대 깊이 '+depth+'까지 디렉터리만 찾는 명령은?', ['find '+dir+' -maxdepth '+depth+' -type d','find '+dir+' -mindepth '+depth+' -type d','find '+dir+' -maxdepth '+depth+' -type f','find '+dir+' -type l'],
        '-maxdepth로 탐색 범위를 제한하고 -type d로 디렉터리를 고릅니다.', '시작점 자체의 깊이는 0입니다.', man('find',1));
    },
    i => {
      const file=app(i)+'.log', limit=7+i;
      return row('옵션', file+'에서 ERROR가 일치한 줄을 최대 '+limit+'개만 출력하면서 줄 번호를 보려면?', ['grep -n -m '+limit+' ERROR '+file,'grep -n -A '+limit+' ERROR '+file,'grep -n -B '+limit+' ERROR '+file,'grep -v ERROR '+file],
        '-m은 일치한 줄 수를 제한하고 -n은 행 번호를 표시합니다.', '-A와 -B는 개수 제한이 아닌 문맥 출력입니다.', grep);
    },
    i => {
      const file=app(i)+'.log';
      return row('명령어', file+'의 로테이션으로 파일이 교체되더라도 같은 경로를 계속 따라가는 명령은?', ['tail -F '+file,'tail -f --follow=descriptor '+file,'tail -n 50 '+file,'head -n 50 '+file],
        'GNU tail의 -F는 이름 기준의 따라가기와 재시도를 사용합니다.', '파일 이름은 같아도 로테이션 전후 inode가 달라질 수 있습니다.', gnu('tail'));
    },
    i => {
      const unit=app(i)+'.service', minutes=10+i;
      return row('명령어', unit+'의 최근 '+minutes+'분에 발생한 warning 이상 로그를 조회할 명령은?', ["journalctl -u "+unit+" --since '"+minutes+" min ago' -p warning", 'journalctl -u '+unit+' -n '+minutes, 'journalctl -b -1 -u '+unit, 'journalctl -f -u '+unit],
        '--since는 시작 시각, -u는 유닛, -p warning은 warning 이상의 우선순위 필터입니다.', '로그 시각과 서버 시간대를 비교합니다.', journal);
    },
    i => {
      const unit=app(i)+'.service';
      return row('명령어', unit+'의 유닛 파일과 drop-in 내용을 한번에 확인하려면?', ['systemctl cat '+unit,'systemctl is-active '+unit,'systemctl list-timers '+unit,'journalctl -u '+unit],
        'systemctl cat은 유닛 구성 파일과 drop-in을 보여 줍니다.', '디스크의 변경을 systemd가 아직 읽지 않았다면 daemon-reload가 필요할 수 있습니다.', systemctl);
    },
    i => {
      const unit=app(i)+'.service';
      return row('명령어', unit+'가 실패 상태인지 셸에서 종료 코드로 확인하는 명령은?', ['systemctl is-failed '+unit,'systemctl is-enabled '+unit,'systemctl get-default','systemctl list-sockets'],
        'is-failed는 지정한 유닛 중 실패 상태가 있는지를 종료 코드로 보고합니다.', '실패 원인은 systemctl status와 journalctl을 함께 확인합니다.', systemctl);
    },
    i => {
      const dir='/srv/'+app(i);
      return row('옵션', dir+' 아래에서 다른 파일시스템으로 건너가지 않고 사용량 합계만 확인할 명령은?', ['du -shx '+dir,'du -ah '+dir,'df -i '+dir,'ls -ld '+dir],
        'du의 -x는 파일시스템 경계를 넘지 않고 -s는 합계만 표시합니다.', '별도 마운트된 하위 디렉터리가 포함되는지 확인합니다.', gnu('du'));
    },
    i => {
      const dir='/srv/'+app(i), pid=1200+i*11;
      return row('로그', dir+' 사용량은 줄지 않았는데 PID '+pid+'가 삭제한 로그를 계속 쥐고 있다. 다음 확인은?', ['lsof -a -p '+pid+' +L1','df -i '+dir,'ps -p '+pid+' -o lstart','ls -la '+dir],
        '삭제됐지만 열린 파일은 프로세스가 닫을 때까지 공간을 차지할 수 있습니다. +L1은 링크 수가 0인 열린 파일을 찾습니다.', 'lsof에서 크기와 프로세스를 확인하고 정상적인 로그 재열기 절차를 사용합니다.', man('lsof',8));
    },
    i => {
      const file='/etc/'+app(i)+'/app.conf';
      return row('명령어', file+'에 접근할 때 어느 상위 디렉터리의 권한이 부족한지 찾는 명령은?', ['namei -l '+file,'stat '+file,'df -h '+file,'tail -n 20 '+file],
        'namei -l은 경로 구성 요소별로 소유자와 모드를 표시합니다.', '디렉터리를 통과하려면 탐색 권한이 필요합니다.', man('namei',1));
    },
    i => {
      const x=500+i, y=100+i;
      return row('이론', app(i)+'의 동시 작업 수가 '+x+'에서 '+y+'로 줄었다. 셸 산술 확장에서 차이를 구하는 식은?', ['$(( '+x+' - '+y+' ))','$( '+x+' - '+y+' )','${'+x+'-'+y+'}','[ '+x+' - '+y+' ]'],
        '$(( ))는 Bash 산술식을 평가합니다. 차이는 '+(x-y)+'입니다.', '명령 치환 $( ) 및 테스트 [ ]와 구분합니다.', 'https://www.gnu.org/software/bash/manual/bash.html');
    },
    i => {
      const mount='/mnt/'+app(i);
      return row('로그', mount+'에서 스크립트에 x 권한이 있는데 실행이 거부됐다. noexec를 확인할 명령은?', ['findmnt -T '+mount+' -o TARGET,OPTIONS','du -sh '+mount,'ls -l '+mount,'df -i '+mount],
        '마운트 옵션 noexec는 해당 파일시스템에서 프로그램을 직접 실행하는 것을 제한할 수 있습니다.', '접근 권한과 해석기 오류 여부도 함께 확인합니다.', man('findmnt',8), './run.sh: Permission denied');
    },
    i => {
      const file=app(i)+'.log';
      return row('명령어', file+'의 내용을 바꾸지 않고 처음 10줄만 읽는 명령은?', ['head -n 10 '+file,'tail -n 10 '+file,'wc -l '+file,'grep -n 10 '+file],
        'head는 파일 시작 부분을 출력합니다.', '시간순 로그에서 마지막 10줄이 필요하면 tail을 사용합니다.', gnu('head'));
    },
  ];

  const kubernetes = [
    i => {
      const replicas=4+i%9, percent=[20,25,30,40,50][i%5], surge=Math.ceil(replicas*percent/100);
      return row('YAML', app(i)+' RollingUpdate에서 허용되는 추가 파드 수(maxSurge)는?', minus(surge,'개'),
        'maxSurge 백분율은 목표 복제본 수를 기준으로 곱하고 올림합니다.', '실제 롤아웃 중에는 종료 중 파드가 잠시 더 보일 수 있습니다.', deploy, 'replicas: '+replicas+'\nstrategy:\n  rollingUpdate:\n    maxSurge: '+percent+'%');
    },
    i => {
      const replicas=5+i%13, pct=[20,25,33,40][i%4], available=replicas-Math.floor(replicas*pct/100);
      return row('YAML', app(i)+' RollingUpdate의 maxUnavailable 허용치만 적용했을 때 배포 중 유지할 최소 가용 파드 수는?', minus(available,'개'),
        'maxUnavailable 백분율은 내림하며 목표 복제본에서 그 값을 뺍니다.', '롤아웃과 별개인 장애가 나면 실제 가용 파드 수는 더 줄 수 있습니다.', deploy, 'replicas: '+replicas+'\nstrategy:\n  rollingUpdate:\n    maxUnavailable: '+pct+'%');
    },
    i => {
      const budget=500+25*i, req=100+20*(i%5), capacity=Math.floor(budget/req);
      return row('이론', app(i)+' 네임스페이스의 남은 CPU requests 할당량이 '+budget+'m이고 파드마다 '+req+'m을 요청한다. 할당량만 보면 최대 몇 파드인가?', minus(capacity,'개'),
        '남은 요청량을 파드당 요청량으로 나누고 내림합니다.', 'ResourceQuota를 통과해도 스케줄링 조건과 노드의 가용량은 따로 적용됩니다.', k('concepts/policy/resource-quotas'));
    },
    i => {
      const a=160+i*9, init=300+i*10+(i%2 ? 256 : 0), appTotal=a*2;
      return row('이론', app(i)+'에 일반 initContainer 한 개가 '+init+'Mi, 앱 컨테이너 두 개가 각각 '+a+'Mi를 요청한다. 오버헤드가 없다면 유효한 메모리 요청량은?', minus(Math.max(init,appTotal),'Mi'),
        '일반 initContainer의 최대 요청과 앱 컨테이너 요청 합계를 비교해 큰 쪽을 씁니다.', '재시작 가능한 사이드카나 파드 오버헤드는 이 사례에서 제외합니다.', k('concepts/workloads/pods/init-containers'));
    },
    i => {
      const obj=pod(i), n=ns(i), c=i%2?'app':'proxy';
      return row('로그', n+'의 '+obj+'에서 '+c+' 컨테이너만 직전 인스턴스 로그를 볼 명령은?', ['kubectl -n '+n+' logs '+obj+' -c '+c+' --previous','kubectl -n '+n+' logs '+obj+' -c '+c,'kubectl -n '+n+' logs '+obj+' --all-containers','kubectl -n '+n+' describe pod '+obj],
        '-c로 컨테이너를 선택하고 --previous가 직전 실행 로그를 읽습니다.', 'Last State의 종료 사유와 로그 시각을 함께 확인합니다.', ref('logs'));
    },
    i => {
      const obj=app(i), n=ns(i), port=8080+i, svcPort=80+i;
      return row('YAML', n+' 프로젝트의 '+obj+' Service에 아래 매핑이 있다. 서버 앱이 리슨해야 할 대상 포트는?', [port,svcPort,port+1,30000+i],
        'targetPort는 Service가 트래픽을 전달할 대상 포트입니다.', '서버의 실제 리슨 포트와 EndpointSlice 포트도 일치하는지 확인합니다.', svc, 'ports:\n- port: '+svcPort+'\n  targetPort: '+port);
    },
    i => {
      const obj=app(i), n=ns(i), c=i%2?'worker':'proxy';
      return row('명령어', n+'의 '+obj+' 파드에서 '+c+' 컨테이너 안의 /etc/resolv.conf를 확인하려면?', ['kubectl -n '+n+' exec '+obj+' -c '+c+' -- cat /etc/resolv.conf','kubectl -n '+n+' logs '+obj+' -c '+c,'kubectl -n '+n+' describe pod '+obj,'cat /etc/resolv.conf'],
        'exec는 지정한 컨테이너에서 명령을 실행합니다. -- 뒤는 컨테이너에 넘기는 명령입니다.', '이미지에 cat이 없으면 컨테이너 내 사용 가능한 진단 방법을 확인합니다.', ref('exec'));
    },
    i => {
      const obj=app(i), n=ns(i);
      return row('명령어', n+'의 '+obj+' 파드에 어떤 노드가 배정됐는지 그 필드만 출력하려면?', ["kubectl -n "+n+" get pod "+obj+" -o jsonpath='{.spec.nodeName}'","kubectl -n "+n+" get pod "+obj+" -o jsonpath='{.status.podIP}'","kubectl -n "+n+" get pod "+obj+" -o jsonpath='{.metadata.name}'","kubectl -n "+n+" get pod "+obj+" -o name"],
        '파드에 배정된 노드 이름은 spec.nodeName에 있습니다.', '아직 스케줄되지 않은 파드는 이 값이 없을 수 있습니다.', k('reference/kubectl/jsonpath'));
    },
    i => {
      const obj=app(i), n=ns(i), key=i%2?'data':'app';
      return row('YAML', n+'의 '+obj+' 파드에서 아래 toleration만 보고 확실히 말할 수 있는 것은?', ['해당 '+key+' taint에 대한 NoSchedule 제약을 허용한다.',''+key+' 노드에 반드시 배치된다.','해당 노드의 taint를 자동 삭제한다.','NoExecute taint도 항상 허용한다.'],
        'toleration은 일치하는 taint의 제한을 허용하지만 특정 노드를 강제하지 않습니다.', '노드 강제가 필요하면 nodeSelector나 노드 어피니티 조건도 확인합니다.', k('concepts/scheduling-eviction/taint-and-toleration'), 'tolerations:\n- key: '+key+'\n  operator: Exists\n  effect: NoSchedule');
    },
    i => {
      const obj=app(i), n=ns(i), policy=i%2?'Retain':'Delete';
      return row('YAML', n+'의 '+obj+' PVC를 지웠을 때 아래 PV 정책의 의도는?', policy==='Retain'?['스토리지 자산은 관리자 회수 전까지 보존한다.','저장 장치도 함께 삭제한다.','PVC를 자동으로 계속 복구한다.','PV를 즉시 다른 PVC에 연결한다.']:['지원되는 프로비저너에서 PV와 저장 자산을 삭제한다.','PV를 Released로 남겨 자산을 보존한다.','PVC 삭제 요청을 무시한다.','볼륨을 읽기 전용으로 바꾼다.'],
        'PV 회수 정책이 PVC 삭제 후 자산 처리 방식을 정합니다.', '실제 볼륨 데이터가 중요하면 정책과 백업을 변경 전에 확인합니다.', volumes, 'persistentVolumeReclaimPolicy: '+policy);
    },
    i => {
      const obj=app(i), n=ns(i), port=8000+i;
      return row('로그', n+'의 '+obj+'에서 이 경고 후 파드 트래픽을 조사할 때 첫 확인은?', ['파드 Ready 상태와 /ready의 응답','Deployment의 리비전 번호','노드의 시간대만','PVC의 reclaimPolicy'],
        'readiness 실패는 Ready 조건에 영향을 줍니다. 일반 Service는 준비된 엔드포인트로 요청을 보냅니다.', '포트와 경로가 맞는지 및 EndpointSlice의 ready 조건을 확인합니다.', probes, 'Readiness probe failed: GET /ready on port '+port+' returned HTTP 503');
    },
    i => {
      const obj=app(i), n=ns(i);
      return row('명령어', n+'의 '+obj+' Job 완료 조건을 기다리는 명령은?', ['kubectl -n '+n+' wait --for=condition=complete job/'+obj,'kubectl -n '+n+' wait --for=condition=Ready job/'+obj,'kubectl -n '+n+' wait --for=delete job/'+obj,'kubectl -n '+n+' describe cronjob '+obj],
        'Job의 성공 완료는 Complete 조건으로 확인합니다.', '대기 중 실패하면 Job과 연결된 Pod의 이벤트를 봅니다.', ref('wait'));
    },
    i => {
      const obj=app(i), n=ns(i), policy=i%2?'Local':'Cluster';
      return row('YAML', n+'의 '+obj+' NodePort에 아래 정책을 적용했다. 외부 트래픽에서 엔드포인트 선택 범위는?', policy==='Local'?['요청을 받은 노드의 로컬 엔드포인트만 사용한다.','항상 다른 노드로 전달한다.','클러스터의 어느 엔드포인트든 사용한다.','노드마다 ClusterIP를 분리한다.']:['클러스터 내 준비된 엔드포인트로 전달할 수 있다.','요청을 받은 노드의 로컬 엔드포인트만 사용한다.','송신자와 같은 네임스페이스만 고른다.','라우터의 TLS 설정으로 결정한다.'],
        'externalTrafficPolicy는 외부 요청이 로컬과 전체 클러스터 중 어떤 엔드포인트 범위를 사용하는지 조정합니다.', 'Local인 경우 해당 노드에 엔드포인트가 있는지 확인합니다.', k('reference/networking/virtual-ips'), 'type: NodePort\nexternalTrafficPolicy: '+policy);
    },
    i => {
      const obj=app(i), n=ns(i), limit=100+i;
      return row('옵션', n+'의 '+obj+' 파드 로그에서 마지막 '+limit+'행을 시각과 함께 조회하려면?', ['kubectl -n '+n+' logs '+obj+' --tail='+limit+' --timestamps','kubectl -n '+n+' logs '+obj+' --since='+limit+'s','kubectl -n '+n+' logs '+obj+' --previous','kubectl -n '+n+' logs '+obj+' --follow'],
        '--tail로 줄 수, --timestamps로 줄의 시각 표시를 선택합니다.', '애플리케이션이 본문에도 직접 출력한 시각과 로그 수집 시각을 구분합니다.', ref('logs'));
    },
    i => {
      const obj=app(i), n=ns(i);
      return row('명령어', n+'의 '+obj+' Deployment에서 변경을 영구 적용하기 전에 현재 상태와 파일의 차이를 보려면?', ['kubectl -n '+n+' diff -f '+obj+'.yaml','kubectl -n '+n+' apply -f '+obj+'.yaml','kubectl -n '+n+' delete -f '+obj+'.yaml','kubectl -n '+n+' describe deployment '+obj],
        'kubectl diff는 적용 시 바뀔 리소스 내용을 비교해 보여 줍니다.', 'diff 결과를 확인하고 필요한 경우에만 apply를 실행합니다.', ref('diff'));
    },
  ];

  const openshift = [
    i => {
      const n=ns(i), obj=app(i), path='/'+obj, host=obj+'.apps.example.test';
      return row('YAML', n+' 프로젝트의 '+obj+' Route에 다음 호스트와 경로를 지정했다. 일치하는 요청은?', ['http://'+host+path,'http://other.apps.example.test'+path,'http://'+host+'/unrelated','http://other.apps.example.test/unrelated'],
        '호스트와 경로가 지정된 Route는 두 조건이 맞는 요청을 처리합니다.', '더 구체적인 Route가 있으면 라우터의 매칭 정책도 확인합니다.', routes, 'spec:\n  host: '+host+'\n  path: '+path);
    },
    i => {
      const n=ns(i), obj=app(i), yes=i%2===0;
      return row('YAML', n+'의 '+obj+' Route에서 이 HTTP 요청의 처리는?', [yes?'HTTPS로 리다이렉트한다.':'HTTP 접근을 허용하지 않는다.',yes?'HTTP 접근을 허용하지 않는다.':'HTTPS로 리다이렉트한다.','TCP 리스너의 포트를 변경한다.','라우트의 인증서 유효기간을 연장한다.'],
        'insecureEdgeTerminationPolicy의 Redirect는 HTTPS로 전환하고 None은 비보안 요청을 허용하지 않습니다.', 'curl -I로 상태 코드와 Location을 확인합니다.', routes, 'spec:\n  tls:\n    termination: edge\n    insecureEdgeTerminationPolicy: '+(yes?'Redirect':'None'));
    },
    i => {
      const n=ns(i), obj=app(i), primary=41+i, secondary=100-primary;
      return row('YAML', n+'의 '+obj+' Route에서 두 백엔드가 정상이고 새 연결이 가중치대로 분산될 때 '+obj+'-stable의 상대 비중은?', [primary+'%',(primary===secondary?primary-1:secondary)+'%','100%','0%'],
        '가중치 합이 100이므로 stable의 가중치가 그대로 목표 비중입니다. 개별 요청 분포는 장기적인 근사값으로 이해합니다.', '백엔드 정상 상태와 연결 유지 정책에 따라 실제 관측 비중은 다를 수 있습니다.', routeApi, 'to:\n  name: '+obj+'-stable\n  weight: '+primary+'\nalternateBackends:\n- name: '+obj+'-canary\n  weight: '+secondary);
    },
    i => {
      const n=ns(i), obj=app(i), port=i%2?'https':'web';
      return row('YAML', n+'의 '+obj+' Route에서 targetPort가 아래처럼 설정돼 있다면 무엇을 확인할까?', ['대상 Service가 가리키는 엔드포인트에 '+port+'라는 이름의 포트가 있는지','다른 프로젝트에 '+port+' 이름의 ConfigMap이 있는지','노드에 '+port+' 레이블이 있는지','이미지 태그 이름이 '+port+'인지'],
        '문자열로 설정한 Route targetPort는 엔드포인트의 이름 붙은 포트를 사용합니다.', 'Route와 Service, EndpointSlice의 포트 이름을 대조합니다.', routeApi, 'spec:\n  port:\n    targetPort: '+port);
    },
    i => {
      const n=ns(i), obj=app(i), sa=obj+'-sa';
      return row('명령어', n+'의 '+obj+' 파드가 어떤 서비스 계정으로 동작하도록 지정됐는지 단일 필드로 확인하려면?', ["oc -n "+n+" get pod "+obj+" -o jsonpath='{.spec.serviceAccountName}'","oc -n "+n+" get pod "+obj+" -o jsonpath='{.metadata.name}'",'oc -n '+n+' get serviceaccount '+sa,'oc -n '+n+' get svc '+obj],
        '파드에서 참조한 계정 이름은 spec.serviceAccountName에 있습니다.', '해당 계정의 권한과 파드에 적용된 SCC는 별도로 확인합니다.', k('concepts/security/service-accounts'));
    },
    i => {
      const n=ns(i), obj=app(i);
      return row('로그', n+'의 '+obj+' 배포가 아래 오류를 내며 Pod를 만들지 못했다. 가장 직접적인 조사 대상은?', ['해당 서비스 계정에 허용되는 SCC와 파드 securityContext','Route의 호스트와 DNS TTL','Service의 ClusterIP 대역','PVC에 적용된 reclaimPolicy'],
        'SCC 허용 범위와 파드 요청이 불일치하면 Pod admission 단계에서 거부될 수 있습니다.', 'ReplicaSet 또는 Deployment 이벤트의 구체적인 거절 이유를 먼저 읽습니다.', scc, 'FailedCreate: unable to validate against any security context constraint');
    },
    i => {
      const n=ns(i), obj=app(i), constraint=['restricted-v2','anyuid','nonroot-v2'][i%3];
      return row('명령어', n+'의 '+obj+' 파드에서 다음 어노테이션을 읽었다. '+constraint+' SCC 정의를 확인하는 명령은?', ['oc get scc '+constraint+' -o yaml','oc -n '+n+' get pod '+constraint,'oc -n '+n+' get route '+constraint,'oc get mcp '+constraint],
        '어노테이션 값이 파드에 적용된 SCC 이름입니다. SCC 자체는 클러스터 범위 리소스입니다.', 'runAsUser와 허용된 기능을 확인합니다.', scc, 'openshift.io/scc: '+constraint);
    },
    i => {
      const obj=app(i), hosts=3+i%8, applied=1+i%2;
      return row('로그', obj+' MachineConfigPool 출력에서 아직 업데이트되지 않은 노드는 몇 대인가?', minus(hosts-applied,'대'),
        'MACHINECOUNT에서 UPDATEDMACHINECOUNT를 뺍니다.', '업데이트된 수와 Ready인 수는 다른 의미이므로 각 열을 구분합니다.', mco, 'NAME        MACHINECOUNT  UPDATEDMACHINECOUNT\n'+obj+'     '+hosts+'             '+applied);
    },
    i => {
      const obj=app(i), paused=i%2===0;
      return row('YAML', obj+' MachineConfigPool의 아래 설정에서 새 렌더링 설정의 노드 반영은 어떤 상태인가?', [paused?'일시 중지돼 있다.':'이 플래그로 중지되지 않는다.',paused?'이 플래그로 중지되지 않는다.':'일시 중지돼 있다.','해당 풀의 노드가 모두 삭제된다.','라우터에서 인증서를 교체한다.'],
        'spec.paused의 true는 풀 업데이트를 멈춥니다. false만으로 실제 반영 완료를 보장하지는 않습니다.', '풀 조건과 UPDATEDMACHINECOUNT도 확인합니다.', mco, 'spec:\n  paused: '+paused);
    },
    i => {
      const obj=app(i), n=ns(i), ttl=24+i;
      return row('옵션', n+'의 '+obj+' 배포에서 최근 '+ttl+'분 로그만 조회하려면?', ['oc -n '+n+' logs deploy/'+obj+' --since='+ttl+'m','oc -n '+n+' logs deploy/'+obj+' --tail='+ttl,'oc -n '+n+' logs deploy/'+obj+' --previous','oc -n '+n+' get deployment '+obj+' -o yaml'],
        '--since는 상대 시간으로 로그 범위를 정합니다. --tail은 시간과 무관하게 행 수를 제한합니다.', '필요하면 --timestamps를 추가합니다.', cli);
    },
    i => {
      const obj=app(i), n=ns(i), tag=i%2?'candidate':'stable';
      return row('명령어', n+'의 '+obj+':'+tag+' ImageStreamTag를 조회하려면?', ['oc -n '+n+' get imagestreamtag '+obj+':'+tag,'oc -n '+n+' get imagestreamtag '+obj,'oc -n '+n+' get route '+obj,'oc -n '+n+' get deployment '+obj],
        'ImageStreamTag는 스트림 이름과 태그를 콜론으로 연결해 조회합니다.', '태그가 가리키는 이미지 참조와 다이제스트를 확인합니다.', oc('html/images/managing-image-streams'));
    },
    i => {
      const obj=app(i), n=ns(i);
      return row('명령어', n+' 프로젝트에서 '+obj+' Service에 연결된 엔드포인트 슬라이스만 조회하려면?', ['oc -n '+n+' get endpointslice -l kubernetes.io/service-name='+obj,'oc -n '+n+' get pods -l service='+obj,'oc -n '+n+' get route '+obj,'oc get endpointslice -l app='+obj],
        '자동으로 연동된 EndpointSlice는 서비스 이름 라벨을 사용합니다.', 'Route 503을 조사할 때 준비된 주소와 포트가 있는지 확인합니다.', k('tasks/debug/debug-application/debug-service'));
    },
    i => {
      const obj=app(i), label='team-'+ns(i);
      return row('YAML', obj+' IngressController 설정이 다음과 같다. 어느 리소스의 라벨을 확인해야 하나?', ['Route가 들어 있는 네임스페이스의 team 라벨','Route의 team 라벨만','Pod ServiceAccount의 team 어노테이션','노드의 team taint'],
        'namespaceSelector는 Route 자체가 아니라 Route가 속한 네임스페이스의 라벨을 검사합니다.', 'routeSelector가 함께 있으면 Route 라벨도 별도로 확인합니다.', ingress, 'spec:\n  namespaceSelector:\n    matchLabels:\n      team: '+label);
    },
    i => {
      const obj=app(i), n=ns(i), verb=i%2?'get':'list';
      return row('명령어', n+'에서 내 계정이 Route에 '+verb+' 동작을 할 수 있는지 확인하려면? (업무: '+obj+')', ['oc auth can-i '+verb+' routes.route.openshift.io -n '+n,'oc auth can-i '+verb+' pods -n '+n,'oc get route '+obj+' -n '+n,'oc whoami'],
        'auth can-i는 동작과 API 리소스를 받아 현재 주체의 권한을 확인하는 명령입니다.', 'get은 단건 읽기, list는 목록 조회 권한입니다.', k('reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i'));
    },
    i => {
      const obj=app(i), n=ns(i);
      return row('로그', n+'의 '+obj+'에서 아래 경고를 받았다. 이미지 다운로드 단계에서 첫 확인은?', ['이미지 참조와 그 레지스트리에 대한 pull 인증 설정','Route TLS 설정','CPU requests 값','MariaDB Service의 포트'],
        '이미지 풀에 실패했음을 나타냅니다. Events의 상세 오류에서 인증 실패, 경로·태그 오류, TLS 오류를 구분합니다.', 'oc -n '+n+' describe pod '+obj+'에서 Events를 읽습니다.', k('concepts/containers/images'), 'Warning  Failed  kubelet  Failed to pull image');
    },
  ];

  const groups = [
    ['Network', network], ['Linux', linux],
    ['Kubernetes', kubernetes], ['OpenShift', openshift],
  ];
  for (let scenario = 0; scenario < 50; scenario++) {
    for (let family = 0; family < 15; family++) {
      for (const [category, factories] of groups) {
        questions.push([category, ...factories[family](scenario)]);
      }
    }
  }
}
