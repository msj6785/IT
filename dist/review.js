// Day keys are ISO calendar dates in Asia/Seoul, independent of device time zone.
const reviewIntervals = [1, 2, 3, 7];
function reviewSchedule(days, today) {
  const attempts = new Map();
  for (const date of Object.keys(days).sort()) {
    if (date > today) continue;
    for (const id of Object.keys(days[date].answers)) {
      const previous = attempts.get(id);
      attempts.set(id, {count: (previous?.count ?? 0) + 1, last: date});
    }
  }
  return new Map([...attempts].map(([id, attempt]) => {
    const interval = reviewIntervals[Math.min(attempt.count - 1, reviewIntervals.length - 1)];
    const next = new Date(attempt.last + 'T00:00:00Z');
    next.setUTCDate(next.getUTCDate() + interval);
    return [Number(id), next.toISOString().slice(0, 10)];
  }));
}
