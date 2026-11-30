import { choiceOptions, fetalPositions, gradeMovement, labourMovements, positionQuiz, shuffledMovements } from './content.js';
import { labourPlate } from './plates.js';

export function setupLabour({L, session, plate, orbit, getScene, reduced}) {
  const modes = [
    ['positions', L('Letak dan posisi','Lie and position')],
    ['movements', L('Gerak persalinan','Labour movements')],
    ['quiz', L('Uji diri','Test yourself')],
  ];
  const state = {mode: 'positions', view: 'front', landmarks: true, position: 0, movement: 0, quiz: 'positions', card: 0, answer: null, correct: 0, ordered: 0};
  let playing = null;
  let currentScene;
  let renderedQuiz;
  const label = entry => L(...entry.label);
  const note = entry => L(...entry.note);
  const stepAt = index => Number.isInteger(index) && index >= 0 && index < labourMovements.length;
  const quizPosition = () => fetalPositions.find(entry => entry.id === positionQuiz[state.card]);
  const quizView = () => state.quiz === 'positions' && quizPosition()?.type === 'vertex' ? 'inlet' : 'side';
  const button = (action, name, attr = '') => `<button class="lab-action" type="button" data-lab-action="${action}" ${attr}>${name}</button>`;
  session.innerHTML = `<div class="lab-tabs" aria-label="${L('Mode pembelajaran','Study mode')}">${modes.map(([id, name]) => button(`mode:${id}`, name, `aria-pressed="${id === state.mode}"`)).join('')}</div>
    <div data-lab-panel="positions"><label class="lab-label" for="lab-position">${L('Letak, presentasi atau posisi','Lie, presentation or position')}</label>
      <select id="lab-position">${fetalPositions.map((entry, index) => `<option value="${index}">${label(entry)}</option>`).join('')}</select>
      <div class="lab-note" data-position-note aria-live="polite"></div>
      <p class="lab-help">${L('Oksiput menandai bagian belakang kepala. Fontanel posterior berbentuk segitiga dan fontanel anterior berbentuk belah ketupat pada skema pintu atas panggul.', 'The occiput is the back of the head. On the pelvic inlet diagram, the posterior fontanelle is triangular and the anterior fontanelle is diamond-shaped.')}</p>
      <label class="lab-check"><input type="checkbox" data-lab-landmarks checked> ${L('Tampilkan penanda panggul','Show pelvic landmarks')}</label>
    </div>
    <div data-lab-panel="movements" hidden>
      <label class="lab-label" for="lab-movement">${L('Tahap gerak','Movement stage')}</label>
      <input id="lab-movement" type="range" min="0" max="6" step="1" value="0">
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
    </div>`;
  const q = selector => session.querySelector(selector);
  const answerArea = q('[data-quiz-options]');
  const feedback = q('[data-quiz-feedback]');
  const range = q('#lab-movement');
  const play = q('[data-lab-action="play"]');
  const passing = () => state.mode === 'quiz' && state.quiz === 'positions' ? quizPosition() || fetalPositions[state.position] : fetalPositions[state.position];
  const movementAt = () => {
    if (state.mode === 'movements') return labourMovements[state.movement];
    if (state.mode === 'quiz' && state.quiz === 'order') return labourMovements[Math.max(0, state.ordered - 1)];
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
    answerArea.innerHTML = choiceOptions(fetalPositions, current.id, state.card).map(entry => button(`answer:${entry.id}`, label(entry), state.answer ? 'disabled' : '')).join('');
    next.hidden = !state.answer;
  }

  function update() {
    const currentPosition = passing();
    const currentMovement = movementAt();
    const diagramState = {position: currentPosition, movement: currentMovement, landmarks: state.landmarks || state.mode === 'quiz'};
    plate.innerHTML = labourPlate(state.view, diagramState, L);
    const scene = getScene();
    if (scene !== currentScene) scene?.view(state.view);
    currentScene = scene;
    scene?.update({...diagramState, animate: Boolean(playing)});
    range.value = state.movement;
    range.setAttribute('aria-valuetext', label(labourMovements[state.movement]));
    q('[data-position-note]').textContent = note(fetalPositions[state.position]);
    const entry = labourMovements[state.movement];
    q('[data-movement-note]').textContent = `${state.movement + 1}/${labourMovements.length} · ${label(entry)}. ${note(entry)}`;
    session.querySelectorAll('[data-lab-panel]').forEach(panel => { panel.hidden = panel.dataset.labPanel !== state.mode; });
    for (const [id] of modes) q(`[data-lab-action="mode:${id}"]`).setAttribute('aria-pressed', String(id === state.mode));
    for (let index = 0; index < labourMovements.length; index++) q(`[data-lab-action="step:${index}"]`).setAttribute('aria-pressed', String(index === state.movement));
    q('[data-lab-action="previous"]').disabled = state.movement === 0;
    q('[data-lab-action="next"]').disabled = state.movement === labourMovements.length - 1;
    play.hidden = reduced();
    play.textContent = playing ? L('Jeda','Pause') : L('Putar','Play');
    if (state.mode === 'quiz') showQuiz();
  }

  function stop() {
    clearInterval(playing);
    playing = null;
    update();
  }
  function applyView(view) {
    state.view = view;
    getScene()?.view(view);
    orbit.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control.dataset.labAction === `view:${view}`)));
    update();
  }
  orbit.innerHTML = button('view:front', L('Tampak awal','Initial view'), 'aria-pressed="true"') + button('view:inlet', L('Pintu atas panggul','Pelvic inlet'), 'aria-pressed="false"') + button('view:side', L('Tampak samping','Side view'), 'aria-pressed="false"');
  function togglePlay() {
    if (reduced()) return;
    if (playing) { stop(); return; }
    if (state.movement === labourMovements.length - 1) state.movement = 0;
    playing = setInterval(() => {
      state.movement += 1;
      if (state.movement === labourMovements.length - 1) {
        clearInterval(playing);
        update();
        playing = null;
        play.textContent = L('Putar','Play');
      } else update();
    }, 1700);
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
      const step = type === 'step' ? Number(id) : state.movement + (type === 'next' ? 1 : -1);
      if (stepAt(step)) { state.movement = step; stop(); }
    }
  }
  function rangeInput() {
    const step = Number(range.value);
    if (stepAt(step)) { state.movement = step; stop(); }
  }
  session.addEventListener('click', click);
  session.addEventListener('change', change);
  orbit.addEventListener('click', click);
  range.addEventListener('input', rangeInput);
  update();
  return {
    update,
    stop,
    dispose() {
      clearInterval(playing);
      session.removeEventListener('click', click);
      session.removeEventListener('change', change);
      orbit.removeEventListener('click', click);
      range.removeEventListener('input', rangeInput);
    },
  };
}
