import { choiceOptions, labelQuiz, structures, structureGroups } from './content.js';
import { sideStructures, uterusPlate } from './plates.js';

export function setupUterus({L, session, plate, orbit, getScene}) {
  const state = {mode: 'explore', view: 'front', structureId: 'fundus', family: 'uterus', card: 0, answer: null, correct: 0};
  const label = entry => L(...entry.label);
  const note = entry => L(...entry.note);
  const byId = id => structures.find(entry => entry.id === id);
  const button = (action, name, attributes = '') => `<button class="lab-action" type="button" data-lab-action="${action}" ${attributes}>${name}</button>`;
  orbit.innerHTML = button('view:front', L('Tampak depan','Anterior view'), 'aria-pressed="true"') + button('view:side', L('Irisan samping','Side view'), 'aria-pressed="false"') + button('view:back', L('Tampak belakang','Posterior view'), 'aria-pressed="false"');
  session.innerHTML = `<div class="lab-tabs" aria-label="${L('Mode pembelajaran','Study mode')}">
    ${button('mode:explore', L('Jelajahi','Explore'), 'aria-pressed="true"')}${button('mode:quiz', L('Kuis label','Label quiz'), 'aria-pressed="false"')}</div>
    <div data-explore-panel><label class="lab-label" for="lab-structure-group">${L('Kelompok anatomi','Anatomical group')}</label>
      <select id="lab-structure-group">${Object.entries(structureGroups).map(([id, wording]) => `<option value="${id}">${L(...wording)}</option>`).join('')}</select>
      <div class="lab-tags" data-lab-structures>${structures.map(entry => button(`pick:${entry.id}`, label(entry), `data-family="${entry.family}"`)).join('')}</div>
      <div data-structure-note class="lab-note" aria-live="polite"><strong></strong><p></p></div>
    </div>
    <div data-explore-quiz hidden><div data-quiz-prompt class="lab-note" aria-live="polite"></div><div data-quiz-options class="lab-quiz-options"></div>
    <p data-quiz-feedback class="lab-feedback" role="status"></p>
      ${button('quiz-next', L('Soal berikutnya','Next question'), 'hidden')}${button('quiz-reset', L('Ulangi kuis','Restart quiz'), 'hidden')}
    </div>`;
  const q = selector => session.querySelector(selector);
  const groupControl = q('#lab-structure-group');
  const quizOptions = q('[data-quiz-options]');
  const feedback = q('[data-quiz-feedback]');
  const visualId = () => state.mode === 'quiz' ? labelQuiz[state.card] : state.structureId;
  const isPosterior = id => id === 'douglas' || id === 'uterosacral';
  let renderedView;
  let quizKey;
  let currentScene;

  function updateQuiz() {
    // The viewport can change while the learner is on a quiz answer button.
    // Keep the existing buttons in the DOM if the question has not changed.
    const key = `${state.card}:${state.answer}`;
    if (key === quizKey) return;
    quizKey = key;
    const current = byId(labelQuiz[state.card]);
    const prompt = q('[data-quiz-prompt]');
    q('[data-lab-action="quiz-next"]').hidden = !state.answer || !current;
    q('[data-lab-action="quiz-reset"]').hidden = Boolean(current);
    prompt.textContent = current
      ? L(`${state.card + 1}/${labelQuiz.length} · Struktur apa yang berwarna emas?`, `${state.card + 1}/${labelQuiz.length} · Which structure is highlighted in gold?`)
      : L(`Jawaban benar: ${state.correct} dari ${labelQuiz.length}.`, `Correct answers: ${state.correct} of ${labelQuiz.length}.`);
    quizOptions.innerHTML = current ? choiceOptions(structures, current.id, state.card).map(entry => button(`answer:${entry.id}`, label(entry), state.answer ? 'disabled' : '')).join('') : '';
  }
  function update() {
    const id = visualId();
    const scene = getScene();
    const plateView = state.view === 'front' ? 'front' : 'side';
    if (renderedView !== plateView) {
      plate.innerHTML = uterusPlate(plateView, L);
      renderedView = plateView;
    }
    for (const shape of plate.querySelectorAll('[data-structure]')) shape.classList.toggle('is-target', shape.dataset.structure === id);
    if (scene !== currentScene) scene?.view(state.view);
    currentScene = scene;
    scene?.update({structureId: id});
    orbit.querySelectorAll('button').forEach(control => {
      const isBack = control.dataset.labAction === 'view:back';
      control.hidden = isBack && !scene;
      const view = !scene && state.view === 'back' ? 'side' : state.view;
      control.setAttribute('aria-pressed', String(control.dataset.labAction === `view:${view}`));
    });
    q('[data-explore-panel]').hidden = state.mode !== 'explore';
    q('[data-explore-quiz]').hidden = state.mode !== 'quiz';
    for (const mode of ['explore','quiz']) q(`[data-lab-action="mode:${mode}"]`).setAttribute('aria-pressed', String(state.mode === mode));
    groupControl.value = state.family;
    for (const control of session.querySelectorAll('[data-family]')) {
      control.hidden = control.dataset.family !== state.family;
      control.setAttribute('aria-pressed', String(control.dataset.labAction === `pick:${state.structureId}`));
    }
    const selected = byId(state.structureId);
    q('[data-structure-note] strong').textContent = label(selected);
    q('[data-structure-note] p').textContent = note(selected);
    if (state.mode === 'quiz') updateQuiz();
  }
  function view(name) {
    state.view = name;
    getScene()?.view(name);
    update();
  }
  function pick(id) {
    const selected = byId(id);
    if (state.mode !== 'explore' || !selected) return;
    state.structureId = id;
    state.family = selected.family;
    if (isPosterior(id)) view(getScene() ? 'back' : 'side');
    else if (state.view !== 'front' && !sideStructures.has(id)) view('front');
    else update();
  }
  function viewQuestion() {
    view(isPosterior(visualId()) ? (getScene() ? 'back' : 'side') : 'front');
  }
  function click(event) {
    const action = event.target.closest('[data-lab-action]')?.dataset.labAction;
    if (!action) return;
    const [type, id] = action.split(':');
    if (type === 'mode') {
      state.mode = id;
      viewQuestion();
    } else if (type === 'view') {
      // Preserve a visible highlight in the 2D quiz when the question is about
      // a structure outside the midsagittal plane.
      if (!getScene() && state.mode === 'quiz' && id !== 'front' && !sideStructures.has(visualId())) return;
      view(id);
    } else if (type === 'pick') pick(id);
    else if (type === 'answer' && state.mode === 'quiz' && !state.answer && visualId()) {
      state.answer = id;
      const correct = id === visualId();
      if (correct) state.correct += 1;
      const result = byId(visualId());
      feedback.textContent = `${correct ? L('Benar.','Correct.') : `${L('Jawaban','Answer')}: ${label(result)}.`} ${note(result)}`;
      update();
      q('[data-lab-action="quiz-next"]').focus();
    } else if (type === 'quiz-next' || type === 'quiz-reset') {
      if (type === 'quiz-reset') { state.card = 0; state.correct = 0; }
      else state.card += 1;
      state.answer = null;
      feedback.textContent = '';
      viewQuestion();
      (quizOptions.querySelector('button') || q('[data-lab-action="quiz-reset"]')).focus();
    }
  }
  function change(event) {
    if (event.target === groupControl) pick(structures.find(entry => entry.family === groupControl.value).id);
  }
  function platePick(event) {
    const shape = event.target.closest('[data-structure]');
    if (shape) pick(shape.dataset.structure);
  }
  session.addEventListener('click', click);
  session.addEventListener('change', change);
  plate.addEventListener('click', platePick);
  orbit.addEventListener('click', click);
  update();
  return {
    update,
    pick,
    dispose() {
      session.removeEventListener('click', click);
      session.removeEventListener('change', change);
      plate.removeEventListener('click', platePick);
      orbit.removeEventListener('click', click);
    },
  };
}
