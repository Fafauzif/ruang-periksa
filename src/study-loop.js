export const trackNames = {
  neuro:['Neurologi','Neurology'], obgyn:['Obstetri & ginekologi','Obstetrics & gynaecology'],
  procedures:['Prosedur','Procedures'],
};
const day = 86_400_000;
const intervals = [0, 1, 3, 7, 14, 30];
const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
export const stationTrack = station => station.track || (station.kind === 'procedure' ? 'procedures' : 'neuro');

export function studyStorage() {
  return {circuit:null, decks:{}, cards:{}, circuitCount:0};
}

export function loadStudy(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(`ruang-periksa:study:v4:${userId || 'guest'}`));
    if (isRecord(saved)) return {
      circuit:saved.circuit, decks:isRecord(saved.decks) ? saved.decks : {}, cards:isRecord(saved.cards) ? saved.cards : {},
      circuitCount:Number.isInteger(saved.circuitCount) && saved.circuitCount >= 0 ? saved.circuitCount : 0,
    };
  } catch { /* Play continues if browser storage is unavailable. */ }
  return studyStorage();
}

export function saveStudy(state, userId) {
  try {
    localStorage.setItem(`ruang-periksa:study:v4:${userId || 'guest'}`, JSON.stringify(state));
    return true;
  } catch { return false; }
}

export function answerSchedule(record, correct, now = Date.now()) {
  const level = correct ? Math.min(intervals.length - 1, (record?.level || 0) + 1) : 0;
  return {level, lastAt:now, dueAt:now + intervals[level] * day, missed:Boolean(!correct || record?.missed)};
}

export function readiness({stations, attempts, recordCase, assess}) {
  const tracks = Object.fromEntries(Object.keys(trackNames).map(key => [key, {stations:0, practiced:0, points:0, mastery:0}]));
  const best = new Map();
  const criteria = new Map();
  const finished = attempts.filter(attempt => attempt.endedAt != null)
    .sort((a,b) => Number(new Date(a.endedAt)) - Number(new Date(b.endedAt)));
  for (const attempt of finished) {
    const chart = recordCase(attempt);
    if (!chart) continue;
    const key = chart.stationId || chart.id;
    const result = assess(chart, attempt);
    if (result.total && attempt.mode !== 'drill') best.set(key, Math.max(best.get(key) || 0, result.points/result.total));
    for (const row of result.groups.flatMap(group => group.rows).filter(row => !row.optional)) {
      const skill = `${key}:${row.id}`;
      const prior = criteria.get(skill);
      const level = row.status === 'done' ? Math.min(intervals.length - 1, (prior?.level || 0) + 1) : 0;
      if (!prior && level === 1) continue;
      criteria.set(skill, {id:row.id, chart, attemptId:attempt.id, label:row.label, labelEn:row.labelEn,
        level, dueAt:Number(new Date(attempt.endedAt)) + day * intervals[level]});
    }
  }
  for (const station of stations) {
    const track = tracks[stationTrack(station)];
    if (!track) continue;
    track.stations++;
    if (best.has(station.id)) track.practiced++;
    track.points += best.get(station.id) || 0;
  }
  for (const track of Object.values(tracks)) track.mastery = track.stations ? Math.round(100 * track.points / track.stations) : 0;
  const queue = [...criteria.values()].sort((a,b) => a.dueAt-b.dueAt);
  return {tracks, queue, practiced:best.size,
    mastery:stations.length ? Math.round(100 * [...best.values()].reduce((sum,value) => sum+value,0) / stations.length) : 0};
}
