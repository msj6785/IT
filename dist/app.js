const $ = id => document.getElementById(id);
const categories = ['전체', 'Network', 'Linux', 'Kubernetes', 'OpenShift'];
const types = ['전체', '이론', '명령어', '옵션', 'YAML', '로그'];
const goals = [5, 6, 7, 8, 9, 10];
const key = 'infra-drill-v1';
const formatter = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'});
const dateKey = (date = new Date()) => formatter.format(date);
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const fresh = () => ({goal:5, saved:[], days:{}});
let data = fresh();
const remote = window.infraServerStorage === true;
let questionIds = [], signedIn = false, pending = false;
const workspace = document.querySelector('.workspace');
const session = $('session');
const status = $('storage-status');

try { data = JSON.parse(localStorage.getItem(key)) || fresh(); } catch {}
async function api(path, body) {
  const config = body === undefined ? {} : {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  };
  const response = await fetch('./api/' + path, config);
  if (!response.ok) {
    const error = new Error(response.status === 401 ? '아이디, 비밀번호 또는 로그인 상태를 확인하세요.' : '서버에 저장하지 못했습니다. 잠시 뒤 다시 시도하세요.');
    error.status = response.status;
    throw error;
  }
  return response.json();
}
function convertState(state, getId) {
  const saved = state.saved.map(getId).filter(id => id !== undefined);
  const days = Object.fromEntries(Object.entries(state.days).map(([date, day]) => [
    date, {...day, answers: Object.fromEntries(Object.entries(day.answers)
      .map(([id, correct]) => [getId(id), correct]).filter(([id]) => id !== undefined))}
  ]));
  return {...state, saved, days};
}
function loadRemote(state) {
  const ids = new Map(questionIds.map((id, index) => [id,index]));
  data = convertState(state, id => ids.get(id));
}
function showSession() {
  $('login').hidden = signedIn;
  $('session-actions').hidden = !signedIn;
  workspace.hidden = !signedIn;
  document.querySelector('nav').hidden = !signedIn;
}
async function runRemote(operation) {
  if (pending) return;
  pending = true;
  workspace.inert = true;
  session.inert = true;
  status.textContent = '';
  try { await operation(); }
  catch (error) {
    if (error.status === 401) { signedIn = false; showSession(); }
    status.textContent = error.message;
  } finally {
    pending = false;
    workspace.inert = false;
    session.inert = false;
  }
}
async function saveChange(change) {
  if (!remote) return false;
  loadRemote(await api('state', change));
  return true;
}
function persist() {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { document.querySelector('.aside-footer').textContent = '브라우저 저장 공간을 사용할 수 없습니다.'; }
}
let view = 'quiz', category = '전체', type = '전체', mode = '0';
let queue = [], cursor = 0, selected = null, answered = false, review = false;
const content = $('content');
const titles = {quiz:['문제 풀기','인프라 기본 개념부터 명령어와 장애 로그까지 연습해 보세요.'],saved:['즐겨찾기','저장한 문제를 다시 풀어보세요.'],log:['학습 기록','한국 시간 기준으로 일일 학습과 출석을 확인하세요.']};
const currentDay = () => data.days[dateKey()] || {answers:{}, checked:false, goal:data.goal};
function stats() {
  const today = dateKey();
  const day = currentDay();
  const answers = Object.values(day.answers);
  const correct = answers.filter(Boolean).length;
  const target = day.checked ? day.goal : data.goal;
  $('date').textContent = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'full'}).format();
  $('saved-count').textContent = data.saved.length;
  $('count').textContent = answers.length;
  $('total').textContent = '/ ' + target + ' 문제';
  $('progress').max = target;
  $('progress').value = answers.length;
  $('attendance').textContent = day.checked ? '✓ 출석 완료' : '서로 다른 문제를 ' + Math.max(0,target - answers.length) + '개 더 풀면 출석합니다.';
  $('accuracy').textContent = answers.length ? Math.round(correct / answers.length * 100) + '%' : '—';
  $('correct').textContent = answers.length ? '첫 제출 기준 ' + correct + ' / ' + answers.length + ' 정답' : '응답을 제출하면 집계됩니다.';
  $('week').innerHTML = Array.from({length:7}, (_, index) => {
    const date = new Date(today + 'T12:00:00+09:00');
    date.setUTCDate(date.getUTCDate() - 6 + index);
    const key = dateKey(date), checked = data.days[key]?.checked;
    const weekday = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',weekday:'short'}).format(date);
    return '<div class="day '+(checked?'checked':'')+'" title="'+key+(checked?' 출석':' 미출석')+'">'+weekday+'<b>'+(checked?'✓':'·')+'</b></div>';
  }).join('');
}
function markDay(day) {
  if (!day.checked) {
    day.goal = data.goal;
    day.checked = Object.keys(day.answers).length >= data.goal;
  }
}
$('goal').innerHTML = goals.map(goal => '<option value="'+goal+'">'+goal+'문제</option>').join('');
$('goal').value = data.goal;
$('goal').onchange = event => {
  const goal = Number(event.target.value);
  if (remote) {
    const picker = event.target;
    picker.value = data.goal;
    return runRemote(async () => {
      await saveChange({action:'goal', goal});
      picker.value = data.goal;
      render();
    });
  }
  data.goal = goal;
  const day = data.days[dateKey()];
  if (day) markDay(day);
  persist();
  render();
};
function reset() {
  const previous = currentDay().answers;
  const eligible = questions.map((_,id) => id).filter(id => (category==='전체'||questions[id][0]===category) && (type==='전체'||questions[id][1]===type));
  eligible.sort((a,b) => Number(Object.hasOwn(previous,a))-Number(Object.hasOwn(previous,b)));
  queue = mode==='0' ? eligible : eligible.slice(0,Number(mode));
  cursor = 0; selected = null; answered = false; review = false;
}
const choiceOrder = questions.map(() => {
  const order = [0, 1, 2, 3];
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
});
const optionsSelect = (values, value) => values.map(v => '<option'+(v===value?' selected':'')+'>'+v+'</option>').join('');
function filters() {
  return '<div class="filters"><div class="tabs" aria-label="분야">'+categories.map(cat => '<button class="tab '+(cat===category?'active':'')+'" aria-pressed="'+(cat===category)+'" data-category="'+cat+'">'+cat+'</button>').join('')+'</div><div class="tabs"><select id="type" aria-label="유형">'+optionsSelect(types,type)+'</select><select id="mode" aria-label="풀이 분량"><option value="0">무제한</option>'+goals.map(g=>'<option value="'+g+'"'+(String(g)===mode?' selected':'')+'>'+g+'문제씩</option>').join('')+'</select></div></div>';
}
function quiz() {
  const id = queue[cursor];
  const top = review ? '' : filters();
  if (id === undefined) {
    const complete = queue.length > 0;
    return top+'<section class="card"><h2>'+(complete?'이번 풀이 완료':'이 분야에 해당 유형의 문제가 없습니다.')+'</h2><p class="empty">'+(complete?'이번 세트에서 '+queue.length+'문제를 풀었습니다.':'분야나 유형을 변경해 보세요.')+'</p>'+(complete?'<button class="secondary" data-action="reset">다시 풀기</button>':'')+'</section>';
  }
  const [cat, tag, prompt, correct, wrongA, wrongB, explanation, check, code, wrongC, source] = questions[id];
  const saved = data.saved.includes(id);
  const choices = [correct,wrongA,wrongB,wrongC];
  const choiceButtons = choiceOrder[id].map((choice,index) => {
    const style = answered ? (choice===0?'good':choice===selected?'bad':'') : choice===selected?'selected':'';
    return '<button class="option '+style+'" data-choice="'+choice+'" aria-pressed="'+(choice===selected)+'" '+(answered?'disabled':'')+'><b>'+('ABCD'[index])+'</b>'+escape(choices[choice])+'</button>';
  }).join('');
  return top+'<section class="card question"><div class="question-top"><div><span class="pill mint">'+cat+'</span><span class="pill">'+tag+'</span></div><span class="counter">'+(review?'복습':'문제 '+(cursor+1)+' / '+queue.length)+'</span><button class="star '+(saved?'on':'')+'" data-action="star" aria-pressed="'+saved+'" aria-label="'+(saved?'즐겨찾기 해제':'즐겨찾기 추가')+'">'+(saved?'★':'☆')+'</button></div><h2 id="prompt" tabindex="-1">'+escape(prompt)+'</h2>'+(code?'<pre><code>'+escape(code)+'</code></pre>':'')+'<div class="options" aria-label="선택지">'+choiceButtons+'</div>'+(answered?'<div class="response" id="feedback" tabindex="-1"><strong class="'+(selected===0?'good':'bad')+'">'+(selected===0?'✓ 정답입니다':'오답입니다')+'</strong><p><b>정답</b> · '+escape(correct)+'</p><p>'+escape(explanation)+'</p><p><b>확인 방법</b> · '+escape(check)+'</p><a class="source" href="'+escape(source)+'" target="_blank" rel="noopener noreferrer">공식 문서 보기 ↗</a></div>':'')+'<div class="actions">'+(review?'<button class="secondary" data-action="back">즐겨찾기로</button>':'')+(answered?'<button class="primary" data-action="next">'+(review?'복습 완료':cursor+1===queue.length?'결과 보기':'다음 문제 →')+'</button>':'<button class="primary" data-action="submit" '+(selected===null?'disabled':'')+'>정답 확인</button>')+'</div></section>';
}
function savedList() {
  return '<section class="card"><h2>저장한 문제 · '+data.saved.length+'개</h2>'+(data.saved.map(id => {
    const [cat,tag,prompt] = questions[id];
    return '<div class="list-row"><div><span class="pill mint">'+cat+'</span><span class="pill">'+tag+'</span><p>'+escape(prompt)+'</p></div><button class="secondary" data-review="'+id+'">다시 풀기</button></div>';
  }).join('') || '<p class="empty">문제 카드의 별을 누르면 이곳에 저장됩니다.</p>')+'</section>';
}
function history() {
  return '<section class="card"><h2>날짜별 풀이</h2>'+(Object.keys(data.days).sort().reverse().map(date => {
    const day = data.days[date], answers = Object.values(day.answers);
    return '<div class="list-row"><div><strong>'+date+'</strong><p>'+answers.length+'문제 풀이 · '+answers.filter(Boolean).length+'문제 정답</p></div><span class="pill '+(day.checked?'mint':'')+'">'+(day.checked?'✓ 출석 완료':'목표 '+day.goal+'문제')+'</span></div>';
  }).join('') || '<p class="empty">문제를 풀면 날짜별 기록이 표시됩니다.</p>')+'</section>';
}
function render(focus) {
  const [title,subtitle] = titles[view];
  $('page-title').textContent = review && view==='quiz' ? '즐겨찾기 복습' : title;
  $('subtitle').textContent = subtitle;
  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === (review?'saved':view);
    button.classList.toggle('active',active);
    button.setAttribute('aria-current',active?'page':'false');
  });
  content.innerHTML = view==='quiz' ? quiz() : view==='saved' ? savedList() : history();
  stats();
  if (focus) content.querySelector(focus)?.focus();
}
document.querySelector('nav').onclick = event => {
  const button = event.target.closest('[data-view]');
  if (!button || pending) return;
  if (review) reset();
  view = button.dataset.view;
  render();
};
content.onchange = event => {
  if (event.target.id==='type') type = event.target.value;
  if (event.target.id==='mode') mode = event.target.value;
  const focus = '#'+event.target.id;
  reset(); render(focus);
};
content.onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const id = queue[cursor];
  const {choice, action, category:pick, review:savedId} = button.dataset;
  if (pick !== undefined) {
    category = pick; reset(); render('[data-category="'+pick+'"]');
  } else if (savedId !== undefined) {
    queue = [Number(savedId)]; cursor = 0; selected = null; answered = false; review = true; view = 'quiz'; render('#prompt');
  } else if (choice !== undefined && !answered) {
    selected = Number(choice); render('[data-choice="'+choice+'"]');
  } else if (action==='star') {
    if (remote) return runRemote(async () => {
      await saveChange({action:'star', id:questionIds[id], saved:!data.saved.includes(id)});
      render('[data-action="star"]');
    });
    data.saved = data.saved.includes(id) ? data.saved.filter(item=>item!==id) : [...data.saved,id];
    persist(); render('[data-action="star"]');
  } else if (action==='submit' && !answered && selected!==null) {
    if (remote) return runRemote(async () => {
      await saveChange({action:'answer', id:questionIds[id], correct:selected===0});
      answered = true;
      render('#feedback');
    });
    answered = true;
    const today = dateKey();
    const day = data.days[today] ??= {answers:{},checked:false,goal:data.goal};
    if (!Object.hasOwn(day.answers,id)) day.answers[id] = selected===0;
    markDay(day); persist(); render('#feedback');
  } else if (action==='back' || (action==='next' && review)) {
    reset(); view = 'saved'; render();
  } else if (action==='next') {
    cursor++; selected = null; answered = false; render('#prompt');
  } else if (action==='reset') {
    reset(); render('#prompt');
  }
};
let displayedDate = dateKey();
setInterval(() => {
  if (displayedDate !== dateKey()) { displayedDate = dateKey(); render(); }
}, 15000);
async function initializeSession() {
  session.hidden = false;
  document.querySelector('.aside-footer').textContent = 'MariaDB에 학습 기록 저장';
  showSession();
  await runRemote(async () => {
    const idsResponse = await fetch('./question-ids.json');
    if (!idsResponse.ok) throw new Error('문제 ID 목록을 불러오지 못했습니다.');
    questionIds = await idsResponse.json();
    if (questionIds.length !== questions.length || new Set(questionIds).size !== questions.length) {
      questionIds = [];
      throw new Error('문제 목록과 ID 목록이 일치하지 않습니다.');
    }
    try {
      await enter();
    } catch (error) {
      if (error.status !== 401) throw error;
    }
  });
}
async function enter() {
  loadRemote(await api('state'));
  signedIn = true;
  view = 'quiz';
  $('goal').value = data.goal;
  showSession();
  reset(); render();
}
async function importHistory(local) {
  loadRemote(await api('import', convertState(local, index => questionIds[index])));
  $('goal').value = data.goal;
  reset(); render();
  status.textContent = '브라우저 기록을 가져왔습니다.';
}
if (remote) {
  const form = $('login');
  form.onsubmit = event => {
    event.preventDefault();
    return runRemote(async () => {
      if (!questionIds.length) throw new Error('페이지를 새로고침해 주세요.');
      await api('login', Object.fromEntries(new FormData(form)));
      form.reset();
      await enter();
    });
  };
  $('logout').onclick = () => runRemote(async () => {
    await api('logout', {});
    signedIn = false;
    data = fresh();
    showSession();
  });
  $('import-file').onclick = () => $('history-file').click();
  $('history-file').onchange = event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    return runRemote(async () => {
      if (file.size > 1024 * 1024) throw new Error('1MB 이하의 기록 파일을 선택하세요.');
      let backup;
      try { backup = JSON.parse(await file.text()); }
      catch { throw new Error('유효한 JSON 기록 파일을 선택하세요.'); }
      if (backup?.format !== 'infra-drill-v1' || !Array.isArray(backup.state?.saved) || !backup.state?.days) {
        throw new Error('인프라 드릴에서 내보낸 기록 파일을 선택하세요.');
      }
      await importHistory(backup.state);
    });
  };
  $('import').onclick = () => runRemote(async () => {
    let local;
    try { local = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!local || (!local.saved.length && !Object.keys(local.days).length)) {
      status.textContent = '이 주소의 브라우저에 가져올 기록이 없습니다.';
      return;
    }
    await importHistory(local);
  });
  initializeSession();
} else {
  $('export').hidden = false;
  $('export').onclick = () => {
    const file = new Blob([JSON.stringify({format:key,state:data})], {type:'application/json'});
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'infra-drill-history.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  reset(); render();
}
