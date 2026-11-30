import { adjacentStructures, choiceOptions, cutawayStructures, labelQuiz, structures, structureGroups } from './content.js';
import { uterusPlate } from './plates.js';

const anatomy = [...structures, ...adjacentStructures, ...cutawayStructures];
const posterior = new Set(['douglas', 'uterosacral', 'rectum']);
const quizCards = [...labelQuiz, ...cutawayStructures.map(entry => entry.id)];

export function setupUterus({L, session, plate, orbit, getScene, initialMode}) {
  const state = {mode: initialMode === 'quiz' ? 'quiz' : 'explore', view: 'front', family: 'uterus', structureId: 'fundus', cut: false, quiz: 'label', card: 0, answer: null, correct: 0};
  const questions = new Map();
  const label = entry => L(...entry.label);
  const note = entry => L(...entry.note);
  const byId = id => anatomy.find(entry => entry.id === id);
  const button = (action, name, attributes = '') => `<button class="lab-action" type="button" data-lab-action="${action}" ${attributes}>${name}</button>`;
  orbit.innerHTML = button('view:front', L('Tampak depan','Anterior view')) + button('view:side', L('Tampak samping','Side view')) + button('view:back', L('Tampak belakang','Posterior view'));
  session.innerHTML = `<div class="lab-tabs" aria-label="${L('Mode pembelajaran','Study mode')}">
    ${button('mode:explore', L('Jelajahi','Explore'))}${button('mode:quiz', L('Kuis label','Label quiz'))}</div>
    <div data-explore-panel><label class="lab-label" for="lab-structure-group">${L('Kelompok anatomi','Anatomical group')}</label>
      <select id="lab-structure-group">${Object.entries(structureGroups).map(([id, wording]) => `<option value="${id}">${L(...wording)}</option>`).join('')}</select>
      <div class="lab-tags" data-lab-structures>${anatomy.map(entry => button(`pick:${entry.id}`, label(entry), `data-family="${entry.family}"`)).join('')}</div>
      <div data-structure-note class="lab-note" aria-live="polite"><strong></strong><p></p></div>
      <label class="lab-check"><input type="checkbox" data-lab-cutaway> ${L('Tampilkan potongan sagital','Show sagittal cutaway')}</label>
    </div>
    <div data-explore-quiz hidden>
      <label class="lab-label" for="uterus-quiz-mode">${L('Jenis soal','Question type')}</label>
      <select id="uterus-quiz-mode"><option value="label">${L('Kenali label','Identify the highlighted structure')}</option><option value="locate">${L('Temukan struktur','Locate a structure')}</option></select>
      <div data-quiz-prompt class="lab-note" aria-live="polite"></div>
      <p class="lab-format-note" data-quiz-view-note role="status" hidden></p>
      <div data-quiz-options class="lab-quiz-options"></div>
      <p data-quiz-feedback class="lab-feedback" role="status"></p>
      ${button('quiz-next', L('Soal berikutnya','Next question'), 'hidden')}${button('quiz-reset', L('Ulangi kuis','Restart quiz'), 'hidden')}
    </div>`;
  const q = selector => session.querySelector(selector);
  const groupControl = q('#lab-structure-group');
  const cutControl = q('[data-lab-cutaway]');
  const quizOptions = q('[data-quiz-options]');
  const viewNote = q('[data-quiz-view-note]');
  const feedback = q('[data-quiz-feedback]');
  const visualId = () => state.mode === 'quiz' ? quizCards[state.card] : state.structureId;
  const cutaway = id => byId(id)?.family === 'cutaway';
  let renderedPlate;
  let quizKey;
  let currentScene;

  function updateQuiz() {
    const key = `${state.quiz}:${state.card}:${state.answer}`;
    if (key === quizKey) return;
    quizKey = key;
    const current = byId(visualId());
    const prompt = q('[data-quiz-prompt]');
    q('[data-lab-action="quiz-next"]').hidden = !state.answer || !current;
    q('[data-lab-action="quiz-reset"]').hidden = Boolean(current);
    if (!current) {
      prompt.textContent = L(`Jawaban benar: ${state.correct} dari ${quizCards.length}.`, `Correct answers: ${state.correct} of ${quizCards.length}.`);
      quizOptions.replaceChildren();
      return;
    }
    const index = `${state.card + 1}/${quizCards.length}`;
    prompt.textContent = state.quiz === 'label'
      ? L(`${index} · Struktur apa yang diberi penanda emas?`, `${index} · Which structure has the gold highlight?`)
      : L(`${index} · Pilih ${label(current)} pada model atau skema.`, `${index} · Select ${label(current)} on the model or diagram.`);
    if (!questions.has(state.card)) questions.set(state.card, choiceOptions(anatomy, current.id));
    const options = questions.get(state.card).map(entry => button(`answer:${entry.id}`, label(entry), state.answer ? 'disabled' : '')).join('');
    quizOptions.innerHTML = state.quiz === 'label' ? options : `<details class="lab-answer-alternates"><summary>${L('Pilih dari daftar struktur','Choose from structure list')}</summary><div class="lab-quiz-options">${options}</div></details>`;
  }
  function update() {
    const id = visualId();
    const scene = getScene();
    const cut = state.mode === 'quiz' ? cutaway(id) : state.cut;
    const highlight = state.mode === 'quiz' && state.quiz === 'locate' && !state.answer ? null : id;
    if (!scene && currentScene && state.mode === 'quiz') state.view = positionFor(id);
    const plateView = cut ? 'cutaway' : state.view === 'front' ? 'front' : 'side';
    if (!scene) {
      if (renderedPlate !== plateView) {
        plate.innerHTML = uterusPlate(plateView, L);
        renderedPlate = plateView;
      }
      for (const shape of plate.querySelectorAll('[data-structure]')) shape.classList.toggle('is-target', shape.dataset.structure === highlight);
    }
    if (scene !== currentScene) scene?.view(state.view);
    currentScene = scene;
    scene?.update({structureId: highlight, cutaway: cut, contextId: id, mode: state.mode === 'quiz' ? state.quiz : 'explore'});
    orbit.querySelectorAll('button').forEach(control => {
      const name = control.dataset.labAction.split(':')[1];
      control.hidden = !scene && (name === 'back' || (cut && name === 'front'));
      const selected = scene ? state.view : plateView === 'front' ? 'front' : 'side';
      control.setAttribute('aria-pressed', String(name === selected));
    });
    q('[data-explore-panel]').hidden = state.mode !== 'explore';
    q('[data-explore-quiz]').hidden = state.mode !== 'quiz';
    for (const mode of ['explore','quiz']) q(`[data-lab-action="mode:${mode}"]`).setAttribute('aria-pressed', String(state.mode === mode));
    groupControl.value = state.family;
    cutControl.checked = state.cut;
    for (const control of session.querySelectorAll('[data-family]')) {
      control.hidden = control.dataset.family !== state.family;
      control.setAttribute('aria-pressed', String(control.dataset.labAction === `pick:${state.structureId}`));
    }
    const selected = byId(state.structureId);
    q('[data-structure-note] strong').textContent = label(selected);
    q('[data-structure-note] p').textContent = note(selected);
    if (state.mode === 'quiz') {
      const shown = !scene && [...plate.querySelectorAll('[data-structure]')].some(shape => shape.dataset.structure === highlight);
      viewNote.hidden = Boolean(scene || !highlight || shown);
      viewNote.textContent = viewNote.hidden ? '' : plateView === 'front'
        ? L('Lihat tampak samping untuk menemukan penanda soal.', 'Switch to the side view to see the quiz highlight.')
        : L('Lihat tampak depan untuk menemukan penanda soal.', 'Switch to the anterior view to see the quiz highlight.');
      updateQuiz();
    }
  }
  function view(name) {
    state.view = name;
    getScene()?.view(name);
    update();
  }
  function positionFor(id) {
    if (cutaway(id) || id === 'bladder') return 'side';
    if (posterior.has(id)) return getScene() ? 'back' : 'side';
    return 'front';
  }
  function answer(id) {
    if (state.mode !== 'quiz' || state.answer || !visualId() || !byId(id)) return;
    state.answer = id;
    const correct = id === visualId();
    if (correct) state.correct += 1;
    const result = byId(visualId());
    feedback.textContent = `${correct ? L('Benar.','Correct.') : `${L('Jawaban','Answer')}: ${label(result)}.`} ${note(result)}`;
    update();
    q('[data-lab-action="quiz-next"]').focus();
  }
  function pick(id) {
    const selected = byId(id);
    if (!selected) return;
    if (state.mode === 'quiz') {
      if (state.quiz === 'locate') answer(id);
      return;
    }
    state.structureId = id;
    state.family = selected.family;
    state.cut = cutaway(id);
    view(positionFor(id));
  }
  function resetQuiz() {
    state.card = 0;
    state.correct = 0;
    state.answer = null;
    feedback.textContent = '';
    questions.clear();
    quizKey = null;
    view(positionFor(visualId()));
  }
  function click(event) {
    const action = event.target.closest('[data-lab-action]')?.dataset.labAction;
    if (!action) return;
    const [type, id] = action.split(':');
    if (type === 'mode') {
      state.mode = id;
      view(positionFor(visualId()));
    } else if (type === 'view') view(id);
    else if (type === 'pick') pick(id);
    else if (type === 'answer') answer(id);
    else if (type === 'quiz-next' || type === 'quiz-reset') {
      if (type === 'quiz-reset') resetQuiz();
      else {
        state.card += 1;
        state.answer = null;
        feedback.textContent = '';
        view(positionFor(visualId()));
      }
      (quizOptions.querySelector('summary,button') || q('[data-lab-action="quiz-reset"]')).focus();
    }
  }
  function change(event) {
    const control = event.target;
    if (control === groupControl) pick(anatomy.find(entry => entry.family === groupControl.value).id);
    else if (control === cutControl) pick(cutControl.checked ? 'endometrium' : 'fundus');
    else if (control.id === 'uterus-quiz-mode') { state.quiz = control.value; resetQuiz(); }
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
