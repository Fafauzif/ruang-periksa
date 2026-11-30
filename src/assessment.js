export const RUBRIC_VERSION = '2026.11';

const cranialContact = new Set([
  'light-reflex', 'swinging-light', 'face-touch', 'jaw-strength', 'jaw-jerk',
  'rinne', 'weber', 'shrug', 'head-turn', 'tongue-strength',
]);

export function stationDuration(mode) {
  if (mode === 'exam') return 7 * 60 * 1000;
  if (mode === 'competition') return 14 * 60 * 1000;
  return null;
}

export function actionRequirements(station, row) {
  const baseId = station.stationId || station.baseId || station.id;
  const requirements = [...(row.requires || [])];
  if (baseId === 'cranial' && row.id === 'consent') requirements.push('explain');
  if ((baseId === 'cranial' && cranialContact.has(row.id)) || (baseId === 'motor-reflex' && row.side)) {
    requirements.push('hygiene', 'consent');
  }
  return [...new Set(requirements)];
}

function legacyLedger(attempt) {
  const sequence = [...new Set(attempt.order || [])];
  const unordered = Object.keys(attempt.done || {}).filter(id => attempt.done[id] && !sequence.includes(id));
  const notes = new Map((attempt.log || []).map(note => [note.actionId || note.key, note]));
  return [...sequence, ...unordered].map((actionId, index) => {
    const note = notes.get(actionId);
    return {
      id: `action:${index + 1}`,
      type: 'action', actionId,
      title: note?.title || '', text: note?.text || '', at: note?.at ?? null,
      unknownOrder: index >= sequence.length,
    };
  });
}

export function recordStationAction(attempt, row, {title = row.label, text = row.observation, at = Date.now()} = {}) {
  const ledger = attempt.ledger || legacyLedger(attempt);
  const order = attempt.order || [];
  const log = attempt.log || [];
  const note = {actionId: row.id, title, text, at};
  const last = ledger.at(-1);
  // Clicking the same action again without an intervening action cannot fix its order.
  const actions = last?.type === 'action' && last.actionId === row.id && !last.unknownOrder
    ? ledger
    : [...ledger, {id: `action:${ledger.length + 1}`, type: 'action', ...note}];
  return {
    done: {...attempt.done, [row.id]: true},
    order: order.includes(row.id) ? order : [...order, row.id],
    log: log.some(event => (event.actionId || event.key) === row.id) ? log : [...log, note],
    ledger: actions,
    rubricVersion: RUBRIC_VERSION,
  };
}

function recordedEvidence(station, timeline) {
  const rows = new Map(station.groups.flatMap(group => group.actions).map(row => [row.id, row]));
  const evidence = new Map();
  const inSequence = new Set();

  for (const event of timeline) {
    const row = rows.get(event.actionId);
    if (!row || event.type !== 'action') continue;
    const missing = actionRequirements(station, row).filter(id => !inSequence.has(id));
    const list = evidence.get(row.id) || [];
    const violations = missing.length ? [event.unknownOrder ? 'order-unknown' : 'before-required'] : [];
    list.push({...event, violations, missing});
    evidence.set(row.id, list);
    if (!missing.length) inSequence.add(row.id);
  }

  return {evidence, inSequence};
}

function scoringRows(rows, pairSides) {
  const result = [];
  for (const row of rows) {
    if (result.some(criterion => criterion.actionIds.includes(row.id))) continue;
    const prefix = row.side ? row.id.slice(0, -(row.side.length + 1)) : '';
    const opposite = row.side === 'left' ? 'right' : 'left';
    const paired = pairSides && prefix && rows.find(candidate =>
      candidate.side === opposite && candidate.id === `${prefix}-${opposite}` && Boolean(candidate.optional) === Boolean(row.optional));
    if (!paired) {
      result.push({...row, actionIds: [row.id]});
      continue;
    }
    result.push({
      ...row,
      id: prefix,
      side: undefined,
      label: row.label.split(' · ')[0],
      labelEn: (row.labelEn || row.label).split(' · ')[0],
      actionIds: [row.id, paired.id],
    });
  }
  return result;
}

