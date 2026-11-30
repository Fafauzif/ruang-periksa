const suppressed = new WeakMap();
const dragDistance = 8;
const returnTime = 210;

function moveGhost(ghost, x, y) {
  ghost.style.setProperty('--drag-x', x + 'px');
  ghost.style.setProperty('--drag-y', y + 'px');
}

function makeGhost(root, source, art, x, y) {
  const visual = art?.(source);
  if (!visual) return null;
  const doc = root.ownerDocument;
  const ghost = doc.createElement('div');
  ghost.className = 'exam-drag-ghost';
  ghost.dataset.state = 'dragging';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;

  if (typeof visual === 'string') {
    const image = doc.createElement('img');
    image.src = visual;
    image.alt = '';
    image.draggable = false;
    ghost.append(image);
  } else {
    const clone = visual.cloneNode(true);
    clone.removeAttribute?.('id');
    clone.querySelectorAll?.('[id]').forEach(node => node.removeAttribute('id'));
    ghost.append(clone);
  }
  moveGhost(ghost, x, y);
  doc.body.append(ghost);
  return ghost;
}

function dressTarget(target, readyClass, valid, active) {
  if (!target) return;
  target.classList.toggle(readyClass, active && valid);
  target.classList.toggle('exam-drop-miss', active && !valid);
}

function settleGhost(gesture, target, valid, root) {
  const { ghost, source } = gesture;
  if (!ghost) return;
  const reduce = root.ownerDocument.documentElement.classList.contains('app-reduced')
    || root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    ghost.remove();
    return;
  }
  const bounds = (valid ? target : source).getBoundingClientRect();
  ghost.dataset.state = valid ? 'settling' : 'returned';
  moveGhost(ghost, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
  setTimeout(() => ghost.remove(), returnTime);
}

// Dedicated touch handles drag immediately. Touch gestures on a tool's text
// retain native vertical scrolling and can still use click-to-select.
export function bindExamDrag(root, {
  signal, sourceSelector, targetAt, accept = () => true, ghost, drag, drop, end,
  highlightClass = 'exam-drop-ready',
}) {
  if (signal?.aborted) return;
  let gesture;
  let target;
  let valid = false;
  const options = { signal };
  const find = (x, y, source) => targetAt?.(root.ownerDocument.elementFromPoint(x, y), source) ?? null;

  function begin(origin, id, x, y, pointerType, capture) {
    if (gesture || !origin?.closest) return;
    const source = origin.closest(sourceSelector);
    if (!source || !root.contains(source)) return;
    suppressed.delete(root);
    gesture = { source, id, x, y, pointerType, capture, moved: false };
    if (capture) {
      try { source.setPointerCapture?.(id); } catch {}
    }
  }

  function release(current) {
    if (current?.capture && current.source.hasPointerCapture?.(current.id)) {
      current.source.releasePointerCapture(current.id);
    }
  }

  function move(id, x, y, event) {
    if (gesture?.id !== id) return;
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    if (!gesture.moved) {
      if (Math.hypot(dx, dy) < dragDistance) return;
      if (!gesture.capture && (Math.abs(dy) >= Math.abs(dx) || !event.cancelable)) {
        gesture = undefined;
        return;
      }
      gesture.moved = true;
      gesture.source.classList.add('exam-drag-active');
      gesture.ghost = makeGhost(root, gesture.source, ghost, x, y);
    }
    if (event.cancelable) event.preventDefault();
    const next = find(x, y, gesture.source);
    const nextValid = Boolean(next && accept(gesture.source, next));
    if (target !== next || valid !== nextValid) {
      dressTarget(target, highlightClass, valid, false);
      target = next;
      valid = nextValid;
      dressTarget(target, highlightClass, valid, true);
    }
    if (gesture.ghost) {
      moveGhost(gesture.ghost, x, y);
      gesture.ghost.dataset.valid = String(valid);
    }
    drag?.(gesture.source, dx, dy, { x, y, valid, target, pointerType: gesture.pointerType });
  }

  function finish(id, x, y, canceled = false) {
    if (gesture?.id !== id) return;
    const current = gesture;
    const { source, moved, pointerType } = current;
    const destination = moved && !canceled ? find(x, y, source) : null;
    const accepted = Boolean(destination && accept(source, destination));
    dressTarget(target, highlightClass, valid, false);
    target = null;
    valid = false;
    gesture = undefined;
    release(current);
    source.classList.remove('exam-drag-active');
    if (!moved) return;
    if (canceled) current.ghost?.remove();
    else settleGhost(current, destination, accepted, root);
    end?.(source, { canceled, valid: accepted, target: destination });
    if (canceled) return;
    suppressed.set(root, { x, y, until: performance.now() + 350 });
    drop?.(source, destination, x - current.x, y - current.y, { x, y, valid: accepted, pointerType });
  }

  root.addEventListener('click', event => {
    const lock = suppressed.get(root);
    if (lock && event.detail && performance.now() < lock.until && Math.hypot(event.clientX - lock.x, event.clientY - lock.y) < 36) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
    suppressed.delete(root);
  }, { signal, capture: true });

  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    // A new physical press is independent of the click synthesized at drop.
    suppressed.delete(root);
    const dedicated = event.target.closest('[data-drag-tool]');
    const touch = event.pointerType === 'touch';
    if (touch && (!dedicated || !dedicated.closest(sourceSelector))) return;
    begin(event.target, event.pointerId, event.clientX, event.clientY, event.pointerType, true);
  }, { signal, capture: true });
  root.addEventListener('pointermove', event => {
    if (gesture?.capture) move(event.pointerId, event.clientX, event.clientY, event);
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, event => {
    if (gesture?.capture) finish(event.pointerId, event.clientX, event.clientY, type !== 'pointerup');
  }, options);
  root.addEventListener('contextmenu', event => {
    if (gesture?.pointerType === 'touch') event.preventDefault();
  }, options);

  root.addEventListener('touchstart', event => {
    if (event.touches.length > 1 && gesture?.pointerType === 'touch') finish(gesture.id, 0, 0, true);
    if (event.touches.length === 1) suppressed.delete(root);
    if (event.target.closest('[data-drag-tool]') || event.touches.length !== 1) return;
    const touch = event.changedTouches[0];
    if (touch) begin(event.target, touch.identifier, touch.clientX, touch.clientY, 'touch', false);
  }, { signal, passive: true });
  root.addEventListener('touchmove', event => {
    if (gesture?.capture || !gesture) return;
    for (const touch of event.changedTouches) move(touch.identifier, touch.clientX, touch.clientY, event);
  }, { signal, passive: false });
  for (const type of ['touchend', 'touchcancel']) root.addEventListener(type, event => {
    if (gesture?.capture || !gesture) return;
    for (const touch of event.changedTouches) finish(touch.identifier, touch.clientX, touch.clientY, type === 'touchcancel');
  }, { signal, passive: true });

  signal?.addEventListener('abort', () => {
    if (gesture) finish(gesture.id, 0, 0, true);
  }, { once: true });
}
