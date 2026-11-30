import { labSources } from './content.js';
import { setupLabour } from './labour-lab.js';
import { setupUterus } from './uterus-lab.js';
import './labs.css';

const titles = {
  labour: ['Letak janin dan mekanisme persalinan', 'Fetal position and mechanism of labour'],
  uterus: ['Anatomi uterus dan adneksa', 'Uterus and adnexal anatomy'],
};

const descriptions = {
  labour: ['Amati orientasi janin terhadap panggul ibu dan ikuti gerak kepala selama persalinan.', 'Study fetal orientation in the maternal pelvis and follow the movements of the head during labour.'],
  uterus: ['Pilih struktur untuk melihat bentuk, letak dan kaitannya dengan pemeriksaan klinis.', 'Select a structure to see its shape, location and relevance to clinical examination.'],
};

function references(id, L) {
  const plate = id === 'uterus' ? 'plate-uterus-anatomy' : 'plate-fetal-positions';
  const alt = id === 'uterus' ? L('Ilustrasi cat air model uterus dan adneksa','Watercolour illustration of a uterus and adnexa model') : L('Ilustrasi cat air model panggul dan janin','Watercolour illustration of a pelvis and fetus model');
  return `<details class="lab-references"><summary>${L('Sumber pembelajaran','Learning references')}</summary>
    <ul>${labSources[id].map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul>
    <img class="lab-reference-plate" src="/art/${plate}.webp" alt="${alt}" loading="lazy" decoding="async"></details>`;
}

export function mountLab(host, {id, locale = 'id', reduceMotion = false, heading = true, mode} = {}) {
  if (id !== 'uterus' && id !== 'labour') throw new RangeError('Unknown clinical lab');
  const L = (idText, enText) => locale === 'en' ? enText : idText;
  const setup = id === 'uterus' ? setupUterus : setupLabour;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reduceMotion || motion.matches || document.documentElement.classList.contains('app-reduced');
  host.innerHTML = `<article class="clinical-lab">
    <header class="clinical-lab-heading">${heading ? `<h2>${L(...titles[id])}</h2>` : ''}<p>${L(...descriptions[id])}</p></header>
    <div class="clinical-lab-grid"><section class="lab-visual"><div class="lab-stage-heading">
      <span data-lab-mode role="status">${L('Skema 2D','2D diagram')}</span><button type="button" class="lab-action" data-lab-format hidden></button>
    </div><p class="lab-format-note" data-lab-format-note role="status" hidden></p>
    <div class="lab-scene" data-lab-scene hidden></div><div class="lab-plate" data-lab-plate></div>
    <div class="lab-orbit" data-lab-orbit></div></section><section class="lab-session" data-lab-session></section></div>
    ${references(id, L)}
  </article>`;
  const query = selector => host.querySelector(selector);
  const sceneHost = query('[data-lab-scene]');
  const plateHost = query('[data-lab-plate]');
  const format = query('[data-lab-format]');
  const status = query('[data-lab-mode]');
  const formatNote = query('[data-lab-format-note]');
  let scene = null;
  let useScene = true;
  let disposed = false;
  let controller;
  function refreshFormat() {
    const visible = scene && useScene && !reduced();
    plateHost.hidden = Boolean(visible);
    sceneHost.hidden = !visible;
    format.hidden = !scene || reduced();
    format.textContent = visible ? L('Tampilkan 2D','Show 2D') : L('Tampilkan 3D','Show 3D');
    status.textContent = visible ? L('Model 3D','3D model') : L('Skema 2D','2D diagram');
    const fallback = !reduced() && sceneHost.dataset.modelState === 'fallback';
    formatNote.hidden = !fallback;
    formatNote.textContent = fallback
      ? L('Model 3D tidak dapat dimuat. Latihan tetap tersedia pada skema 2D.', 'The 3D model could not load. You can continue on the 2D diagram.')
      : '';
    scene?.resize();
  }
  const lab = setup({
    L,
    session: query('[data-lab-session]'),
    plate: plateHost,
    orbit: query('[data-lab-orbit]'),
    reduced,
    initialMode: mode,
    getScene: () => scene && useScene && !reduced() ? scene : null,
  });
  const swapFormat = () => { useScene = !useScene; refreshFormat(); lab.update(); };
  format.addEventListener('click', swapFormat);
  async function load3D() {
    if (reduced() || scene || disposed || controller) return;
    const loading = new AbortController();
    controller = loading;
    sceneHost.dataset.modelState = 'loading';
    refreshFormat();
    try {
      const module = id === 'uterus' ? await import('./uterus-scene.js') : await import('./labour-scene.js');
      if (reduced() || disposed || loading.signal.aborted) return;
      const mount = id === 'uterus' ? module.mountUterusScene : module.mountLabourScene;
      const loaded = await mount(sceneHost, {
        L,
        signal: loading.signal,
        label: L(...titles[id]),
        onPick: lab.pick,
        onLost() {
          loading.abort();
          scene?.dispose();
          scene = null;
          sceneHost.dataset.modelState = 'fallback';
          refreshFormat();
          lab.update();
        },
      });
      if (reduced() || disposed || loading.signal.aborted) { loaded?.dispose(); return; }
      scene = loaded;
      sceneHost.dataset.modelState = scene ? 'ready' : 'fallback';
      refreshFormat();
      lab.update();
    } catch {
      if (!loading.signal.aborted) sceneHost.dataset.modelState = 'fallback';
      scene?.dispose();
      scene = null;
      refreshFormat();
      lab.update();
    } finally {
      controller = null;
      if (loading.signal.aborted && !reduced() && !disposed && sceneHost.dataset.modelState !== 'fallback') load3D();
    }
  }
  function motionChanged() {
    if (reduced()) {
      controller?.abort();
      lab.stop?.();
      scene?.dispose();
      scene = null;
      refreshFormat();
      lab.update();
    } else {
      lab.update();
      load3D();
    }
  }
  motion.addEventListener('change', motionChanged);
  load3D();
  return () => {
    disposed = true;
    controller?.abort();
    motion.removeEventListener('change', motionChanged);
    format.removeEventListener('click', swapFormat);
    lab.dispose();
    scene?.dispose();
    host.replaceChildren();
  };
}
