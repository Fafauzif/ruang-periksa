const objects = [
  {
    id: 'files', action: 'files', icon: 'folder-open', label: ['Pilih stasiun', 'Choose a station'],
    box: [38.2, 72.1, 16, 16.2], cut: 'polygon(5% 10%, 25% 2%, 73% 1%, 81% 8%, 99% 80%, 99% 98%, 2% 98%, 1% 23%)',
  },
  {
    id: 'book', action: 'journal', icon: 'book-open', label: ['Buku jaga & Kesiapan', 'Shift journal & readiness'],
    box: [54.4, 72.3, 14.6, 15.1], cut: 'polygon(5% 3%, 71% 1%, 99% 76%, 99% 96%, 18% 99%, 2% 33%, 2% 12%)',
  },
  {
    id: 'door', action: 'continue', icon: 'door-open', label: ['Lanjutkan', 'Continue'],
    box: [79.5, 13.4, 14.7, 59.1], cut: 'polygon(4% 6%, 100% 0, 99% 66%, 91% 59%, 85% 58%, 82% 66%, 56% 72%, 50% 82%, 87% 88%, 95% 81%, 97% 99%, 2% 99%)',
  },
  {
    id: 'bell', action: 'circuit', icon: 'timer', label: ['Sirkuit OSCE', 'OSCE circuit'],
    box: [69.5, 71.2, 8.7, 16], cut: 'polygon(36% 9%, 55% 5%, 64% 10%, 61% 15%, 56% 16%, 58% 29%, 79% 38%, 89% 51%, 93% 68%, 99% 87%, 91% 92%, 58% 97%, 13% 95%, 2% 85%, 9% 66%, 12% 50%, 25% 38%, 45% 30%, 45% 16%, 37% 15%)',
  },
  {
    id: 'cards', action: 'flash-drills', icon: 'scan-eye', label: ['Latihan kilat', 'Flash drills'],
    box: [25.7, 75.9, 11.3, 11.4], cut: 'polygon(7% 20%, 26% 20%, 31% 3%, 38% 1%, 53% 13%, 66% 1%, 73% 7%, 70% 23%, 95% 24%, 99% 94%, 2% 94%, 2% 74%)',
  },
  {
    id: 'model', action: 'labs', icon: 'box', label: ['Lab klinis 3D', '3D clinical labs'],
    box: [12.2, 65.5, 13.7, 22.5], cut: 'polygon(4% 28%, 2% 14%, 7% 5%, 22% 1%, 36% 10%, 46% 8%, 51% 5%, 61% 8%, 68% 9%, 77% 2%, 88% 3%, 97% 12%, 99% 27%, 91% 41%, 87% 55%, 81% 68%, 84% 78%, 85% 88%, 74% 95%, 43% 99%, 21% 94%, 12% 88%, 13% 79%, 20% 73%, 17% 59%, 16% 46%)',
  },
  {
    id: 'note', action: 'note', icon: 'heart', label: ['Untukmu', 'For you'],
    box: [78.1, 78.5, 11.4, 9.4], cut: 'polygon(1% 22%, 71% 1%, 97% 74%, 96% 83%, 25% 99%)',
  },
];

function sliceStyle([x, y, w, h], cut) {
  return `--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--sw:${w / 100};--sh:${h / 100};
      --fx:${x / (100 - w)};--fy:${y / (100 - h)};--cut:${cut}`;
}

export function renderDesk({ L, labels, btn, icon, escape }, { active, last } = {}) {
  const resume = active || last;
  const destinations = objects.map(object => ({
    ...object,
    name: L(...object.label),
    action: object.id === 'door' && !resume ? 'files' : object.action,
    extra: object.id === 'door' && resume ? ` data-id="${escape(resume.id)}"` : '',
  }));
  return `<main id="game" class="lobby desk" tabindex="-1" aria-labelledby="desk-title">
    <div class="desk-frame">
      <img class="desk-art" src="/art/nurses-station.webp" width="1672" height="941" fetchpriority="high" alt="" draggable="false">
      <nav class="desk-objects" aria-label="${L('Benda di meja jaga', 'Nurses’ desk objects')}">
        ${destinations.map(({ id, name, action, box, cut, extra }) => `
          <button type="button" class="desk-object desk-${id}" style="${sliceStyle(box, cut)}" data-act="${action}"${extra}>
            ${id === 'files' || id === 'book' ? '<b class="desk-page" aria-hidden="true"></b>' : ''}
            <i class="desk-slice" aria-hidden="true"></i>
            <span class="desk-pin" aria-hidden="true"></span>
            <span class="desk-label">${escape(name)}</span>
          </button>`).join('')}
      </nav>
    </div>
    <div class="desk-brand">
      <h1 id="desk-title">Ruang<br>Periksa</h1>
      <p>${L('Simulasi keterampilan klinis dan OSCE', 'Clinical skills and OSCE simulation')}</p>
    </div>
    ${btn(labels().settings, 'settings', 'settings', 'type="button" class="desk-settings quiet"')}
    <details class="desk-index">
      <summary class="desk-index-toggle gold">${icon('folder-open')}<span>${L('Indeks meja', 'Desk index')}</span>${icon('chevron-down')}</summary>
      <nav class="desk-index-panel" aria-label="${L('Indeks meja jaga', 'Nurses’ desk index')}">
        ${destinations.map(({ id, name, action, extra, icon: symbol }) =>
          btn(name, action, symbol, `type="button" class="desk-index-link" data-object="${id}"${extra}`)
        ).join('')}
      </nav>
    </details>
  </main>`;
}

export function bindDesk(desk) {
  if (!desk) return;
  const index = desk.querySelector('.desk-index');
  let openTimer;
  let openingObject;
  function stopOpening() {
    window.clearTimeout(openTimer);
    openingObject?.classList.remove('is-opening');
    openingObject = undefined;
  }
  desk.addEventListener('click', event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    button.focus({ preventScroll: true });
    // Re-dispatch the completed action so the normal app handler manages focus and the dialog.
    if (button === openingObject && !openTimer) return;
    if (button === openingObject) {
      event.stopPropagation();
      return;
    }
    stopOpening();
    if (!button.matches('.desk-files,.desk-book') ||
      desk.closest('.app-reduced') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    event.stopPropagation();
    openingObject = button;
    button.classList.add('is-opening');
    openTimer = window.setTimeout(() => {
      openTimer = undefined;
      if (button.isConnected && !document.querySelector('dialog[open]')) button.click();
      stopOpening();
    }, 260);
  });
  desk.addEventListener('keydown', event => {
    if (event.key === 'Escape' && index?.open) {
      index.open = false;
      index.querySelector('summary')?.focus();
    }
  });
}