function gradeRow(row, assessment, attempt, legacy) {
  const evidence = row.actionIds.flatMap(id => assessment.evidence.get(id) || []);
  const credited = legacy
    ? row.actionIds.filter(id => attempt.done?.[id])
    : row.actionIds.filter(id => assessment.inSequence.has(id));
  const missing = row.actionIds.flatMap(id => {
    if (credited.includes(id)) return [];
    return (assessment.evidence.get(id) || []).at(-1)?.missing || [];
  });
  const violations = evidence.flatMap(event => credited.includes(event.actionId) ? [] : event.violations);
  if (row.actionIds.length > 1 && credited.length > 0 && credited.length < row.actionIds.length) {
    violations.push('awaiting-comparison');
  }
  let status = row.optional ? 'optional' : 'missed';
  if (credited.length === row.actionIds.length) status = 'done';
  else if (!row.optional && (credited.length || evidence.length)) status = 'partial';

  return {
    ...row, status, evidence, credited,
    violations: [...new Set(violations)], missing: [...new Set(missing)],
    usedHint: row.actionIds.some(id => attempt.hints?.includes(id)),
    recovered: evidence.some(event => event.violations.length && credited.includes(event.actionId)),
  };
}

export function assessAttempt(station, attempt) {
  const legacy = !attempt.rubricVersion && !Array.isArray(attempt.ledger);
  const timeline = attempt.ledger || legacyLedger(attempt);
  const assessment = recordedEvidence(station, timeline);
  const target = new Set(attempt.target || []);
  const groups = station.groups.map(group => ({
    id: group.id,
    title: group.title,
    titleEn: group.titleEn,
    domain: group.domain,
    rows: scoringRows(group.actions.filter(row => attempt.mode !== 'drill' || target.has(row.id)), !legacy)
      .map(row => gradeRow(row, assessment, attempt, legacy)),
  })).filter(group => group.rows.length);
  const scored = groups.flatMap(group => group.rows.filter(row => !row.optional));
  const completed = scored.filter(row => row.status === 'done').length;
  const partial = scored.filter(row => row.status === 'partial').length;
  const missed = scored.length - completed - partial;
  const reportText = typeof attempt.report === 'string' ? attempt.report : attempt.report?.text;
  const report = attempt.mode === 'competition'
    ? {text: reportText?.trim() || '', status: reportText?.trim() ? 'recorded' : 'missing'}
    : null;
  return {
    rubricVersion: legacy ? 'legacy' : RUBRIC_VERSION,
    total: scored.length, completed, partial, missed, points: completed + partial * 0.5,
    groups, timeline, report,
    retryIds: scored.filter(row => row.status !== 'done').flatMap(row => row.actionIds),
    prerequisites: Object.fromEntries(station.groups.flatMap(group => group.actions)
      .map(row => [row.id, actionRequirements(station, row)])),
  };
}

export function recordConversationActions(station, attempt, topicIds, describe = () => ({})) {
  const rows = station.groups.flatMap(group => group.actions).filter(row =>
    (topicIds.includes(row.intent) || row.dialogueIntents?.some(topic => topicIds.includes(topic)))
    && (attempt.mode !== 'drill' || attempt.target?.includes(row.id)));
  if (!rows.length) return attempt;

  const criteria = assessAttempt(station, attempt).groups.flatMap(group => group.rows);
  const credited = new Set(criteria.flatMap(row => row.credited));
  let updated = attempt;
  for (const row of rows) {
    if (credited.has(row.id) || !actionRequirements(station, row).every(id => credited.has(id))) continue;
    updated = {...updated, ...recordStationAction(updated, row, describe(row))};
    credited.add(row.id);
  }
  return updated;
}

export function retryTarget(result, id) {
  const row = id && result.groups.flatMap(group => group.rows).find(row => row.id === id || row.actionIds.includes(id));
  const target = new Set();

  function add(actionId) {
    if (target.has(actionId) || !Object.hasOwn(result.prerequisites, actionId)) return;
    target.add(actionId);
    for (const requirement of result.prerequisites[actionId]) add(requirement);
  }

  if (row) row.actionIds.forEach(add);
  else if (!id) result.retryIds.forEach(add);
  return [...target];
}
