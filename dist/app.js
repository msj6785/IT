const $ = id => document.getElementById(id);
const categories = ['전체', 'Network', 'Linux', 'Kubernetes', 'OpenShift', 'Docker', 'Velero'];
const types = ['전체', '이론', '명령어', '옵션', 'YAML', '로그'];
const goals = Array.from({length:10}, (_, index) => (index + 1) * 5);
const sessionSizes = [5, 6, 7, 8, 9, 10];
const normalizeGoal = value => Math.max(5, Math.min(50, Math.ceil(value / 5) * 5));
const activeQuestion = id => categories.includes(questions[id]?.[0]);
const key = 'infra-drill-v1';
const formatter = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'});
const dateKey = (date = new Date()) => formatter.format(date);
const longDate = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'full'});
const weekdayName = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',weekday:'short'});
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const fresh = () => ({goal:5, saved:[], days:{}});
let data = fresh();
let excludedQuestions = new Set();
let reviewingQuestions = new Set();
const remote = window.infraServerStorage === true;
let questionIds = [], pending = false;
let questionIndex = new Map();
let cachedSchedule;
const workspace = document.querySelector('.workspace');
const status = $('storage-status');

try { data = JSON.parse(localStorage.getItem(key)) || fresh(); } catch {}
data.goal = normalizeGoal(data.goal);
excludedQuestions = new Set(data.excluded ?? []);
reviewingQuestions = new Set(data.reviewing ?? []);
async function fetchJson(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {...options, signal:controller.signal});
    if (response.status === 409) throw new Error('이미 출제에서 제외된 문제입니다. 다른 문제로 이동하거나 새로고침하세요.');
    if (!response.ok) throw new Error('서버가 응답하지 못했습니다. 잠시 뒤 다시 시도하세요.');
    return await response.json();
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('응답이 늦어 연결을 종료했습니다. 다시 시도하세요.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
function api(path, body) {
  return fetchJson('./api/' + path, body === undefined ? {} : {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  });
}
function decodeDay(day) {
  const decode = entries => Object.fromEntries(Object.entries(entries)
    .filter(([id]) => questionIndex.has(id))
    .map(([id, value]) => [questionIndex.get(id), value]));
  return {...day, answers:decode(day.answers), reasons:decode(day.reasons ?? {})};
}
function loadRemote(state) {
  data.goal = normalizeGoal(state.goal);
  data.saved = state.saved.map(id => questionIndex.get(id)).filter(id => id !== undefined);
  excludedQuestions = new Set((state.excluded ?? []).map(id => questionIndex.get(id)).filter(id => id !== undefined));
  reviewingQuestions = new Set((state.reviewing ?? []).map(id => questionIndex.get(id)).filter(id => id !== undefined));
  if (state.days) {
    data.days = Object.fromEntries(Object.entries(state.days).map(([date, day]) => [date, decodeDay(day)]));
  } else if (state.day) {
    data.days[state.date] = decodeDay(state.day);
  }
  cachedSchedule = undefined;
}
async function runRemote(operation, message = '학습 기록 저장 중…') {
  if (pending) return;
  pending = true;
  workspace.inert = true;
  status.textContent = message;
  try {
    const focus = await operation();
    status.textContent = '';
    workspace.inert = false;
    if (focus) content.querySelector(focus)?.focus();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    pending = false;
    workspace.inert = false;
  }
}
async function saveChange(change) {
  const state = await api('state?compact=true', change);
  loadRemote(state);
  return state.date ?? dateKey();
}
function currentReviewPlan(today) {
  if (cachedSchedule?.date !== today) {
    cachedSchedule = {date:today, value:reviewPlan(data.days, today, reviewingQuestions)};
  }
  return cachedSchedule.value;
}
function scheduledReviews(today) {
  return currentReviewPlan(today).schedule;
}
function eligibleForQuiz(id, today, plan) {
  const due = plan.schedule.get(id);
  return due ? due <= today : !plan.attempted.has(id);
}
function persist() {
  data.excluded = [...excludedQuestions];
  data.reviewing = [...reviewingQuestions];
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { document.querySelector('.aside-footer').textContent = '브라우저 저장 공간을 사용할 수 없습니다.'; }
}
let view = 'quiz', category = '전체', type = '전체', mode = '0';
let queue = [], cursor = 0, selected = null, answered = false, review = false;
let answerStatus = '', answerError = '', recordedAnswerDate = '', guidedReason = '';
let historyDate = '', historyReturn = 'log', detailId = null, detailReturn = 'saved';
const content = $('content');
const titles = {quiz:['문제 풀기','인프라 기본 개념부터 명령어와 장애 로그까지 연습해 보세요.'],saved:['즐겨찾기','저장한 문제를 다시 풀어보세요.'],log:['학습 기록','한국 시간 기준으로 일일 학습과 출석을 확인하세요.'], 'history-day':['풀이 내역','문제 제목을 눌러 해설을 확인하세요.'], detail:['문제 해설',''], mistakes:['오답 복습','틀린 이유에 맞는 문제를 다시 연습하세요.'], attendance:['전체 출석','일일 목표를 달성한 날짜를 확인하세요.']};
const currentDay = () => data.days[dateKey()] || {answers:{}, checked:false, goal:data.goal};
function stats() {
  const today = dateKey();
  const day = currentDay();
  const answers = Object.values(day.answers);
  const correct = answers.filter(Boolean).length;
  const target = day.checked ? day.goal : data.goal;
  $('date').textContent = longDate.format();
  $('saved-count').textContent = data.saved.filter(activeQuestion).length;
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
    const weekday = weekdayName.format(date);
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
function filteredQuestions() {
  return questions.map((_, id) => id).filter(id =>
    activeQuestion(id) && !excludedQuestions.has(id) && (category === '전체' || questions[id][0] === category) &&
    (type === '전체' || questions[id][1] === type)
  );
}
function reset() {
  const today = dateKey();
  const plan = currentReviewPlan(today);
  const {schedule} = plan;
  const eligible = filteredQuestions().filter(id => eligibleForQuiz(id,today,plan));
  // Overdue reviews come first, followed by new questions.
  eligible.sort((a, b) => (schedule.get(a) ?? '9999').localeCompare(schedule.get(b) ?? '9999'));
  queue = mode==='0' ? eligible : eligible.slice(0,Number(mode));
  cursor = 0; selected = null; answered = false; review = false; answerStatus = ''; recordedAnswerDate = ''; guidedReason = '';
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
  return '<div class="filters"><div class="tabs" aria-label="분야">'+categories.map(cat => '<button class="tab '+(cat===category?'active':'')+'" aria-pressed="'+(cat===category)+'" data-category="'+cat+'">'+cat+'</button>').join('')+'</div><div class="tabs"><select id="type" aria-label="유형">'+optionsSelect(types,type)+'</select><select id="mode" aria-label="풀이 분량"><option value="0">무제한</option>'+sessionSizes.map(g=>'<option value="'+g+'"'+(String(g)===mode?' selected':'')+'>'+g+'문제씩</option>').join('')+'</select></div></div>';
}
function quiz() {
  const id = queue[cursor];
  const top = review ? '' : filters()+(guidedReason?'<p class="counter">추천 복습 · '+mistakeReasons[guidedReason]+'</p>':'');
  const today = dateKey();
  const plan = currentReviewPlan(today);
  const {schedule} = plan;
  if (id === undefined) {
    if (guidedReason) return top+'<section class="card"><h2>'+(queue.length?'추천 복습 완료':'지금 추천할 문제가 없습니다')+'</h2><button class="secondary" data-action="mistake-back">오답 복습으로</button></section>';
    const matches = filteredQuestions();
    const available = matches.some(item => eligibleForQuiz(item,today,plan));
    const upcoming = matches.map(item => schedule.get(item)).filter(date => date > today).sort()[0];
    const title = queue.length ? '이번 풀이 완료' : matches.length ? '오늘 풀 수 있는 문제를 모두 풀었어요' : '해당 유형의 문제가 없습니다';
    const detail = available ? '아직 풀 수 있는 문제가 있습니다.' : upcoming ? '다음 복습일 · ' + upcoming : '새 문제나 예정된 복습 문제가 없습니다.';
    return top+'<section class="card"><h2>'+title+'</h2><p class="empty">'+detail+'</p>'+(available?'<button class="secondary" data-action="reset">계속 풀기</button>':'')+'</section>';
  }
  const nextReview = schedule.get(id);
  const [cat, tag, prompt, correct, wrongA, wrongB, explanation, check, code, wrongC, source] = questions[id];
  const saved = data.saved.includes(id);
  const choices = [correct,wrongA,wrongB,wrongC];
  const choiceButtons = choiceOrder[id].map((choice,index) => {
    const style = answered ? (choice===0?'good':choice===selected?'bad':'') : choice===selected?'selected':'';
    return '<button class="option '+style+'" data-choice="'+choice+'" aria-pressed="'+(choice===selected)+'" '+(answered?'disabled':'')+'><b>'+('ABCD'[index])+'</b>'+escape(choices[choice])+'</button>';
  }).join('');
  const reviewInfo = answerStatus === 'saving' ? '풀이 기록 저장 중…'
    : answerStatus === 'failed' ? escape(answerError)
    : nextReview ? '<b>다음 복습일</b> · '+escape(nextReview) : '자동 복습에 포함되지 않았습니다.';
  const afterAnswer = answered && !answerStatus && recordedAnswerDate
    ? '<div class="tabs mistake-reasons" role="group" aria-label="복습 여부">'
      +'<button class="tab '+(reviewingQuestions.has(id)?'active':'')+'" data-review-choice="yes" aria-pressed="'+reviewingQuestions.has(id)+'">복습하기</button>'
      +'<button class="tab '+(!reviewingQuestions.has(id)?'active':'')+'" data-review-choice="no" aria-pressed="'+!reviewingQuestions.has(id)+'">복습하지 않기</button>'
      +'<button class="secondary" data-action="exclude">이 문제 출제 제외</button></div>'
    : '';
  const answerAction = answerStatus === 'saving'
    ? '<button class="primary" disabled>저장 중…</button>'
    : answerStatus === 'failed' ? '<button class="primary" data-action="retry-answer">저장 다시 시도</button>'
    : '<button class="primary" data-action="next">'+(review?'복습 완료':cursor+1===queue.length?'결과 보기':'다음 문제 →')+'</button>';
  return top+'<section class="card question"><div class="question-top"><div><span class="pill mint">'+cat+'</span><span class="pill">'+tag+'</span></div><span class="counter">'+(review?'즐겨찾기 복습':(!answered && nextReview?'복습 · ':'')+'문제 '+(cursor+1)+' / '+queue.length)+'</span><button class="star '+(saved?'on':'')+'" data-action="star" aria-pressed="'+saved+'" aria-label="'+(saved?'즐겨찾기 해제':'즐겨찾기 추가')+'">'+(saved?'★':'☆')+'</button></div><h2 id="prompt" tabindex="-1">'+escape(prompt)+'</h2>'+(code?'<pre><code>'+escape(code)+'</code></pre>':'')+'<div class="options" aria-label="선택지">'+choiceButtons+'</div>'+(answered?'<div class="response" id="feedback" tabindex="-1"><strong class="'+(selected===0?'good':'bad')+'">'+(selected===0?'✓ 정답입니다':'오답입니다')+'</strong><p><b>정답</b> · '+escape(correct)+'</p><p>'+escape(explanation)+'</p><p><b>확인 방법</b> · '+escape(check)+'</p><a class="source" href="'+escape(source)+'" target="_blank" rel="noopener noreferrer">공식 문서 보기 ↗</a><p role="status">'+reviewInfo+'</p>'+afterAnswer+(answerStatus?'':reasonControls(id, recordedAnswerDate))+'</div>':'')+'<div class="actions">'+(review?'<button class="secondary" data-action="back">즐겨찾기로</button>':'')+(answered?answerAction:'<button class="primary" data-action="submit" '+(selected===null?'disabled':'')+'>정답 확인</button>')+'</div></section>';
}
function questionLink(id) {
  const [cat, tag, prompt] = questions[id];
  return '<div><span class="pill mint">'+cat+'</span><span class="pill">'+tag+'</span><button class="question-link" data-detail="'+id+'">'+escape(prompt)+'</button></div>';
}
function savedList() {
  const saved = data.saved.filter(activeQuestion);
  const today = dateKey();
  const schedule = scheduledReviews(today);
  return '<section class="card"><h2>저장한 문제 · '+saved.length+'개</h2>'+(saved.map(id => {
    const next = schedule.get(id);
    const action = excludedQuestions.has(id) ? '<span class="pill">출제 제외</span>' : Object.hasOwn(currentDay().answers,id) || next > today ? '<span class="pill">'+(next?'복습 '+next:'오늘 풀이 완료')+'</span>' : '<button class="secondary" data-review="'+id+'">다시 풀기</button>';
    return '<div class="list-row">'+questionLink(id)+action+'</div>';
  }).join('') || '<p class="empty">문제 카드의 별을 누르면 이곳에 저장됩니다.</p>')+'</section>';
}
function history() {
  return '<section class="card"><h2>날짜별 풀이</h2>'+(Object.keys(data.days).sort().reverse().map(date => {
    const day = data.days[date], answers = Object.values(day.answers);
    return '<div class="list-row"><div><button class="question-link" data-date="'+escape(date)+'">'+escape(date)+'</button><p>'+answers.length+'문제 풀이 · '+answers.filter(Boolean).length+'문제 정답</p></div><span class="pill '+(day.checked?'mint':'')+'">'+(day.checked?'✓ 출석 완료':'목표 '+day.goal+'문제')+'</span></div>';
  }).join('') || '<p class="empty">문제를 풀면 날짜별 기록이 표시됩니다.</p>')+'</section>';
}
function attendanceHistory() {
  const days = Object.entries(data.days).filter(([,day]) => day.checked).sort(([a],[b]) => b.localeCompare(a));
  return '<section class="card"><h2>총 '+days.length+'일 출석</h2>'
    +(days.map(([date,day]) => '<div class="list-row"><div><button class="question-link" data-date="'+escape(date)+'">'+escape(date)+'</button><p>목표 '+day.goal+'문제 · '+Object.keys(day.answers).length+'문제 풀이</p></div><span class="pill mint">✓ 출석 완료</span></div>').join('')
      || '<p class="empty">일일 목표를 달성하면 이곳에 출석 날짜가 표시됩니다.</p>')+'</section>';
}
function historyDay() {
  const day = data.days[historyDate];
  const items = Object.entries(day?.answers ?? {}).filter(([id]) => activeQuestion(Number(id)));
  return '<section class="card"><button class="secondary" data-action="history-back">← 날짜 목록</button><h2 class="review-list-title">'+escape(historyDate)+'</h2>'
    +(items.map(([id, correct]) => '<div class="list-row">'+questionLink(Number(id))+'<span class="pill '+(correct?'mint':'')+'">'+(correct?'정답':'오답'+(day.reasons?.[id]?' · '+mistakeReasons[day.reasons[id]]:''))+'</span></div>').join('')
      || '<p class="empty">현재 분야에서 볼 수 있는 풀이가 없습니다.</p>')+'</section>';
}
function questionDetail() {
  const [cat, tag, prompt, correct, wrongA, wrongB, explanation, check, code, wrongC, source] = questions[detailId];
  const choices = [correct, wrongA, wrongB, wrongC];
  const options = choiceOrder[detailId].map((choice, index) => '<li class="option '+(choice===0?'good':'')+'"><b>'+('ABCD'[index])+'</b>'+escape(choices[choice])+(choice===0?' <span class="pill mint">정답</span>':'')+'</li>').join('');
  const excluded = excludedQuestions.has(detailId);
  const next = excluded ? undefined : scheduledReviews(dateKey()).get(detailId);
  return '<section class="card question"><button class="secondary" data-action="detail-back">← '+(detailReturn==='saved'?'즐겨찾기':'풀이 내역')+'</button>'
    +'<div class="review-list-title"><span class="pill mint">'+cat+'</span><span class="pill">'+tag+'</span></div><h2 id="detail-title" tabindex="-1">'+escape(prompt)+'</h2>'
    +(code?'<pre><code>'+escape(code)+'</code></pre>':'')+'<ul class="options detail-options">'+options+'</ul>'
    +'<div class="response"><p>'+escape(explanation)+'</p><p><b>확인 방법</b> · '+escape(check)+'</p>'
    +'<a class="source" href="'+escape(source)+'" target="_blank" rel="noopener noreferrer">공식 문서 보기 ↗</a>'
    +(excluded?'<p>출제 제외</p>':next?'<p><b>복습 예정일</b> · '+escape(next)+'</p>':'')+(detailReturn==='history-day'?reasonControls(detailId,historyDate):'')+'</div></section>';
}
function render(focus) {
  const [title,subtitle] = titles[view];
  $('page-title').textContent = review && view==='quiz' ? '즐겨찾기 복습' : title;
  $('subtitle').textContent = subtitle;
  $('subtitle').hidden = !subtitle;
  const activeView = view==='detail' ? (detailReturn==='saved'?'saved':historyReturn) : view==='history-day'?historyReturn:guidedReason?'mistakes':review?'saved':view;
  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === activeView;
    button.classList.toggle('active',active);
    button.setAttribute('aria-current',active?'page':'false');
  });
  const views = {quiz, saved:savedList, log:history, 'history-day':historyDay, detail:questionDetail, mistakes:mistakeReview, attendance:attendanceHistory};
  content.innerHTML = views[view]();
  stats();
  if (focus) content.querySelector(focus)?.focus();
}
document.querySelector('nav').onclick = event => {
  const button = event.target.closest('[data-view]');
  if (!button || pending) return;
  if (review || guidedReason) reset();
  view = button.dataset.view;
  render();
};
content.onchange = event => {
  if (pending) return;
  if (event.target.id==='type') type = event.target.value;
  if (event.target.id==='mode') mode = event.target.value;
  const focus = '#'+event.target.id;
  reset(); render(focus);
};
content.onclick = event => {
  const button = event.target.closest('button');
  if (!button || pending) return;
  const id = queue[cursor];
  const {choice, action, category:pick, review:savedId} = button.dataset;
  if (button.dataset.mistakeReview !== undefined) {
    focusMistakes(button.dataset.mistakeReview);
  } else if (action==='mistake-back') {
    reset(); view = 'mistakes'; render();
  } else if (button.dataset.reason !== undefined) {
    const reason = button.dataset.reason;
    const reasonId = view==='detail' ? detailId : id;
    const date = view==='detail' ? historyDate : recordedAnswerDate;
    if (remote) return runRemote(async () => {
      await saveChange({action:'reason',id:questionIds[reasonId],reason,date});
      render();
      return '[data-reason="'+reason+'"]';
    });
    const day = data.days[date];
    (day.reasons ??= {})[reasonId] = reason;
    persist(); render('[data-reason="'+reason+'"]');
  } else if (button.dataset.date !== undefined) {
    historyReturn = view;
    historyDate = button.dataset.date;
    view = 'history-day'; render('[data-action="history-back"]');
  } else if (button.dataset.detail !== undefined) {
    detailId = Number(button.dataset.detail);
    detailReturn = view;
    view = 'detail'; render('#detail-title');
  } else if (action==='detail-back') {
    view = detailReturn; render('[data-detail="'+detailId+'"]');
  } else if (action==='history-back') {
    view = historyReturn; render('[data-date="'+historyDate+'"]');
  } else if (pick !== undefined) {
    category = pick; reset(); render('[data-category="'+pick+'"]');
  } else if (savedId !== undefined) {
    if (excludedQuestions.has(Number(savedId)) || Object.hasOwn(currentDay().answers,savedId) || scheduledReviews(dateKey()).get(Number(savedId)) > dateKey()) return;
    queue = [Number(savedId)]; cursor = 0; selected = null; answered = false; review = true; answerStatus = ''; view = 'quiz'; render('#prompt');
  } else if (choice !== undefined && !answered) {
    selected = Number(choice); render('[data-choice="'+choice+'"]');
  } else if (action==='star') {
    if (remote) return runRemote(async () => {
      await saveChange({action:'star', id:questionIds[id], saved:!data.saved.includes(id)});
      render();
      return '[data-action="star"]';
    });
    data.saved = data.saved.includes(id) ? data.saved.filter(item=>item!==id) : [...data.saved,id];
    persist(); render('[data-action="star"]');
  } else if (button.dataset.reviewChoice !== undefined && answered && !answerStatus && recordedAnswerDate) {
    const enabled = button.dataset.reviewChoice==='yes';
    const focus = '[data-review-choice="'+button.dataset.reviewChoice+'"]';
    if (remote) return runRemote(async () => {
      await saveChange({action:'review', id:questionIds[id], review:enabled, date:recordedAnswerDate});
      render();
      return focus;
    });
    if (enabled) reviewingQuestions.add(id);
    else reviewingQuestions.delete(id);
    cachedSchedule = undefined;
    persist();
    render(focus);
  } else if (action==='exclude' && answered && !answerStatus && recordedAnswerDate) {
    if (id === undefined || excludedQuestions.has(id)) return;
    const advance = () => {
      if (review) {
        reset(); view = 'saved';
        render();
        return '[data-detail="'+id+'"]';
      }
      cursor++;
      while (cursor < queue.length && excludedQuestions.has(queue[cursor])) cursor++;
      selected = null; answered = false; answerStatus = ''; recordedAnswerDate = '';
      render();
      return '#prompt';
    };
    if (remote) return runRemote(async () => {
      await saveChange({action:'exclude', id:questionIds[id]});
      return advance();
    }, '출제 제외 저장 중…');
    excludedQuestions.add(id);
    reviewingQuestions.delete(id);
    cachedSchedule = undefined;
    persist();
    content.querySelector(advance())?.focus();
  } else if (action==='submit' && !answered && selected!==null) {
    if (remote) return saveAnswer(id);
    answered = true;
    const today = dateKey();
    recordedAnswerDate = today;
    const day = data.days[today] ??= {answers:{},checked:false,goal:data.goal};
    if (!Object.hasOwn(day.answers,id)) day.answers[id] = selected===0;
    cachedSchedule = undefined;
    markDay(day); persist(); render('#feedback');
  } else if (action==='retry-answer' && answerStatus==='failed') {
    return saveAnswer(id);
  } else if (action==='back' || (action==='next' && review)) {
    reset(); view = 'saved'; render();
  } else if (action==='next') {
    cursor++;
    while (cursor < queue.length && excludedQuestions.has(queue[cursor])) cursor++;
    selected = null; answered = false; answerStatus = ''; render('#prompt');
  } else if (action==='reset') {
    reset(); render('#prompt');
  }
};
async function saveAnswer(id) {
  const retrying = answered;
  pending = true;
  answered = true;
  answerStatus = 'saving';
  status.textContent = '';
  render(retrying ? undefined : '#feedback');
  const filters = content.querySelector('.filters');
  if (filters) filters.inert = true;
  $('goal').disabled = true;
  try {
    recordedAnswerDate = await saveChange({action:'answer', id:questionIds[id], correct:selected===0});
    answerStatus = '';
  } catch (error) {
    answerStatus = 'failed';
    answerError = error.message;
  } finally {
    pending = false;
    $('goal').disabled = false;
    render(answerStatus === 'failed' ? '[data-action="retry-answer"]' : undefined);
  }
}
let displayedDate = dateKey();
setInterval(() => {
  if (!pending && displayedDate !== dateKey()) { displayedDate = dateKey(); reset(); render(); }
}, 15000);
async function initializeStorage() {
  workspace.hidden = true;
  document.querySelector('.aside-footer').textContent = 'MariaDB에 학습 기록 저장';
  await runRemote(async () => {
    questionIds = await fetchJson('./question-ids.json');
    if (questionIds.length !== questions.length || new Set(questionIds).size !== questions.length) {
      questionIds = [];
      throw new Error('문제 목록과 ID 목록이 일치하지 않습니다.');
    }
    questionIndex = new Map(questionIds.map((id, index) => [id,index]));
    loadRemote(await api('state'));
    $('goal').value = data.goal;
    workspace.hidden = false;
    reset(); render();
  }, '학습 기록 불러오는 중…');
}
if (remote) {
  initializeStorage();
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
