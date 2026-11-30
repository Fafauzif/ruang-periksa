import { choiceOptions, fetalPositions, gradeMovement, labourMovements, positionQuiz, shuffledMovements } from './content.js';
import { labourPlate } from './plates.js';
import { activeMovement, clampMovement, lastMovement, mapPlayback } from './labour-kinematics.js';

export function setupLabour({L, session, plate, orbit, getScene, reduced, initialMode}) {
  const modes = [
    ['positions', L('Letak dan posisi','Lie and position')],
    ['movements', L('Gerak persalinan','Labour movements')],
    ['quiz', L('Uji diri','Test yourself')],
  ];
  const mode = ['positions', 'movements', 'quiz'].includes(initialMode) ? initialMode : 'positions';
  const state = {mode, view: mode === 'movements' ? 'side' : mode === 'quiz' ? 'inlet' : 'front', landmarks: true, plane: '', position: 0, progress: 0, quiz: 'positions', card: 0, answer: null, correct: 0, ordered: 0};
  let playing = null;
  let currentScene;
  let renderedQuiz;
  let renderedPlate;
  const questions = new Map();
  const label = entry => L(...entry.label);
  const note = entry => L(...entry.note);
  const quizPosition = () => fetalPositions.find(entry => entry.id === positionQuiz[state.card]);
  const quizView = () => state.quiz === 'positions' && quizPosition()?.type === 'vertex' ? 'inlet' : 'side';
  const button = (action, name, attr = '') => `<button class="lab-action" type="button" data-lab-action="${action}" ${attr}>${name}</button>`;
  session.innerHTML = `<div class="lab-tabs" aria-label="${L('Mode pembelajaran','Study mode')}">${modes.map(([id, name]) => button(`mode:${id}`, name, `aria-pressed="${id === state.mode}"`)).join('')}</div>
    <div data-lab-panel="positions"><label class="lab-label" for="lab-position">${L('Letak, presentasi atau posisi','Lie, presentation or position')}</label>
      <select id="lab-position">${fetalPositions.map((entry, index) => `<option value="${index}">${label(entry)}</option>`).join('')}</select>
      <div class="lab-note" data-position-note aria-live="polite"></div>
      <p class="lab-help">${L('Oksiput menandai bagian belakang kepala. Pada pandangan dari bawah, kenali fontanel posterior berbentuk segitiga dan fontanel anterior berbentuk belah ketupat.', 'The occiput is the back of the head. In the view from below, look for the triangular posterior fontanelle and the diamond-shaped anterior fontanelle.')}</p>
    </div>
    <div data-lab-panel="movements" hidden>
      <label class="lab-label" for="lab-movement">${L('Tahap gerak','Movement stage')}</label>
      <input id="lab-movement" type="range" min="0" max="6" step="0.01" value="0">
      <div class="lab-steps" aria-label="${L('Pilih tahap persalinan','Choose a movement stage')}">${labourMovements.map((entry,index) => button(`step:${index}`, index + 1, `aria-label="${label(entry)}"`)).join('')}</div>
      <div class="lab-note" data-movement-note aria-live="polite"></div>
      <div class="lab-transport">${button('previous', L('Sebelumnya','Previous'))}${button('play', L('Putar','Play'))}${button('next', L('Berikutnya','Next'))}</div>
      <p class="lab-help">${L('Gerak dapat tumpang tindih. Urutan belajar ini memisahkan restitusi dari rotasi eksternal dan kelahiran.', 'Movements can overlap. This teaching sequence separates restitution from external rotation and delivery.')}</p>
    </div>
    <div data-lab-panel="quiz" hidden>
      <label class="lab-label" for="lab-quiz">${L('Jenis soal','Question type')}</label><select id="lab-quiz"><option value="positions">${L('Kenali posisi','Identify the position')}</option><option value="order">${L('Urutkan gerak persalinan','Order the movements')}</option></select>
      <div data-quiz-prompt class="lab-note" aria-live="polite"></div><div data-quiz-options class="lab-quiz-options"></div>
      <p data-quiz-feedback class="lab-feedback" role="status"></p>
      ${button('quiz-next', L('Soal berikutnya','Next question'), 'hidden')}
      ${button('quiz-reset', L('Ulangi kuis','Restart quiz'), 'hidden')}
    </div>
    <div class="lab-landmark-controls" data-landmark-panel>
      <label class="lab-check"><input type="checkbox" data-lab-landmarks checked> ${L('Tampilkan penanda anatomi','Show anatomical labels')}</label>
      <label class="lab-label" for="lab-plane">${L('Bidang panggul','Pelvic plane')}</label>
      <select id="lab-plane"><option value="">${L('Tanpa garis bidang','No plane overlay')}</option><option value="inlet">${L('Pintu atas panggul','Pelvic inlet')}</option><option value="midpelvis">${L('Bidang tengah · Stasiun 0','Midpelvis · Station 0')}</option><option value="outlet">${L('Pintu bawah panggul','Pelvic outlet')}</option></select>
    </div>`;
  const q = selector => session.querySelector(selector);
  const answerArea = q('[data-quiz-options]');
  const feedback = q('[data-quiz-feedback]');
  const range = q('#lab-movement');
  const play = q('[data-lab-action="play"]');
  const passing = () => state.mode === 'quiz' && state.quiz === 'positions' ? quizPosition() || fetalPositions[state.position] : fetalPositions[state.position];
  const progressAt = () => {
    if (state.mode === 'movements') return state.progress;
    if (state.mode === 'quiz' && state.quiz === 'order') return Math.max(0, state.ordered - 1);
    return null;
  };

  function showQuiz() {
    const key = `${state.quiz}:${state.card}:${state.answer}:${state.ordered}`;
    if (key === renderedQuiz) return;
    renderedQuiz = key;
    const prompt = q('[data-quiz-prompt]');
    const next = q('[data-lab-action="quiz-next"]');
    const reset = q('[data-lab-action="quiz-reset"]');
    next.hidden = true;
    reset.hidden = true;
    if (state.quiz === 'order') {
      const finished = state.ordered === labourMovements.length;
      prompt.textContent = finished ? L('Ketujuh gerak tersusun dengan benar.', 'You placed all seven movements in order.') : L(`Pilih gerak ke-${state.ordered + 1}.`, `Choose movement ${state.ordered + 1}.`);
      answerArea.innerHTML = finished ? '' : shuffledMovements.map(index => button(`order:${labourMovements[index].id}`, label(labourMovements[index]), index < state.ordered ? 'disabled' : '')).join('');
      reset.hidden = !finished;
      return;
    }
    const current = quizPosition();
    if (!current) {
      prompt.textContent = L(`Jawaban benar: ${state.correct} dari ${positionQuiz.length}.`, `Correct answers: ${state.correct} of ${positionQuiz.length}.`);
      answerArea.replaceChildren();
      reset.hidden = false;
      return;
    }
    prompt.textContent = L(`${state.card + 1}/${positionQuiz.length} · Bagaimana letak, presentasi, atau posisi janin pada skema?`, `${state.card + 1}/${positionQuiz.length} · Which fetal lie, presentation, or position is shown?`);
    if (!questions.has(state.card)) questions.set(state.card, choiceOptions(fetalPositions, current.id));
    answerArea.innerHTML = questions.get(state.card).map(entry => button(`answer:${entry.id}`, label(entry), state.answer ? 'disabled' : '')).join('');
    next.hidden = !state.answer;
  }

  function paintModel(pos = progressAt()) {
    const position = passing();
    const movement = pos === null ? null : labourMovements[activeMovement(pos)];
    const landmarks = state.landmarks || state.mode === 'quiz';
    const plane = state.mode === 'quiz' ? '' : state.plane;
    const scene = getScene();
    const diagramState = {position, movement, progress: pos, landmarks, plane};
    if (scene !== currentScene) scene?.view(state.view);
    currentScene = scene;
    if (scene) {
      scene.update(diagramState);
    } else {
      const key = [state.view, position?.id, movement?.id, landmarks, plane].join(':');
      if (key !== renderedPlate) {
        plate.innerHTML = labourPlate(state.view, diagramState, L);
        renderedPlate = key;
      }
    }
  }
  function update() {
    paintModel();
    const index = activeMovement(state.progress);
    const entry = labourMovements[index];
    range.value = state.progress;
    range.setAttribute('aria-valuetext', label(entry));
    q('[data-position-note]').textContent = note(fetalPositions[state.position]);
    const movementNote = `${index + 1}/${labourMovements.length} · ${label(entry)}. ${note(entry)}`;
    if (q('[data-movement-note]').textContent !== movementNote) q('[data-movement-note]').textContent = movementNote;
    session.querySelectorAll('[data-lab-panel]').forEach(panel => { panel.hidden = panel.dataset.labPanel !== state.mode; });
    for (const [id] of modes) q(`[data-lab-action="mode:${id}"]`).setAttribute('aria-pressed', String(id === state.mode));
    for (let step = 0; step < labourMovements.length; step++) q(`[data-lab-action="step:${step}"]`).setAttribute('aria-pressed', String(step === index));
    q('[data-lab-action="previous"]').disabled = index === 0;
    q('[data-lab-action="next"]').disabled = index === lastMovement;
    q('[data-landmark-panel]').hidden = state.mode === 'quiz';
    play.hidden = reduced();
    play.textContent = playing ? L('Jeda','Pause') : L('Putar','Play');
    if (state.mode === 'quiz') showQuiz();
  }

  function stop() {
    cancelAnimationFrame(playing);
    playing = null;
    update();
  }
  function applyView(view) {
    state.view = view;
    getScene()?.view(view);
    orbit.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control.dataset.labAction === `view:${view}`)));
    update();
  }
  orbit.innerHTML = button('view:front', L('Tampak awal','Initial view'), 'aria-pressed="true"') + button('view:inlet', L('Pandangan dari bawah','View from below'), 'aria-pressed="false"') + button('view:side', L('Tampak samping','Side view'), 'aria-pressed="false"');
  function togglePlay() {
    if (reduced()) return;
    if (playing) { stop(); return; }
    if (state.progress === lastMovement) state.progress = 0;
    const origin = state.progress;
    const begin = performance.now();
    function frame(now) {
      const oldIndex = activeMovement(state.progress);
      state.progress = mapPlayback(origin, now - begin);
      if (state.progress === lastMovement) { stop(); return; }
      playing = requestAnimationFrame(frame);
      if (activeMovement(state.progress) !== oldIndex) update();
      else {
        getScene()?.scrub(state.progress);
        range.value = state.progress;
      }
    }
    playing = requestAnimationFrame(frame);
    update();
  }
  function answer(id) {
    if (state.answer || !quizPosition()) return;
    state.answer = id;
    const current = quizPosition();
    const right = id === current.id;
    if (right) state.correct += 1;
    feedback.textContent = `${right ? L('Benar.','Correct.') : `${L('Jawaban','Answer')}: ${label(current)}.`} ${note(current)}`;
    update();
    q('[data-lab-action="quiz-next"]').focus();
  }
  function order(id) {
    const next = gradeMovement(state.ordered, id);
    feedback.textContent = next === state.ordered ? L('Coba urutan lain.','Try another movement.') : note(labourMovements[state.ordered]);
    if (next === state.ordered) return;
    state.ordered = next;
    update();
    (answerArea.querySelector('button:not(:disabled)') || q('[data-lab-action="quiz-reset"]')).focus();
  }
  function resetQuiz() {
    Object.assign(state, {card: 0, answer: null, correct: 0, ordered: 0});
    questions.clear();
    renderedQuiz = null;
    feedback.textContent = '';
    applyView(quizView());
  }
  function change(event) {
    const control = event.target;
    if (control.id === 'lab-position') {
      state.position = Number(control.value);
      applyView(fetalPositions[state.position].type === 'vertex' ? 'front' : 'side');
    } else if (control.id === 'lab-quiz') {
      state.quiz = control.value;
      resetQuiz();
    } else if (control.id === 'lab-plane') {
      state.plane = control.value;
      applyView(state.plane === 'inlet' ? 'inlet' : state.mode === 'movements' ? 'side' : 'front');
    } else if (control.hasAttribute('data-lab-landmarks')) {
      state.landmarks = control.checked;
      update();
    }
  }
  function click(event) {
    const action = event.target.closest('[data-lab-action]')?.dataset.labAction;
    if (!action) return;
    const [type, id] = action.split(':');
    if (type === 'mode') {
      state.mode = id;
      stop();
      const positionView = fetalPositions[state.position].type === 'vertex' ? 'front' : 'side';
      applyView(id === 'positions' ? positionView : id === 'movements' ? 'side' : quizView());
    } else if (type === 'view') applyView(id);
    else if (type === 'play') togglePlay();
    else if (type === 'answer') answer(id);
    else if (type === 'order') order(id);
    else if (type === 'quiz-next') {
      state.answer = null;
      state.card += 1;
      feedback.textContent = '';
      applyView(quizView());
      (answerArea.querySelector('button') || q('[data-lab-action="quiz-reset"]')).focus();
    } else if (type === 'quiz-reset') {
      resetQuiz();
      answerArea.querySelector('button')?.focus();
    } else {
      const step = type === 'step' ? Number(id) : activeMovement(state.progress) + (type === 'next' ? 1 : -1);
      state.progress = clampMovement(step);
      stop();
    }
  }
  function rangeInput() {
    state.progress = clampMovement(Number(range.value));
    stop();
  }
  session.addEventListener('click', click);
  session.addEventListener('change', change);
  orbit.addEventListener('click', click);
  range.addEventListener('input', rangeInput);
  applyView(state.view);
  return {
    update,
    stop,
    dispose() {
      cancelAnimationFrame(playing);
      session.removeEventListener('click', click);
      session.removeEventListener('change', change);
      orbit.removeEventListener('click', click);
      range.removeEventListener('input', rangeInput);
    },
  };
}
