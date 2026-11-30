import { assessAttempt, stationDuration } from './assessment.js';

export const readingDuration = 60_000;
export const circuitTracks = {
  neuro: ['upper-limb-neuro', 'cranial', 'lower-limb-neuro', 'eye-fundoscopy', 'dix-hallpike-epley'],
  obgyn: ['pregnant-abdomen', 'obstetric-history', 'speculum-exam', 'breast-exam', 'bimanual-pv', 'cervical-smear', 'vaginal-swabs'],
  mixed: ['upper-limb-neuro', 'obstetric-history', 'eye-fundoscopy', 'pregnant-abdomen', 'dix-hallpike-epley'],
};

export function createCircuit({track, count, chartFor, now = Date.now(), uuid = () => crypto.randomUUID()}) {
  if (!Object.hasOwn(circuitTracks, track) || ![3, 5].includes(count)) return null;
  const steps = circuitTracks[track].slice(0, count).map(stationId => ({
    stationId, caseId: chartFor(stationId)?.id, attemptId: uuid(),
  }));
  if (steps.some(step => !step.caseId)) return null;
  return {id:uuid(), track, steps, index:0, phase:'reading', since:now, startedAt:now, endedAt:null};
}

export function normalizeCircuit(value) {
  if (!value || typeof value.id !== 'string' || !Object.hasOwn(circuitTracks, value.track)
      || ![3, 5].includes(value.steps?.length) || !Number.isInteger(value.index)
      || value.index < 0 || value.index >= value.steps.length || !Number.isFinite(value.since)
      || !Number.isFinite(value.startedAt) || !['reading', 'exam', 'between', 'finished'].includes(value.phase)) return null;
  if (value.readingPausedAt != null && (value.phase !== 'reading' || !Number.isFinite(value.readingPausedAt)
      || value.readingPausedAt < value.since || value.readingPausedAt > value.since + readingDuration)) return null;
  if (!value.steps.every((step, i) => step?.stationId === circuitTracks[value.track][i] && typeof step.caseId === 'string'
      && typeof step.attemptId === 'string') || new Set(value.steps.map(step => step.attemptId)).size !== value.steps.length) return null;
  return value;
}

export function circuitRemaining(circuit, now = Date.now()) {
  const duration = circuit.phase === 'reading' ? readingDuration : circuit.phase === 'exam' ? stationDuration('exam') : 0;
  return Math.max(0, circuit.since + duration - (circuit.readingPausedAt ?? now));
}

export function pauseCircuitReading(circuit, now = Date.now()) {
  if (circuit?.phase !== 'reading' || circuit.readingPausedAt != null) return circuit;
  const readingPausedAt = Math.max(circuit.since, Math.min(now, circuit.since + readingDuration));
  return {...circuit, readingPausedAt};
}

export function resumeCircuitReading(circuit, now = Date.now()) {
  if (circuit?.phase !== 'reading' || circuit.readingPausedAt == null) return circuit;
  const {readingPausedAt, ...active} = circuit;
  return {...active, since:now - (readingPausedAt - circuit.since)};
}

export function enterCircuitStation(circuit, now = Date.now()) {
  if (circuit.phase !== 'reading' || circuit.readingPausedAt != null) return circuit;
  return {...circuit, phase:'exam', since:Math.min(now, circuit.since + readingDuration)};
}

export function completeCircuitStation(circuit, attempt, now = Date.now()) {
  if (circuit.phase !== 'exam' || attempt.id !== circuit.steps[circuit.index].attemptId || attempt.endedAt == null) return circuit;
  if (circuit.index === circuit.steps.length - 1) return {...circuit, phase:'finished', since:now, endedAt:now};
  return {...circuit, phase:'between', since:now};
}

export function nextCircuitStation(circuit, now = Date.now()) {
  if (circuit.phase !== 'between') return circuit;
  return {...circuit, phase:'reading', index:circuit.index+1, since:now};
}

export function abandonCircuit(circuit, attempts, expectedId) {
  if (!circuit || circuit.id !== expectedId || circuit.phase === 'finished') return null;
  const activeId = circuit.phase === 'exam' ? circuit.steps[circuit.index].attemptId : null;
  const active = activeId ? attempts.find(item => item.id === activeId && item.circuitId === expectedId && item.endedAt == null) : null;
  return {active:active || null};
}

export const domainNames = {
  communication:['Komunikasi', 'Communication'], technique:['Teknik pemeriksaan', 'Examination technique'],
  findings:['Temuan klinis', 'Clinical findings'], safety:['Penutupan dan keselamatan', 'Closure and safety'],
};

function criterionDomain(group, row) {
  if (Object.hasOwn(domainNames, row.domain)) return row.domain;
  if (Object.hasOwn(domainNames, group.domain)) return group.domain;
  if (Object.hasOwn(domainNames, group.id)) return group.id;
  if (/hygiene|chaperone|safety|close|closure|withdraw|dispose|escalat|confirm-safe/.test(`${group.id} ${row.id}`)) return 'safety';
  if (/introduc|explain|consent|identity|opening|history|communication|red-flag/.test(`${group.id} ${row.id}`)) return 'communication';
  if (/interpret|finding|summar|document|report|decision/.test(`${group.id} ${row.id}`)) return 'findings';
  return 'technique';
}

export const scorePercent = ({points, total}) => total ? Math.round(points / total * 100) : 0;

export function circuitReport(circuit, attempts, chartById) {
  const domains = Object.fromEntries(Object.keys(domainNames).map(id => [id, {points:0, total:0}]));
  const byId = new Map(attempts.map(attempt => [attempt.id, attempt]));
  const weak = [];
  const stations = circuit.steps.flatMap(step => {
    const attempt = byId.get(step.attemptId);
    const chart = chartById(step.caseId);
    if (attempt?.endedAt == null || !chart) return [];
    const result = assessAttempt(chart, attempt);
    for (const group of result.groups) {
      for (const row of group.rows.filter(row => !row.optional)) {
        const bucket = domains[criterionDomain(group,row)];
        const points = row.status === 'done' ? 1 : row.status === 'partial' ? 0.5 : 0;
        bucket.points += points;
        bucket.total++;
        if (points < 1) weak.push({label:row.label, labelEn:row.labelEn, chart, points, attemptId:attempt.id});
      }
    }
    return [{chart, attempt, percent:scorePercent(result)}];
  });
  weak.sort((a,b) => a.points - b.points);
  const totals = Object.values(domains).reduce((sum, domain) => ({points:sum.points + domain.points, total:sum.total + domain.total}), {points:0, total:0});
  return {domains, weak, stations, percent:scorePercent(totals)};
}
