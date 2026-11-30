const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (value = '') => String(value).replace(/[&<>"']/g, char => entities[char]);
export const phrase = (context, id, en) => context.language === 'en' ? en : id;
export const field = (context, row, key) => phrase(context, row?.[key], row?.[key + 'En'] ?? row?.[key]) ?? '';
export const rowLabel = (context, action) => field(context, context.actions.get(action), 'label');
export const finding = (context, action) => field(context, context.actions.get(action), 'observation');
export const sideLabel = (context, side) => side === 'left' ? phrase(context, 'Kiri', 'Left') : phrase(context, 'Kanan', 'Right');
export const recording = (context, action) => context.actions.has(action)
  && (context.attempt.mode !== 'drill' || context.attempt.target?.includes(action));
export const done = (context, action) => context.credited.has(action);
export const instrument = asset =>
  `<img class="exam-equipment-image" src="/art/equipment-${asset}.webp" alt="" loading="lazy" draggable="false">`;

export function prepMessage(context, action) {
  if (!recording(context, action)) return '';
  const missing = (context.assessment.prerequisites[action] ?? []).filter(id => !done(context, id));
  if (!missing.length) return '';
  if (context.attempt.mode === 'exam' || context.attempt.mode === 'competition') {
    return phrase(context, 'Tindakan belum dapat dilakukan.', 'This action is not available yet.');
  }
  return phrase(context, 'Selesaikan persiapan: ', 'Complete preparation: ') +
    missing.map(id => rowLabel(context, id)).join(', ') + '.';
}

export function tryAction(context, action, state, focus, message, sound) {
  const blocked = prepMessage(context, action);
  if (blocked) return feedback(context.state, focus, blocked);
  const notice = message || finding(context, action);
  return {
    state: { ...state, notice },
    ...(recording(context, action) ? { actionId: action } : {}),
    focus, sound,
  };
}

export const feedback = (state, focus, notice = '') => ({
  state: { ...state, notice }, focus,
});

export function control(id, label, { selected, visited = false, className = '', drop, accept, source, position, ariaLabel } = {}) {
  return `<button type="button" class="exam-control ${visited ? 'exam-visited ' : ''}${esc(className)}" data-w-cmd="${esc(id)}"
    data-w-origin="${position ? 'map' : 'text'}"
    ${selected === undefined ? '' : `aria-pressed="${Boolean(selected)}"`}
    ${drop ? `data-w-drop="${esc(drop)}"` : ''}
    ${accept ? `data-w-accept="${esc(accept)}"` : ''}
    ${source ? `data-w-source="${esc(source)}"` : ''}
    ${position ? `style="--point-x:${position[0]}%;--point-y:${position[1]}%"` : ''}
    ${ariaLabel ? `aria-label="${esc(ariaLabel)}"` : ''}>${esc(label)}${visited ? '<span aria-hidden="true"> ✓</span>' : ''}</button>`;
}

export function graduatedControl(context, id, label, value, min, max, step, unit) {
  return `<label class="exam-slider"><span>${esc(label)} <output data-w-value="${esc(id)}">${esc(value)}${esc(unit)}</output></span>
    <input type="range" data-w-control="${esc(id)}" data-w-unit="${esc(unit)}" min="${min}" max="${max}" step="${step}" value="${value}">
  </label>`;
}

export function panel(context, title, description, contents) {
  return `<section class="exam-instrument" aria-label="${esc(title)}">
    <header class="exam-heading"><h3>${esc(title)}</h3><p>${esc(description)}</p></header>
    ${contents}
    <p class="exam-output" role="status">${esc(context.state.notice ?? '')}</p>
  </section>`;
}

export function choiceBar(context, label, options) {
  return `<div class="exam-choices" role="group" aria-label="${esc(label)}">${options.join('')}</div>`;
}

export function sideControls(context, side) {
  return choiceBar(context, phrase(context, 'Sisi pasien', 'Patient side'),
    ['left', 'right'].map(value => control('side-' + value, sideLabel(context, value), { selected: value === side })));
}

export function visualStep(context, id, options = {}) {
  return control(id, rowLabel(context, id), { visited: done(context, id), ...options });
}
