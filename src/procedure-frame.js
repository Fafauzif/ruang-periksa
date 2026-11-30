const baseUrl = import.meta.env?.BASE_URL || '/';
const moods = new Set(['guide', 'cheer', 'caution', 'celebrate']);
const states = new Set(['done', 'active', 'locked', 'ready']);
const emptyIcon = () => '';
const local = (language, id, en) => language === 'en' ? en : id;
const safe = (value = '') => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const tools = {
  implant: ['proc-tool-implant-applicator'],
  iud: ['proc-tool-iud-inserter'],
  gauze: ['proc-tool-sterile-gauze'],
  instructions: ['proc-tool-instructions'],
  towel: ['proc-tool-warm-towel'],
  maternal: ['proc-tool-maternal-kit', 'kit-apn'],
  newborn: ['proc-tool-newborn-kit', 'proc-tool-baby-blanket'],
};

function art(name, size, className, fallback, handle = false) {
  return `<img class="${className}" src="${baseUrl}art/${name}.webp" width="${size}" height="${size}" alt="" draggable="false" loading="eager" decoding="async"${handle ? ' data-drag-tool' : ''}${fallback ? ` data-fallback="${baseUrl}art/${fallback}.webp"` : ''}>`;
}

export function procedureToolArt(tool, {handle = false} = {}) {
  const picture = tools[tool];
  return picture ? art(picture[0], 320, 'wb-tool-art', picture[1], handle) : '';
}

function starsMarkup(count, icon) {
  return `<span class="wb-stars" aria-hidden="true">${[1,2,3].map(number =>
    `<span class="wb-star" data-earned="${number <= count}">${icon('star')}</span>`
  ).join('')}</span>`;
}

export function renderProcedureGuide({language = 'id', mentor = {}, steps = [], score, elapsed, icon = emptyIcon} = {}) {
  const L = (id,en) => local(language,id,en);
  const title = mentor.banner || L('Meja alat','Procedure bench');
  const mood = moods.has(mentor.mood) ? mentor.mood : 'guide';
  const bubble = mentor.bubble || L(
    'Siapkan pasien dan alat sebelum berlatih pada maneken.',
    'Prepare the patient and equipment before practising on the manikin.'
  );
  const total = steps.length || Number(mentor.totalSteps) || 0;
  const completed = steps.filter(step => step.status === 'done').length;
  const terms = {
    done:L('selesai','complete'), active:L('sedang dilatih','in progress'),
    locked:L('terkunci','locked'), ready:L('siap','ready'),
  };
  const marks = {done:'check',locked:'lock-keyhole'};
  return `<header class="wb-guide">
    <div class="wb-guide-top">
      <h2 id="procedure-bench-title" class="wb-title" tabindex="-1">${safe(title)}</h2>
      <div class="wb-guide-metrics">
        ${total ? `<span class="wb-guide-count"><b class="numerals">${completed}/${total}</b><small>${L('tahap selesai','stages complete')}</small></span>` : ''}
        ${elapsed ? `<span class="wb-guide-clock"><time class="numerals" data-procedure-elapsed>${safe(elapsed)}</time><small>${L('waktu latihan','time in practice')}</small></span>` : ''}
      </div>
    </div>
    <div class="wb-guide-progress">
    ${steps.length ? `<ol class="wb-pips" aria-label="${L('Progres tahapan','Stage progress')}">${steps.map((step,index) => {
      const status = states.has(step.status) ? step.status : 'ready';
      const name = safe(step.label || L('Tahap','Stage') + ' ' + (index + 1));
      return `<li data-status="${status}" title="${name} · ${terms[status]}" ${status === 'active' ? 'aria-current="step"' : ''}>
        <span class="wb-pip-number numerals" aria-hidden="true">${marks[status] ? icon(marks[status]) || index + 1 : index + 1}</span>
        <span class="sr-only">${name} · ${terms[status]}</span>
      </li>`;
    }).join('')}</ol>` : ''}
    ${score ? `<span class="wb-guide-award">${icon('star')}<small>${L('Tanpa ulang','First try')}</small><b class="numerals">${safe(score.perfectCount)}/${safe(score.totalStages)}</b></span>` : ''}
    </div>
    <div class="wb-mentor" data-mentor-mood="${mood}">
      <div class="wb-mentor-portrait">${art('mentor-'+mood,400,'wb-mentor-image')}</div>
      <div class="wb-mentor-bubble${mood === 'caution' ? ' wb-attention' : ''}">
        <strong>Kak Bidan</strong>
        <p>${safe(bubble)}</p>
      </div>
    </div>
  </header>`;
}

export function renderProcedureScorecard({language = 'id', score, icon = emptyIcon} = {}) {
  if (!score) return '';
  const L = (id,en) => local(language,id,en);
  const stamp = safe(score.stamp?.[language === 'en' ? 1 : 0] || L('Latihan selesai','Practice complete'));
  return `<section class="wb-scorecard" data-stars="${score.stars}" aria-labelledby="wb-score-title">
    <div class="wb-score-image">${art('mentor-celebrate',400,'wb-mentor-image')}</div>
    <div class="wb-score-copy">
      <span class="wb-stamp">${icon('clipboard')}${L('Catatan latihan','Practice record')}</span>
      <h3 id="wb-score-title">${stamp}</h3>
      <span class="wb-score-stars" role="img" aria-label="${score.stars} ${L('dari 3 bintang','of 3 stars')}">${starsMarkup(score.stars,icon)}</span>
      <p>${safe(score.perfectCount)}/${safe(score.totalStages)} ${L('tahap tuntas pada percobaan pertama.','stages completed cleanly on the first try.')}</p>
      <button type="button" class="gold" data-act="procedure-check-patient">${icon('stethoscope')}${L('Kembali ke pasien','Return to patient')}</button>
    </div>
  </section>`;
}
