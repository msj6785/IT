// Day keys are ISO calendar dates in Asia/Seoul, independent of device time zone.
const reviewIntervals = [1, 2, 3, 7, 30];
function reviewPlan(days, today, reviewing) {
  const attempts = new Map();
  for (const date of Object.keys(days).sort()) {
    if (date > today) continue;
    for (const id of Object.keys(days[date].answers)) {
      const previous = attempts.get(id);
      attempts.set(id, {count: (previous?.count ?? 0) + 1, last: date});
    }
  }
  const schedule = new Map();
  for (const id of reviewing) {
    const attempt = attempts.get(String(id));
    if (!attempt) continue;
    const interval = reviewIntervals[Math.min(attempt.count - 1, reviewIntervals.length - 1)];
    const next = new Date(attempt.last + 'T00:00:00Z');
    next.setUTCDate(next.getUTCDate() + interval);
    schedule.set(id, next.toISOString().slice(0, 10));
  }
  return {schedule, attempted:new Set([...attempts.keys()].map(Number))};
}
