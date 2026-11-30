// 신규 문항은 이 목록의 끝에 추가합니다. 기존 위치는 기록과 연결되어 있습니다.
{
  const rfc = id => 'https://www.rfc-editor.org/rfc/rfc' + id + '.html';
  const man = (name, section) => 'https://man7.org/linux/man-pages/man' + section + '/' + name + '.' + section + '.html';
  const core = name => 'https://www.gnu.org/software/coreutils/manual/html_node/' + name + '-invocation.html';
  const k8s = path => 'https://kubernetes.io/docs/' + path + '/';
  const red = path => 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.18/' + path;
  const owasp = name => 'https://cheatsheetseries.owasp.org/cheatsheets/' + name + '_Cheat_Sheet.html';
  const sql = page => 'https://www.postgresql.org/docs/current/' + page + '.html';
  const git = page => 'https://git-scm.com/docs/' + page;
  const add = category => rows => {
    for (const [type, prompt, correct, wrongA, wrongB, wrongC, explanation, check, source, code = ''] of rows) {
      questions.push([category, type, prompt, correct, wrongA, wrongB, explanation, check, code, wrongC, source]);
    }
  };
  const dns = rfc(1035), tcp = rfc(9293), http = rfc(9110), systemd = 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html';
  const cli = red('html/cli_tools/openshift-cli-oc');
  const imageStream = red('html/images/managing-image-streams');
  const project = red('html/building_applications/projects');
  const ingress = red('html-single/ingress_and_load_balancing/configuring-routes');
  const addNetwork = add('Network');
  addNetwork([
    ['이론','IPv4 데이터그램의 TTL을 라우터가 줄이는 이유는?', '라우팅 루프에서 패킷이 끝없이 돌지 않게 하기 위해', '오류 난 프레임을 자동 복원하기 위해', '목적지의 TCP 윈도우를 줄이기 위해', 'DNS 응답을 더 오래 보관하기 위해', '라우터를 지날 때 TTL이 감소하고 0에 도달하면 해당 패킷을 버립니다.', '경로 확인 도구가 TTL을 다르게 주는 방식과 연결해 보세요.', rfc(1812)],
    ['이론','IPv6의 Hop Limit은 IPv4의 어떤 필드와 역할이 비슷한가?', 'TTL', 'Protocol', 'Total Length', 'Identification', '각 홉에서 남은 전달 횟수를 줄입니다.', 'IPv6 헤더에서 Next Header와 Hop Limit의 차이를 확인합니다.', rfc(8200)],
    ['이론','DHCPv4로 주소를 처음 빌릴 때 일반적인 메시지 순서는?', 'Discover → Offer → Request → ACK', 'Offer → Discover → ACK → Request', 'Discover → Request → Offer → ACK', 'Request → Discover → ACK → Offer', '클라이언트가 서버를 찾고 제안을 받은 뒤 주소를 요청하면 서버가 임대를 확인합니다.', 'DHCP 로그를 볼 때 Discover에 Offer가 뒤따르는지부터 확인합니다.', rfc(2131)],
    ['이론','DNS MX 레코드에 우선순위 10과 20이 있으면 어느 쪽이 먼저 선호되는가?', '우선순위 숫자가 10인 서버', '우선순위 숫자가 20인 서버', '호스트 이름이 더 긴 서버', 'TTL이 더 짧은 서버', 'MX의 preference 숫자가 낮을수록 우선합니다.', 'dig example.com MX의 숫자와 메일 서버 이름을 읽습니다.', dns],
    ['이론','IPv4 주소로 도메인 이름을 역조회할 때 사용하는 레코드는?', 'PTR', 'MX', 'SOA', 'TXT', 'PTR은 역방향 DNS에서 주소로 이름을 찾는 데 사용합니다.', 'dig -x 192.0.2.10으로 역조회 질의의 이름을 확인합니다.', dns],
    ['이론','TCP 연결의 목적지 포트 번호는 주로 무엇을 구분하는가?', '대상 호스트에서 연결을 받을 서비스나 소켓', '이더넷 프레임의 출발지 스위치', 'DNS 레코드의 캐시 만료 시간', '서버 디스크의 파티션 번호', '같은 목적지 IP에 여러 서비스가 있더라도 프로토콜과 포트로 소켓을 구분할 수 있습니다.', 'ss -ltn에서 Local Address:Port를 봅니다.', tcp],
    ['이론','TCP의 RST 플래그가 나타내는 동작은?', '연결을 리셋한다.', '정상적으로 전송 방향을 닫는다.', '초기 연결 순서를 시작한다.', '수신한 데이터만 확인한다.', 'RST는 연결을 즉시 초기화하거나 존재하지 않는 연결에 응답하는 데 사용될 수 있습니다.', '패킷에서 FIN과 RST가 나타난 시점을 비교합니다.', tcp],
    ['이론','HTTP 401 응답을 받으면 우선 무엇을 확인해야 하나?', '요청에 유효한 인증 정보가 있는지', '서비스가 지원하는 최대 요청 크기', '프록시의 업스트림 응답 대기 시간', 'DNS가 A 레코드를 반환했는지', '401은 대상 리소스에 대한 유효한 인증 정보가 부족한 경우입니다.', 'WWW-Authenticate 응답 헤더와 클라이언트 인증 설정을 확인합니다.', http],
    ['이론','HTTP 405 응답과 함께 확인해야 할 헤더는?', 'Allow', 'Age', 'Content-Length', 'Last-Modified', '405 응답의 Allow 헤더는 대상 리소스에서 지원하는 메서드를 알려줍니다.', '앱 경로와 GET, POST 등의 메서드를 함께 확인합니다.', http],
    ['로그','다음 오류에서 TLS 연결보다 앞서 확인할 것은?', '호스트 이름과 DNS 조회 결과', '서버 인증서 개인 키 길이', '백엔드 HTTP 응답 본문', '클라이언트 쿠키의 만료 시각', 'curl이 호스트 이름을 주소로 해석하지 못한 상태입니다.', 'getent ahosts로 OS 이름 조회 결과를 확인합니다.', 'https://curl.se/libcurl/c/libcurl-errors.html', 'curl: (6) Could not resolve host'],
    ['이론','전송선이 초당 1,000심볼을 보내고 심볼당 2비트를 표현한다면, 오버헤드를 제외한 비트율은?', '2,000 bit/s', '500 bit/s', '1,000 bit/s', '4,000 bit/s', '비트율은 초당 심볼 수에 심볼당 비트 수를 곱해 구합니다.', '심볼률의 단위 baud와 비트율의 단위 bit/s를 구분합니다.', 'https://www.itu.int/rec/T-REC-V.22bis'],
    ['이론','10.0.0.0/8이 네트워크 설계에서 자주 쓰이는 이유는?', 'RFC 1918 사설 주소 범위여서 내부망에서 사용할 수 있다.', '인터넷에 공개된 모든 주소를 포함한다.', '항상 링크 로컬로만 쓰인다.', 'IPv6 루프백 범위다.', '10.0.0.0/8은 사설 IPv4 주소 블록입니다.', '172.16.0.0/12와 192.168.0.0/16도 함께 구분합니다.', rfc(1918)],
  ]);

  add('Linux')([
    ['명령어','사용자 bravo의 UID와 그룹 목록을 확인하는 명령은?', 'id bravo', 'ps bravo', 'hostname bravo', 'stat bravo', 'id는 사용자 및 그룹 식별자를 보여줍니다.', '그룹 권한으로 파일에 접근하는지 확인할 때 사용합니다.', core('id')],
    ['명령어','파일을 직접 열어보지 않고 마지막 50줄만 읽는 명령은?', 'tail -n 50 app.log', 'head -n 50 app.log', 'grep -n 50 app.log', 'wc -l app.log', 'tail의 -n은 파일 끝에서 출력할 줄 수를 설정합니다.', 'head -n 50과 출력 범위를 비교합니다.', core('tail')],
    ['이론','심볼릭 링크의 대상 파일을 옮기면 일반적으로 어떤 일이 생기는가?', '기존 경로를 가리키는 링크가 끊어질 수 있다.', '링크가 새 경로를 자동 추적한다.', '원본 파일의 데이터가 링크에 자동 복사된다.', '링크가 자동으로 하드 링크가 된다.', '심볼릭 링크는 경로를 참조합니다. 대상 경로가 없다면 링크를 따라갈 수 없습니다.', 'ls -l과 readlink로 저장된 대상 경로를 확인합니다.', man('symlink',7)],
    ['이론','umask 022에서 프로그램이 파일을 0666 권한으로 생성 요청하면 보통 결과는?', '0644', '0666', '0622', '0755', 'umask는 요청 모드에서 해당 쓰기 비트를 제거합니다.', '기본 ACL이 없는 디렉터리에서 touch 후 stat으로 확인합니다.', man('umask',2)],
    ['옵션','find /var/log -type f는 무엇을 고르는가?', '일반 파일', '접근 가능한 링크만', '디렉터리만', '실행 중인 프로세스만', '-type f는 일반 파일을 선택합니다.', '-type d와 -type l로 각각 디렉터리와 심볼릭 링크를 검색합니다.', man('find',1)],
    ['이론','SIGTERM과 SIGKILL 중 프로세스가 처리기를 등록해 종료 준비를 할 수 있는 것은?', 'SIGTERM', 'SIGKILL', '둘 다 불가능', '둘 다 가능', 'SIGTERM은 애플리케이션이 잡아서 정리 작업을 할 수 있고 SIGKILL은 잡거나 무시할 수 없습니다.', '서비스의 정상 종료가 늦으면 먼저 로그와 종료 시간을 확인합니다.', man('signal',7)],
    ['이론','Bash에서 명령 직후의 $?는 무엇인가?', '마지막 명령의 종료 상태', '셸 프로세스의 PID', '현재 파일 이름', '가장 최근에 사용한 인수 개수', '종료 상태 0은 일반적으로 성공을 나타냅니다.', '명령 바로 뒤에 echo $?를 실행해 다른 명령이 상태를 덮기 전에 확인합니다.', 'https://www.gnu.org/software/bash/manual/bash.html'],
    ['명령어','프로젝트 디렉터리의 전체 디스크 사용량만 읽기 쉬운 단위로 확인하려면?', 'du -sh ./project', 'df -i ./project', 'ls -l ./project', 'free -h ./project', 'du -s는 합계만, -h는 읽기 쉬운 단위로 출력합니다.', '파일시스템 전체 여유 공간을 보려면 df를 사용합니다.', core('du')],
    ['옵션','systemctl status nginx --no-pager의 --no-pager는?', '페이지 구분 프로그램 없이 바로 출력한다.', '서비스 상태 점검을 생략한다.', '로그를 지운 뒤 실행한다.', '상태를 매초 다시 실행한다.', '출력을 less 같은 페이저에 넘기지 않습니다.', '스크립트나 로그 수집에서 길어진 출력이 입력을 기다리는 일을 피할 수 있습니다.', systemd],
    ['명령어','서비스가 부팅 시 활성화되도록 설정됐는지 확인하는 명령은?', 'systemctl is-enabled app.service', 'systemctl is-active app.service', 'systemctl list-jobs app.service', 'journalctl --list-boots', 'is-enabled는 유닛 활성화 설정을 확인합니다.', '현재 실행 상태는 is-active와 구분해 확인합니다.', systemd],
    ['로그','프로그램에서 Too many open files가 뜨면 우선 확인할 자원은?', '프로세스가 열 수 있는 파일 디스크립터 한도와 사용량', 'DNS 재시도 횟수', 'CPU 코어 수', '파일시스템 총 블록 크기', '소켓도 파일 디스크립터를 사용합니다. 프로세스 한도 초과와 시스템 전체 한도 초과를 구분하세요.', '/proc/<PID>/limits와 /proc/<PID>/fd를 확인합니다.', man('open',2), 'open: Too many open files'],
    ['이론','디렉터리에 sticky bit가 붙은 /tmp에서 일반 사용자의 파일 삭제는 어떻게 제한되나?', '일반 사용자는 보통 본인 소유 항목만 삭제할 수 있다.', '모든 사용자가 모든 항목을 삭제할 수 있다.', '디렉터리 전체가 읽기 전용이 된다.', '모든 파일의 소유자가 root로 바뀐다.', '쓰기 가능한 공유 디렉터리에서 다른 사용자 파일의 삭제·이름 변경을 제한합니다.', 'ls -ld /tmp 출력의 권한 끝에 t가 있는지 확인합니다.', core('chmod')],
  ]);

  add('정보보안')([
    ['이론','CIA의 C가 의미하는 것은?', '기밀성', '가용성', '무결성', '추적성', '기밀성은 정보에 대한 접근과 공개를 허용된 대상으로 제한하는 성질입니다.', '개인정보가 접근 권한 없는 사람에게 노출된 사례를 생각해 보세요.', 'https://csrc.nist.gov/glossary/term/confidentiality'],
    ['이론','허가받지 않은 변경으로 주문 금액이 달라진 경우 직접 관련된 속성은?', '무결성', '가용성', '기밀성', '연결성', '무결성은 정보가 부적절하게 수정되지 않도록 보호하는 성질입니다.', '원본과 검증 가능한 기준을 비교할 수 있어야 합니다.', 'https://csrc.nist.gov/glossary/term/integrity'],
    ['이론','접속 장애로 승인된 사용자가 업무 시스템을 이용하지 못할 때 직접 영향받는 속성은?', '가용성', '무결성', '기밀성', '부인방지', '가용성은 필요한 때에 정보나 서비스에 안정적으로 접근할 수 있는 성질입니다.', '장애 시간과 복구 시간을 기록하면 가용성을 평가할 수 있습니다.', 'https://csrc.nist.gov/glossary/term/availability'],
    ['이론','로그인으로 사용자 신원을 확인한 뒤 관리 메뉴 사용 가능 여부를 결정하는 과정은?', '인가', '인증', '해싱', '압축', '인증은 신원 확인이고 인가는 리소스 접근이나 행위 허용 여부 결정입니다.', '같은 로그인 계정도 역할에 따라 요청의 허용 결과가 다를 수 있습니다.', owasp('Authorization')],
    ['이론','비밀번호에 사용자별 무작위 salt를 추가하는 목적은?', '같은 비밀번호도 서로 다른 저장 해시가 나오게 한다.', '평문 비밀번호를 즉시 복구한다.', '다른 사용자 비밀번호와 동일한 값을 만들게 한다.', '해시 연산 비용을 항상 0으로 만든다.', '사용자마다 고유한 salt를 쓰면 같은 입력에 대한 해시를 여러 계정에 재사용하기 어렵습니다.', '비밀번호 저장에는 salt와 함께 전용 느린 해시 함수를 사용합니다.', owasp('Password_Storage')],
    ['이론','비밀번호 저장에 적합한 방법은?', '고유 salt를 써서 Argon2id로 해시한다.', 'Base64로 변환해서 원문을 저장한다.', '평문을 사내 DB에 그대로 저장한다.', '모든 계정에 같은 짧은 키로 XOR 연산을 한다.', '비밀번호 전용 해시 함수의 비용 설정은 저장 해시의 무차별 대입 비용을 높입니다.', '사용 중인 라이브러리의 알고리즘과 비용 값을 검토합니다.', owasp('Password_Storage')],
    ['이론','사용자 입력을 SQL 값으로 처리할 때 권장되는 방식은?', '매개변수화된 쿼리', '입력을 문자열 연결로 SQL 문에 삽입', 'SQL 응답을 Base64로 변환', '조회 결과 캐시만 사용', '매개변수화는 SQL 구조와 입력 값을 분리합니다.', '쿼리 문자열에 외부 입력을 직접 결합하는 코드를 검토합니다.', owasp('SQL_Injection_Prevention')],
    ['이론','같은 서비스 안에서 API가 사용하는 DB 계정에 필요한 테이블 권한만 주는 원칙은?', '최소 권한', '일회용 암호', '공개키 인증', '공유 계정 원칙', '계정에 업무 수행에 필요한 권한만 부여하면 자격 증명 오용 시 영향 범위를 줄일 수 있습니다.', '관리 작업용 계정과 애플리케이션 계정을 구분합니다.', owasp('Authorization')],
    ['이론','세션 쿠키의 HttpOnly 속성은 어떤 동작을 제한하는가?', '페이지 스크립트가 쿠키를 직접 읽는 동작', '브라우저가 HTTP 요청에 쿠키를 자동으로 보내는 동작', '서버가 응답에서 쿠키를 설정하는 동작', '브라우저가 쿠키의 만료일을 확인하는 동작', 'HttpOnly 쿠키는 document.cookie 같은 스크립트 API에 노출되지 않습니다.', 'HTTPS에서만 전송하게 하는 Secure 속성과 역할을 구분합니다.', owasp('Session_Management')],
    ['이론','사용자의 브라우저에서 SameSite 쿠키가 주로 제어하는 것은?', '교차 사이트 요청에 쿠키를 포함할지', '쿠키를 DB에 저장할지', '사용자 입력을 해시할지', '응답 본문을 압축할지', 'SameSite는 요청이 발생한 사이트 관계에 따라 브라우저의 쿠키 전송을 제어합니다.', 'Strict, Lax, None의 차이는 요청 유형과 함께 봅니다.', owasp('Session_Management')],
    ['이론','로그인 로그에 기록하기 알맞은 항목은?', '발생 시각과 로그인 성공·실패 결과', '평문 비밀번호', '유효한 세션 토큰 전체', 'DB 관리자 비밀번호', '보안 이벤트 로그는 결과와 맥락을 남기면서 인증 비밀의 유출을 피해야 합니다.', '공유해야 하는 로그에서 토큰과 비밀번호가 마스킹됐는지 확인합니다.', owasp('Logging')],
    ['이론','TLS 서버 인증에서 인증서의 SAN에 적힌 DNS 이름을 무엇과 비교하는가?', '클라이언트가 접속하려는 호스트 이름', '클라이언트 컴퓨터의 로그인 이름', '서버 프로세스의 PID', '서버의 호스트 시스템 시간대 이름', 'DNS 이름 확인은 해당 인증서가 요청한 호스트에 적용되는지를 검증합니다.', 'openssl x509 -in tls.crt -noout -ext subjectAltName으로 인증서에 든 DNS 이름을 확인합니다.', rfc(9525)],
  ]);

  add('DB·개발')([
    ['이론','관계형 테이블에서 PRIMARY KEY의 역할은?', '각 행을 유일하게 식별한다.', '모든 열의 기본값을 정한다.', '조인 없이 다른 테이블 값을 복사한다.', '문자열 검색만 빠르게 한다.', '기본 키의 값은 중복이나 NULL이 허용되지 않습니다.', '복합 기본 키에서는 여러 열의 값 조합으로 행을 식별합니다.', sql('ddl-constraints')],
    ['이론','FOREIGN KEY 제약으로 보장하려는 것은?', '참조 값이 참조 대상 테이블의 유효한 행과 연결될 수 있어야 한다.', '참조하는 열의 값이 반드시 서로 달라야 한다.', '조인할 때 모든 결과에 1씩 더한다.', '각 행에 입력 시간을 자동 저장한다.', '외래 키는 테이블 간 참조 무결성을 유지합니다.', 'NULL 허용 여부와 삭제 시 동작(예: CASCADE)은 별도 설정입니다.', sql('ddl-constraints')],
    ['이론','LEFT JOIN에서 왼쪽 행에 대응하는 오른쪽 행이 없으면?', '왼쪽 행이 남고 오른쪽 열은 NULL로 채워진다.', '왼쪽 행까지 항상 제외된다.', '오른쪽 열에 0이 자동 입력된다.', 'SQL 실행이 실패한다.', 'LEFT JOIN은 왼쪽 입력의 행을 보존합니다.', '결과 집합을 WHERE 조건으로 추가 필터링하면 행이 다시 제외될 수 있습니다.', sql('tutorial-join')],
    ['이론','부서별 합계가 100을 넘는 그룹만 표시하려면 어떤 절에 합계 조건을 쓰나?', 'HAVING', 'WHERE', 'ORDER BY', 'VALUES', 'WHERE는 집계 전에 행을 고르고 HAVING은 집계한 그룹을 거릅니다.', 'GROUP BY department HAVING SUM(amount) > 100처럼 사용합니다.', sql('tutorial-agg')],
    ['이론','열의 NULL 값을 SQL 조건으로 검색하는 표현은?', 'column_name IS NULL', 'column_name = NULL', 'column_name IN NULL', 'column_name LIKE NULL', 'SQL의 NULL 여부는 IS NULL로 확인합니다.', 'NULL 값을 가진 행을 여러 비교 연산자로 검증해 보세요.', sql('functions-comparison')],
    ['이론','명시적으로 시작한 트랜잭션의 변경을 취소하려면?', 'ROLLBACK', 'COMMIT', 'SELECT', 'VACUUM', 'ROLLBACK은 현재 트랜잭션을 종료하며 커밋하지 않은 변경을 되돌립니다.', '여러 변경이 하나의 트랜잭션에 묶여 있는지 확인합니다.', sql('tutorial-transactions')],
    ['이론','SELECT에서 고유한 결과 행만 남길 때 쓰는 키워드는?', 'DISTINCT', 'BETWEEN', 'AS', 'LIMIT', 'DISTINCT는 선택한 열 조합의 중복을 제거합니다.', '여러 열을 SELECT하면 결과 행 전체 기준으로 중복을 판별합니다.', sql('sql-select')],
    ['명령어','Git에서 워킹 트리의 수정 사항 중 아직 스테이징하지 않은 차이를 확인하려면?', 'git diff', 'git diff --cached', 'git branch -a', 'git remote -v', '인수 없는 git diff는 워킹 트리와 인덱스의 차이를 표시합니다.', '스테이징한 변경만 확인하려면 git diff --cached를 사용합니다.', git('git-diff')],
    ['이론','git fetch origin의 기본 목적은?', '원격 객체와 원격 추적 브랜치 정보를 가져온다.', '가져온 변경을 현재 브랜치에 항상 병합한다.', '로컬 수정 내용을 원격으로 전송한다.', '모든 추적 브랜치를 삭제한다.', 'fetch는 원격 변경을 로컬 저장소에 가져옵니다.', '가져온 뒤 git log HEAD..origin/main으로 적용 전 차이를 확인할 수 있습니다.', git('git-fetch')],
    ['옵션','git pull --ff-only가 실패할 수 있는 경우는?', '로컬과 원격이 갈라져 빠른 전진만으로 합칠 수 없는 경우', '빠른 전진이 가능한 경우', '양쪽 커밋이 완전히 같은 경우', '원격에 새로운 커밋이 전혀 없는 경우', '--ff-only는 현재 브랜치 포인터를 앞으로 옮기는 방식만 허용합니다.', 'git log --oneline --left-right HEAD...origin/main으로 양쪽 변경을 비교합니다.', git('git-pull')],
    ['이론','REST API에서 PUT의 멱등성은 무슨 의미인가?', '같은 요청을 반복해도 의도된 서버 효과가 한 번 수행한 것과 같다.', '같은 요청의 응답 바이트가 항상 완전히 동일하다.', '같은 요청을 두 번 보내면 항상 오류가 난다.', '요청은 항상 서버 데이터를 바꾸지 않는다.', '멱등성은 요청의 의도된 효과를 기준으로 합니다. 성공 상태 코드나 로그는 달라질 수 있습니다.', '저장 API의 중복 요청이 수량을 두 번 증가시키지 않는지 확인합니다.', http],
    ['이론','HTTP 201 응답은 일반적으로 어떤 의미인가?', '요청 처리로 새 리소스가 생성됐다.', '서버가 처리 결과를 아직 보장하지 않는 예약 상태다.', '서버가 조건부 요청의 본문을 보내지 않았다.', '서버가 리소스를 이동하라고 지시했다.', '201 Created는 성공적으로 리소스가 생성됐음을 뜻합니다.', 'API가 Location 또는 응답 본문에서 생성한 리소스 정보를 제공하는지 확인합니다.', http],
  ]);

  add('Kubernetes')([
    ['이론','Pod가 Running인데 READY가 0/1일 때 우선 볼 항목은?', '컨테이너의 readiness 검사와 Pod Events', '클러스터의 Service CIDR만', 'kubectl CLI 로컬 버전만', '파드의 이름 글자 수', 'Running 상태와 요청을 받아도 되는 Ready 상태는 별개입니다.', 'kubectl describe pod에서 Ready 조건과 Unhealthy 이벤트를 확인합니다.', k8s('concepts/workloads/pods/probes')],
    ['YAML','다음 설정이 스케줄러에서 요구하는 조건은?', '디스크 라벨 값이 ssd인 노드에만 배치', 'ssd라는 Service에 연결', 'ssd 클래스 PVC 생성', '파드 자체에 disk 라벨 자동 부여', 'nodeSelector의 모든 키와 값이 노드의 라벨과 일치해야 합니다.', 'kubectl get nodes -l disk=ssd로 해당 노드가 있는지 확인합니다.', k8s('concepts/scheduling-eviction/assign-pod-node'), 'spec:\n  nodeSelector:\n    disk: ssd'],
    ['이론','initContainer가 여러 개면 앱 컨테이너는 언제 시작하나? 일반 initContainer를 기준으로 고르세요.', '모든 initContainer가 순서대로 성공한 뒤', '첫 initContainer와 항상 동시에', '마지막 initContainer가 시작하자마자', 'initContainer가 하나라도 실패하면 즉시', '일반 initContainer는 앞 단계가 성공해야 다음 단계로 진행합니다.', '파드 상태와 initContainer 로그를 순서대로 확인합니다.', k8s('concepts/workloads/pods/init-containers')],
    ['YAML','다음 CronJob 정책에서 이전 Job이 아직 돌고 있을 때 다음 일정은?', '새 Job을 동시에 실행하지 않는다.', '이전 Job을 강제로 교체한다.', '두 Job을 반드시 같이 실행한다.', 'CronJob 자체가 삭제된다.', 'Forbid는 같은 CronJob의 Job이 겹쳐 실행되는 것을 막습니다.', 'Allow 및 Replace와 비교합니다.', k8s('concepts/workloads/controllers/cron-jobs'), 'spec:\n  concurrencyPolicy: Forbid'],
    ['이론','emptyDir에 기록한 데이터는 어느 상황에서 보통 남는가?', '같은 Pod 안의 컨테이너가 재시작한 경우', 'Pod가 삭제된 뒤 새 UID로 재생성된 경우', 'Pod가 다른 노드에 새로 만들어진 경우', '볼륨을 지정하지 않은 다른 Pod에서 읽을 때', 'emptyDir는 파드 수명에 종속됩니다. 개별 컨테이너 재시작에는 남습니다.', '동일 Pod의 두 컨테이너가 같은 볼륨을 공유하는 예를 확인합니다.', k8s('concepts/storage/volumes')],
    ['이론','ServiceAccount의 주된 용도는?', '파드 등의 워크로드에 Kubernetes API에서 사용할 신원을 제공한다.', '파드 CPU 제한을 자동 설정한다.', 'NodePort 번호를 고정한다.', '컨테이너 리눅스 UID를 반드시 0으로 바꾼다.', 'ServiceAccount는 네임스페이스 단위의 워크로드 신원입니다.', '서비스 계정에 부여된 RoleBinding과 권한을 점검합니다.', k8s('concepts/security/service-accounts')],
    ['이론','Namespace 한 곳에서만 권한을 부여할 때 사용하는 바인딩 리소스는?', 'RoleBinding', 'ClusterRoleBinding', 'Service', 'ResourceQuota', 'RoleBinding의 효력은 해당 네임스페이스로 제한됩니다.', 'RoleBinding은 Role 외에도 ClusterRole을 참조할 수 있습니다.', k8s('reference/access-authn-authz/rbac')],
    ['YAML','StorageClass의 WaitForFirstConsumer는 어떤 시점까지 볼륨 바인딩을 미루는가?', 'PVC를 쓰는 파드의 스케줄링 조건을 알 수 있을 때까지', '애플리케이션의 첫 HTTP 요청을 받을 때까지', '사용자가 DB에 처음 로그인할 때까지', 'PVC가 한 번 삭제될 때까지', '파드의 배치 조건을 함께 고려해 스토리지 위치를 정할 수 있도록 지연합니다.', 'PVC Events와 해당 PVC를 참조하는 파드가 있는지 확인합니다.', k8s('concepts/storage/storage-classes'), 'volumeBindingMode: WaitForFirstConsumer'],
    ['이론','RWO가 뜻하는 쓰기 마운트 범위는?', '한 노드', '모든 노드', '항상 파드 한 개만', '클러스터 외부 서버만', 'ReadWriteOnce는 한 노드에서 읽기·쓰기로 마운트하는 모드입니다. 같은 노드의 여러 파드가 접근할 수 있는 경우가 있습니다.', '단일 파드에 한정하는 RWOP와 구분합니다.', k8s('concepts/storage/persistent-volumes')],
    ['로그','배포 직후 이 이벤트가 보이면 가장 먼저 확인할 곳은?', '참조한 Secret 또는 ConfigMap의 이름과 네임스페이스', 'Ingress 호스트의 TTL', 'Git 원격 이름', 'Windows hosts 파일', 'Pod 사양에 필요한 구성이 없으면 컨테이너 생성이 준비 단계에서 막힐 수 있습니다.', 'kubectl describe pod로 참조 리소스 이름을 확인합니다.', k8s('concepts/configuration/secret'), 'Error: secret "app-config" not found'],
    ['옵션','kubectl logs api --tail=30은?', '컨테이너 로그 끝의 30줄을 읽는다.', '첫 30초 동안만 로그를 기록한다.', '로그 파일 30개를 한 번에 받는다.', '이전 컨테이너의 로그만 읽는다.', '--tail은 출력 끝의 줄 수를 설정합니다.', '실시간 추적은 -f, 이전 인스턴스 로그는 --previous를 씁니다.', k8s('reference/kubectl/generated/kubectl_logs')],
    ['명령어','YAML을 쓰기 전에 Deployment spec의 필드를 CLI에서 설명받으려면?', 'kubectl explain deployment.spec', 'kubectl rollout history deployment.spec', 'kubectl get events deployment.spec', 'kubectl config view deployment.spec', 'kubectl explain은 API 스키마 필드 설명을 출력합니다.', 'kubectl explain deployment.spec.template.spec로 더 안쪽을 봅니다.', k8s('reference/kubectl/generated/kubectl_explain')],
  ]);

  add('OpenShift')([
    ['이론','OpenShift에서 프로젝트의 기본 관계는?', 'Kubernetes Namespace에 프로젝트 관리 기능을 더한 개념이다.', '하나의 컨테이너 이미지 태그다.', '하나의 클러스터 노드다.', 'IngressController의 별칭이다.', '프로젝트는 리소스를 이름과 권한 범위로 구분합니다.', 'oc get project와 프로젝트 안의 리소스 이름 범위를 함께 확인합니다.', project],
    ['명령어','새 프로젝트 demo를 사용자 요청으로 만들고 사용하려면?', 'oc new-project demo', 'oc project demo -q', 'oc get route demo', 'oc new-app project/demo', 'oc new-project는 권한이 있으면 프로젝트를 요청해 만들고 현재 프로젝트로 전환합니다.', 'oc project로 전환 결과를 확인합니다.', cli],
    ['이론','ImageStream을 쓰면 이미지 참조를 어떻게 관리할 수 있나?', '논리적인 이미지 이름과 태그로 추적한다.', '모든 컨테이너의 로그를 자동 저장한다.', '모든 이미지를 Kubernetes Secret으로 변환한다.', '파드마다 노드의 디스크를 통째로 복사한다.', 'ImageStream 태그로 이미지 참조와 변경을 추적할 수 있습니다.', 'oc get is에서 스트림 이름과 태그를 봅니다.', imageStream],
    ['명령어','현재 프로젝트의 ImageStream 목록을 확인하는 명령은?', 'oc get imagestreams', 'oc get machineconfigs', 'oc get ingresscontrollers', 'oc get clusteroperators', 'ImageStream은 별도의 API 리소스입니다.', '다른 프로젝트의 스트림은 -n으로 조회 범위를 바꿉니다.', imageStream],
    ['YAML','Route YAML의 spec.host는 무엇을 지정하는가?', '클라이언트가 접속할 외부 호스트 이름', '대상 컨테이너의 로컬 사용자 이름', 'MachineConfigPool에 속한 노드 레이블', 'MariaDB의 실제 PVC 이름', '라우터는 요청 호스트에 맞는 Route를 찾을 수 있습니다.', 'oc get route에서 HOST/PORT 항목과 DNS를 비교합니다.', ingress, 'spec:\n  host: api.apps.example.test'],
    ['이론','Route의 spec.to.name과 spec.port.targetPort를 함께 봐야 하는 이유는?', '라우터가 전달할 Service와 대상 포트 설정을 확인하기 위해', '외부 DNS 서버의 IP를 바꾸기 위해', 'ReplicaSet의 복제본 수를 알기 위해', 'PVC 포맷을 정하기 위해', 'Route는 Service를 가리키며 포트 설정으로 전달 대상을 고를 수 있습니다.', 'Service 포트와 EndpointSlice 포트가 연결되는지 확인합니다.', ingress],
    ['명령어','기본 IngressController의 YAML을 확인할 명령은?', 'oc -n openshift-ingress-operator get ingresscontroller default -o yaml', 'oc -n openshift-ingress get pod default -o yaml', 'oc -n default get route default -o yaml', 'oc -n openshift-config get ingress default -o yaml', 'IngressController 리소스는 openshift-ingress-operator 네임스페이스에서 관리합니다.', '라우터 실행 파드는 openshift-ingress에서 확인합니다.', red('html/ingress_and_load_balancing/configuring-ingress-cluster-traffic')],
    ['명령어','현재 사용자의 인증 API 서버 주소를 확인할 명령은?', 'oc whoami --show-server', 'oc get clusteroperator authentication', 'oc get node -o name', 'oc project --short', '--show-server는 현재 사용 중인 API 서버를 표시합니다.', '다른 클러스터에 작업을 보내고 있지 않은지 먼저 확인합니다.', cli],
    ['옵션','oc get pods -A에서 -A를 붙이면?', '모든 네임스페이스의 파드가 조회 대상이 된다.', '삭제된 파드까지 연결 로그를 가져온다.', '관리 권한이 자동 부여된다.', '파드가 모두 다른 노드로 이동한다.', '-A는 조회 네임스페이스의 범위를 넓힙니다. 실제 결과는 사용자 권한에 영향을 받습니다.', '오류가 Forbidden이면 전체 범위의 조회 권한부터 확인합니다.', cli],
    ['로그','다음 oc 응답을 받았을 때 가장 먼저 확인할 것은?', '현재 사용자와 해당 리소스에 대한 권한', 'Service 엔드포인트의 포트 번호', '라우터의 인증서 CA', 'PVC의 노드 어피니티', 'Forbidden은 권한이 허용되지 않았을 때 발생합니다.', 'oc whoami와 oc auth can-i list pods -n demo를 확인합니다.', cli, 'Error from server (Forbidden): pods is forbidden'],
    ['이론','OpenShift ClusterOperator의 Progressing=True는 무엇을 나타내나?', '오퍼레이터가 구성 변경이나 업데이트를 처리 중일 수 있다.', '모든 업데이트가 완료됐다는 뜻이다.', '인증이 영구적으로 비활성화됐다는 뜻이다.', '해당 오퍼레이터가 삭제됐다는 뜻이다.', 'Progressing은 변경 작업의 진행 여부를 알려줍니다. Available 및 Degraded와 함께 읽어야 합니다.', 'oc describe clusteroperator에서 변경 사유와 시각을 확인합니다.', red('html/operators/cluster-operators-ref')],
    ['옵션','oc describe 대신 oc get <리소스> -o json을 쓸 만한 경우는?', '스크립트에서 구조화된 필드를 읽으려는 경우', '리소스를 즉시 재시작하려는 경우', '컨테이너 파일에 자동 로그인하려는 경우', '권한 확인 없이 강제로 갱신하려는 경우', 'JSON은 jq 같은 도구로 중첩된 상태 항목을 읽기 편합니다.', 'Route의 status.ingress처럼 필요한 경로를 지정해 출력합니다.', cli],
  ]);

  // Several subnet sizes and host offsets exercise arithmetic without changing the question format.
  addNetwork([
    [25, 145], [26, 139], [27, 75], [28, 54], [29, 101], [30, 118], [26, 199], [27, 171],
  ].map(([prefix, host]) => {
    const size = 2 ** (32 - prefix);
    const start = Math.floor(host / size) * size;
    const answer = value => '192.0.2.' + value;
    const broadcast = start + size - 1;
    return ['이론', '192.0.2.' + host + '/' + prefix + '의 네트워크 주소는?', answer(start), answer(broadcast), answer(start + 1), answer(host),
      '/' + prefix + '의 주소 블록 크기는 ' + size + '입니다. 마지막 옥텟 ' + host + '가 속한 블록은 ' + start + '부터 ' + broadcast + '까지이고 시작 주소가 네트워크 주소입니다.',
      '마스크로 IP 주소와 비트 AND를 해도 같은 결과를 확인할 수 있습니다.', rfc(4632)];
  }));
  addNetwork([25, 26, 27, 28, 29, 30].map(prefix => {
    const size = 2 ** (32 - prefix);
    return ['이론', '일반적인 IPv4 /' + prefix + ' 서브넷의 사용 가능한 호스트 주소 수는?', String(size - 2), String(size), String(size - 1), String(size * 2 - 2),
      '호스트 비트가 ' + (32 - prefix) + '개이므로 주소가 ' + size + '개입니다. 이 범위에서는 네트워크 주소와 브로드캐스트 주소를 뺍니다.',
      '호스트 주소 범위가 네트워크 주소 + 1부터 브로드캐스트 주소 - 1까지인지 확인합니다.', rfc(4632)];
  }));
  addNetwork([
    ['이론','이상적인 100 Mbit/s 링크에서 50 Mbit 전송에 필요한 시간은?', '0.5초', '2초', '5초', '50초', '전송량을 전송률로 나누면 전송 시간이 됩니다. 여기서는 50 ÷ 100 = 0.5초입니다.', '전송 전파 지연과 큐 대기 시간을 제외한 계산입니다.', rfc(5136)],
    ['이론','왕복 지연이 20ms인 100 Mbit/s 경로의 대역폭 지연 곱은?', '2 Mbit', '20 Mbit', '0.2 Mbit', '200 Mbit', '100 Mbit/s에 0.020초를 곱하면 2 Mbit입니다.', 'TCP가 링크를 충분히 활용하려면 처리 중인 데이터 양과 수신 윈도우의 관계를 봅니다.', rfc(7323)],
    ['이론','IPv4 주소 192.0.2.130/26의 브로드캐스트 주소는?', '192.0.2.191', '192.0.2.127', '192.0.2.128', '192.0.2.255', '/26의 블록 크기는 64입니다. 130이 속한 블록은 128~191이므로 191이 브로드캐스트 주소입니다.', '마스크를 적용한 네트워크 주소에 호스트 부분을 모두 1로 채웁니다.', rfc(4632)],
  ]);
}
