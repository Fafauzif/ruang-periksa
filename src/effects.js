const easing = 'cubic-bezier(.16, 1, .3, 1)';
const preference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const animations = new Map();
let reduceMotion = false;
let soundEnabled = false;
let audio;
let nextCueAt = 0;

const cues = {
  open: { frequencies: [392, 523], duration: 0.22, level: 0.024 },
  select: { frequencies: [523], duration: 0.08, level: 0.021 },
  reply: { frequencies: [587], duration: 0.11, level: 0.017 },
  exam: { frequencies: [349, 466], duration: 0.18, level: 0.021 },
  complete: { frequencies: [392, 494, 587], duration: 0.26, level: 0.023 },
  bell: { frequencies: [660, 990, 1320], duration: 0.68, level: 0.055 },
  paper: { frequencies: [330], duration: 0.09, level: 0.013 },
  'step-ok': { frequencies: [523.25, 659.25], spacing: 0.068, duration: 0.17, level: 0.027, wave: 'triangle' },
  snip: { frequencies: [1046.5, 1480], duration: 0.065, attack: 0.004, level: 0.021, wave: 'triangle' },
  'gentle-warn': { frequencies: [329.63, 293.66], spacing: 0.05, duration: 0.105, attack: 0.005, level: 0.017, wave: 'triangle' },
  'star-win': { frequencies: [523.25, 659.25, 783.99], spacing: 0.08, duration: 0.31, level: 0.036, wave: 'triangle' },
  'tuning-fork': { frequencies: [512], duration: 2.15, level: 0.045, attack: 0.006 },
};

function stopAnimations() {
  for (const animation of animations.values()) animation.cancel();
  animations.clear();
}

preference?.addEventListener?.('change', (event) => {
  if (event.matches) stopAnimations();
});

export function setReducedMotion(enabled) {
  reduceMotion = Boolean(enabled);
  if (reduceMotion) stopAnimations();
}

function animate(element, keyframes, duration) {
  if (!element) return;
  animations.get(element)?.cancel();
  if (reduceMotion || preference?.matches || !element.animate) return;
  const animation = element.animate(keyframes, { duration, easing });
  animations.set(element, animation);
  const clear = () => {
    if (animations.get(element) === animation) animations.delete(element);
  };
  animation.addEventListener('finish', clear, { once: true });
  animation.addEventListener('cancel', clear, { once: true });
}

/** Set the complete line immediately, keeping its accessible text and layout stable. */
export function animateLine(element, text) {
  if (!element) return;
  element.textContent = text ?? '';
  animate(element, [{ opacity: 0.84, transform: 'translateY(2px)' }, {
    opacity: 1, transform: 'none',
  }], 145);
}

/** Call when the scene or a scene layer actually changes. */
export function animateScene(element, kind = 'enter') {
  if (kind === 'pose') {
    animate(element, [{ opacity: 0.72 }, { opacity: 1 }], 200);
    return;
  }

  const lift = kind === 'tray' ? 5 : 4;
  animate(element, [{ opacity: 0.82, transform: `translateY(${lift}px)` }, {
    opacity: 1, transform: 'none',
  }], kind === 'tray' ? 175 : 225);
}

export function setSound(enabled) {
  soundEnabled = Boolean(enabled);
  if (!soundEnabled && audio) {
    audio.close().catch(() => {});
    audio = undefined;
    nextCueAt = 0;
  }
}

/** Optional UI sounds. Visible action feedback remains the primary cue. */
export async function playCue(kind) {
  if (!soundEnabled || !Object.hasOwn(cues, kind)) return;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    const context = audio ??= new Audio();
    if (context.state === 'suspended') await context.resume();
    if (!soundEnabled || audio !== context || context.state !== 'running') return;
    const start = context.currentTime;
    if (start < nextCueAt) return;
    nextCueAt = start + 0.06;
    const { frequencies, duration, level, attack = 0.015, spacing = 0, wave = 'sine' } = cues[kind];
    for (const [index,frequency] of frequencies.entries()) {
      const begins = start + spacing * index;
      const envelope = context.createGain();
      envelope.connect(context.destination);
      envelope.gain.setValueAtTime(0.0001, begins);
      envelope.gain.exponentialRampToValueAtTime(level / frequencies.length, begins + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, begins + duration);
      const oscillator = context.createOscillator();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      oscillator.connect(envelope);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(begins);
      oscillator.stop(begins + duration);
    }
  } catch {
    // Audio may be unavailable or blocked. Controls work silently in that case.
  }
}
