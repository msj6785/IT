const mistakeReasons = {
  concept:'개념 부족',
  command:'명령어·옵션 혼동',
  output:'출력 해석 오류',
  sequence:'점검 순서 오류',
};
const reasonTypes = {
  concept:['이론','YAML'],
  command:['명령어','옵션'],
  output:['로그','YAML'],
  sequence:['로그','명령어'],
};
function reasonExamples(reason) {
  const ids = new Set();
  for (const day of Object.values(data.days)) {
    for (const [rawId, label] of Object.entries(day.reasons ?? {})) {
      const id = Number(rawId);
      if (label===reason && day.answers[id]===false && activeQuestion(id)) ids.add(id);
    }
  }
  return [...ids].map(id=>questions[id]);
}
function mistakeReview() {
  return '<section class="card"><h2>오답 이유별 복습</h2><p>오답 해설에서 이유를 표시하면 같은 분야에서 보완 문제를 추천합니다. 복습일이 지난 문제와 아직 풀지 않은 문제를 대상으로 합니다.</p>'
    +Object.entries(mistakeReasons).map(([reason,label])=>{
      const examples=reasonExamples(reason);
      return '<div class="list-row"><div><strong>'+label+'</strong><p>표시한 문제 '+examples.length+'개</p></div><button class="secondary" data-mistake-review="'+reason+'" '+(examples.length?'':'disabled')+'>추천 문제 풀기</button></div>';
    }).join('')+'</section>';
}
function focusMistakes(reason) {
  const examples=reasonExamples(reason);
  const categoriesWithMistakes=new Set(examples.map(question=>question[0]));
  const sources=new Set(examples.map(question=>question[10]));
  const subjects=new Set(examples.map(question=>question[1]));
  const types=reasonTypes[reason];
  const today=dateKey(), plan=currentReviewPlan(today);
  const {schedule}=plan;
  const score=id=>{
    const question=questions[id];
    return (types.includes(question[1])?8:0)+(sources.has(question[10])?6:0)+(subjects.has(question[1])?2:0)+(schedule.has(id)?1:0);
  };
  category='전체'; type='전체';
  reset();
  queue=filteredQuestions().filter(id=>categoriesWithMistakes.has(questions[id][0])&&eligibleForQuiz(id,today,plan))
    .map(id=>({id,score:score(id)})).sort((a,b)=>b.score-a.score).slice(0,mode==='0'?20:Number(mode)).map(entry=>entry.id);
  view='quiz';
  guidedReason=reason;
  render('#prompt');
}
function reasonControls(id, date) {
  if (data.days[date]?.answers[id]!==false) return '';
  const current=data.days[date].reasons?.[id];
  return '<div class="mistake-reasons"><b>틀린 이유</b><div class="tabs">'
    +Object.entries(mistakeReasons).map(([reason,label])=>'<button class="tab '+(current===reason?'active':'')+'" data-reason="'+reason+'" aria-pressed="'+(current===reason)+'">'+label+'</button>').join('')
    +'</div></div>';
}
