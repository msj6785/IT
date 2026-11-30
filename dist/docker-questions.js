// Keep the order of scenarios fixed so saved IDs remain stable.
{
  const docs = route => 'https://docs.docker.com/' + route + '/';
  const cli = command => docs('reference/cli/docker/' + command);
  const file = docs('reference/dockerfile');
  const network = docs('engine/network/drivers/bridge');
  const ports = docs('engine/network/port-publishing');
  const mounts = docs('engine/storage/bind-mounts');
  const volumes = docs('engine/storage/volumes');
  const composeServices = docs('reference/compose-file/services');
  const row = (type, prompt, choices, explanation, check, source, code = '') => {
    const [correct, a, b, c] = choices.map(String);
    return ['Docker', type, prompt, correct, a, b, explanation, check, code, c, source];
  };
  const cases = [
    ({app, hostPort, port}) => row('옵션', app+' 컨테이너의 '+port+'번 TCP 포트를 호스트 '+hostPort+'번에 게시하는 옵션은?',
      ['-p '+hostPort+':'+port, '-p '+port+':'+hostPort, '--expose '+port, '--name '+hostPort],
      '-p는 호스트 포트:컨테이너 포트 순입니다. TCP가 기본 프로토콜입니다.',
      'docker port '+app+'에서 적용된 매핑을 봅니다.', ports),

    ({app, hostPort, port}) => row('명령어', app+'의 '+port+'번 포트를 호스트 IPv4 루프백의 '+hostPort+'번에만 바인딩하는 명령은?',
      ['docker run -d --name '+app+' -p 127.0.0.1:'+hostPort+':'+port+' lab/'+app,
       'docker run -d --name '+app+' -p '+hostPort+':'+port+' lab/'+app,
       'docker run -d --name '+app+' --expose '+port+' lab/'+app,
       'docker run -d --name '+app+' -p 0.0.0.0:'+hostPort+':'+port+' lab/'+app],
      '127.0.0.1을 호스트 바인딩 주소로 지정합니다. IP 주소를 생략하면 기본적으로 더 넓은 인터페이스에 게시될 수 있습니다.',
      '다른 장비나 구버전 Docker에서 접근 가능성까지 확인해야 한다면 포트 게시 문서의 제한 사항을 읽습니다.', ports),

    ({app, port}) => row('이론', app+'의 Dockerfile에 있는 아래 선언만으로 호스트 포트를 열 수 있나?',
      ['포트 용도를 문서화하며 호스트 게시에는 별도 설정이 필요하다.', '같은 번호의 호스트 포트가 자동으로 열린다.', '컨테이너 애플리케이션이 리슨을 강제로 시작한다.', '이 포트를 사용하는 모든 컨테이너가 같은 네트워크에 연결된다.'],
      'EXPOSE는 이미지가 사용할 포트를 설명합니다. docker run -p로 호스트에 포트를 게시할 수 있습니다.',
      'docker port '+app+' 결과로 실제 게시 여부를 확인합니다.', file, 'EXPOSE '+port+'/tcp'),

    ({app, i}) => {
      const tag='v'+(i+1), context='./services/'+app;
      return row('명령어', context+'의 파일을 빌드 컨텍스트로 사용하고 Dockerfile은 ./docker/'+app+'.Dockerfile을 선택하려면?',
        ['docker build -f ./docker/'+app+'.Dockerfile -t lab/'+app+':'+tag+' '+context,
         'docker build -f ./docker/'+app+'.Dockerfile -t lab/'+app+':'+tag+' ./docker',
         'docker build -t lab/'+app+':'+tag+' '+context,
         'docker pull lab/'+app+':'+tag],
        '-f로 Dockerfile 경로를 지정하고 마지막 위치 인수로 빌드 컨텍스트를 지정합니다.',
        'COPY 소스가 컨텍스트 안에 있고 .dockerignore로 제외되지 않았는지 확인합니다.', docs('build/concepts/context'));
    },

    ({app, i}) => row('로그', app+'에서 아래 오류가 발생했을 때 우선 확인할 항목은?',
      ['COPY 소스가 컨텍스트 안에 있는지와 .dockerignore 제외 여부','이미지의 EXPOSE가 호스트 포트와 같은지','컨테이너 시작 시 환경변수가 전달됐는지','Compose에서 서비스가 몇 개 실행 중인지'],
      'Dockerfile의 COPY 소스는 빌드 컨텍스트 기준입니다. 제외됐거나 경로가 다르면 빌드에 사용할 수 없습니다.',
      'docker build 마지막 인수와 컨텍스트 루트에서 파일이 보이는지 확인합니다.', docs('build/concepts/context'),
      'COPY config-'+(i+1)+'.yaml /etc/app/config.yaml\nfailed to calculate checksum: file not found'),

    ({app, i}) => row('이론', app+'의 최종 이미지 크기를 줄이는 데 아래 Dockerfile이 도움이 되는 이유는?',
      ['런타임 단계에는 앞 단계에서 지정한 결과물만 복사된다.','앞 단계의 컴파일러와 캐시가 전부 최종 이미지에 합쳐진다.','COPY가 최종 이미지에 들어간 파일을 전부 압축한다.','두 단계의 ENTRYPOINT가 동시에 실행된다.'],
      '멀티 스테이지를 쓰면 빌드 도구를 빌드 단계에 두고 최종 단계에는 실행에 필요한 파일만 가져갈 수 있습니다.',
      'docker image history로 최종 이미지에 들어간 레이어를 확인합니다.', docs('build/building/multi-stage'),
      'FROM alpine AS build\nRUN mkdir /out && echo '+(i+1)+' > /out/result\nFROM alpine\nCOPY --from=build /out/result /srv/result'),

    ({app, i}) => {
      const arg='job-'+(i+1);
      return row('이론', '아래 이미지 '+app+'를 docker run lab/'+app+' '+arg+'로 시작하면 실행 인수는?',
        ['/usr/local/bin/worker '+arg, '/usr/local/bin/worker default '+arg, arg+'만 실행', '/usr/local/bin/worker default'],
        'exec 형식 ENTRYPOINT는 명령을 지정합니다. 이미지 이름 뒤에 준 인수는 CMD 기본 인수를 대체합니다.',
        'docker inspect의 Path와 Args를 보면 실제 시작 인수를 확인할 수 있습니다.', file,
        'ENTRYPOINT ["/usr/local/bin/worker"]\nCMD ["default"]');
    },

    ({app, i}) => row('이론', app+' 이미지의 Dockerfile에 아래 두 줄이 있을 때 기본 실행 작업 디렉터리는?',
      ['/opt/'+app+'/release-'+(i+1), '/release-'+(i+1), '/opt/'+app, '/'],
      '상대 WORKDIR은 이전 WORKDIR을 기준으로 적용됩니다.',
      '이미지의 Config.WorkingDir을 docker image inspect에서 확인합니다.', file,
      'WORKDIR /opt/'+app+'\nWORKDIR release-'+(i+1)),

    ({app}) => row('옵션', '/srv/'+app+'/conf를 컨테이너 /etc/app에 읽기 전용으로 바인드 마운트하는 옵션은?',
      ['--mount type=bind,src=/srv/'+app+'/conf,dst=/etc/app,readonly',
       '--mount type=bind,src=/srv/'+app+'/conf,dst=/etc/app',
       '--mount type=bind,src=/etc/app,dst=/srv/'+app+'/conf,readonly',
       '--mount type=tmpfs,dst=/etc/app'],
      'type=bind는 호스트 경로를 사용합니다. readonly가 컨테이너의 해당 마운트에 쓰기를 제한합니다.',
      'docker inspect 결과의 Mounts에서 Source, Destination, RW 값을 확인합니다.', mounts),

    ({app}) => row('옵션', app+'-data라는 이름의 Docker 볼륨을 /var/lib/app에 연결하려면?',
      ['--mount type=volume,src='+app+'-data,dst=/var/lib/app','--mount type=bind,src=/var/lib/app,dst=/data','--mount type=tmpfs,dst=/var/lib/app','--name '+app+'-data'],
      'type=volume과 src로 Docker 관리 볼륨 이름을 지정합니다.',
      '컨테이너만 교체하는 경우에도 같은 볼륨 이름을 다시 연결합니다.', volumes),

    ({app}) => row('로그', app+'에 아래와 같은 바인드 마운트 오류가 있을 때 첫 확인은?',
      ['Docker 데몬이 실행되는 호스트에 해당 소스 경로가 존재하는지','Dockerfile에 EXPOSE가 있는지','sudo가 컨테이너 안에 설치됐는지','호스트와 컨테이너의 서비스 포트가 같은지'],
      '--mount를 사용한 bind는 기본적으로 없는 호스트 소스 경로를 오류로 처리합니다. 원격 데몬이면 CLI를 실행한 로컬 경로와 다를 수 있습니다.',
      'Docker context를 확인하고 데몬 호스트에서 소스 경로를 확인합니다.', mounts,
      'invalid mount config for type "bind": bind source path does not exist: /srv/'+app),

    ({app}) => row('이론', app+'와 '+app+'-db가 같은 사용자 정의 bridge 네트워크에 있다. 앱에서 DB 쪽에 연결할 때 무엇을 사용할 수 있나?',
      ['해당 네트워크에서 해석되는 '+app+'-db 컨테이너 이름','앱 컨테이너의 localhost','Dockerfile의 FROM 이미지 이름','앱 자신의 호스트 포트 번호'],
      '사용자 정의 bridge 네트워크는 컨테이너 이름과 네트워크 별칭을 DNS로 해석할 수 있습니다.',
      '두 컨테이너가 실제로 같은 네트워크에 있는지 docker network inspect로 확인합니다.', network),

    ({app, i}) => row('옵션', app+' 컨테이너의 마지막 '+(20+i)+'줄을 먼저 보고 그 뒤 로그를 계속 따라가려면?',
      ['docker logs --tail '+(20+i)+' --follow '+app,'docker logs --since '+(20+i)+'m '+app,'docker logs --tail '+(20+i)+' '+app,'docker logs --timestamps '+app],
      '--tail은 처음 출력할 끝부분의 줄 수를, --follow는 이후 로그 스트리밍을 선택합니다.',
      '기본적으로 애플리케이션이 stdout이나 stderr로 내보낸 로그를 봅니다.', cli('container/logs')),

    ({app}) => row('명령어', app+' 컨테이너에서 종료 코드 필드만 확인하는 명령은?',
      ["docker inspect --format '{{.State.ExitCode}}' "+app,"docker inspect --format '{{.State.Pid}}' "+app,"docker inspect --format '{{.Config.Image}}' "+app,'docker stats --no-stream '+app],
      '컨테이너의 마지막 종료 상태 코드는 State.ExitCode에 있습니다.',
      '비정상 종료인 경우 State.OOMKilled와 로그도 함께 확인합니다.', cli('inspect')),

    ({app, i}) => row('명령어', app+' 컨테이너가 실행 중일 때 내부의 /etc/app'+(i+1)+'.conf를 cat으로 읽으려면?',
      ['docker exec '+app+' cat /etc/app'+(i+1)+'.conf','docker logs '+app,'docker inspect '+app,'cat /etc/app'+(i+1)+'.conf'],
      'docker exec는 실행 중인 컨테이너에 새 프로세스를 실행합니다.',
      '이미지 안에 cat과 해당 파일이 있는지 확인합니다.', cli('container/exec')),

    ({app, i}) => row('로그', app+'에서 아래 상태가 관찰됐다. 메모리 초과 종료였는지 구분할 직접적인 확인은?',
      ["docker inspect --format '{{.State.OOMKilled}}' "+app,'docker images '+app,'docker port '+app,'docker network ls'],
      '종료 코드 137은 SIGKILL과 관계가 있을 수 있으며, 그 값만으로 OOM을 단정할 수 없습니다.',
      'OOMKilled 필드와 노드의 메모리 관련 로그를 함께 확인합니다.', cli('inspect'),
      'Exited (137) '+(i+1)+' minutes ago'),

    ({app, i}) => row('명령어', 'compose-'+app+'.yaml에 .env.case-'+(i+1)+'를 적용했을 때 최종 병합 설정을 시작 없이 확인하려면?',
      ['docker compose --env-file .env.case-'+(i+1)+' -f compose-'+app+'.yaml config',
       'docker compose -f compose-'+app+'.yaml up -d','docker compose -f compose-'+app+'.yaml ps','docker compose -f compose-'+app+'.yaml logs'],
      'compose config는 변수 보간과 병합을 거친 모델을 확인합니다. up 단계는 실행되지 않습니다.',
      '출력에 보간된 비밀 값이 있을 수 있으므로 필요한 항목만 검토합니다.', cli('compose/config')),

    ({app, hostPort, port}) => row('YAML', app+' Compose 설정에서 호스트로 접속할 때 게시된 TCP 포트는?',
      [hostPort, port, port+1, hostPort+1],
      'Compose의 짧은 ports 구문은 호스트 포트:컨테이너 포트 순입니다.',
      'docker compose ps 또는 docker compose port '+app+' '+port+'로 확인합니다.', composeServices,
      'services:\n  '+app+':\n    ports:\n      - "'+hostPort+':'+port+'"'),

    ({app}) => row('YAML', app+' Compose 서비스가 DB의 헬스체크 성공을 기다리도록 지정한 부분은?',
      ['condition: service_healthy','depends_on 없이 restart: always','ports 안의 healthcheck','network_mode: bridge'],
      '긴 형식의 depends_on에서 service_healthy를 지정하면 의존 서비스의 헬스체크를 기다립니다.',
      'DB 서비스에 유효한 healthcheck가 정의됐는지 확인합니다.', composeServices,
      'services:\n  '+app+':\n    depends_on:\n      db:\n        condition: service_healthy'),

    ({app, i}) => row('명령어', 'Swarm에서 '+app+' 서비스의 태스크와 각 태스크의 스케줄링·실패 상태를 조회하려면?',
      ['docker service ps '+app,'docker service ls','docker ps --filter name='+app,'docker node inspect node-'+(i+1)],
      'docker service ps는 Swarm 서비스의 태스크를 보여 줍니다. docker ps는 현재 Docker 데몬의 컨테이너를 보는 명령입니다.',
      'Swarm 매니저에서 CURRENT STATE 및 ERROR 열을 확인합니다.', cli('service/ps')),
  ];

  const workloads = ['web','api','worker','cache','db','reports','gateway','catalog','metrics','backup'];
  for (let i = 0; i < 50; i++) {
    const context = {i, app: workloads[i % workloads.length] + '-' + (i + 1), port: 8080 + i, hostPort: 18080 + i};
    for (const makeQuestion of cases) questions.push(makeQuestion(context));
  }
}
