const suppressed = new WeakMap();
const dragDistance = 9;
const touchHold = 225;

// An ordinary vertical gesture scrolls. Holding a tool before moving enables a vertical drag.
export function bindExamDrag(root, { signal, sourceSelector, targetAt, drag, drop, highlightClass = 'exam-drop-ready' }) {
  let gesture;
  let target;
  const options = {signal};
  const find = (x,y,source) => targetAt(root.ownerDocument.elementFromPoint(x,y),source);
  function begin(origin, id, x, y, touch = false) {
    suppressed.delete(root);
    const source = origin.closest(sourceSelector);
    if (source) gesture = {source,id,x,y,touch,started:performance.now(),moved:false};
  }
  function move(id,x,y,event) {
    if (gesture?.id !== id) return;
    const dx = x-gesture.x;
    const dy = y-gesture.y;
    if (!gesture.moved) {
      if (Math.hypot(dx,dy) < dragDistance) return;
      if (gesture.touch && Math.abs(dy) >= Math.abs(dx) && performance.now()-gesture.started < touchHold) {
        gesture=undefined;
        return;
      }
      if (gesture.touch && !event.cancelable) {gesture=undefined; return;}
      gesture.moved=true;
      gesture.source.classList.add('exam-drag-active');
    }
    if (event.cancelable) event.preventDefault();
    const next = find(x,y,gesture.source);
    if (target !== next) {
      target?.classList.remove(highlightClass);
      target=next;
      target?.classList.add(highlightClass);
    }
    drag?.(gesture.source,dx,dy);
  }
  function finish(id,x,y,canceled = false) {
    if (gesture?.id !== id) return;
    const {source,moved,x:startX,y:startY} = gesture;
    const destination = moved && !canceled ? find(x,y,source) : null;
    target?.classList.remove(highlightClass);
    target=undefined;
    gesture=undefined;
    source.classList.remove('exam-drag-active');
    if (!moved || canceled) return;
    suppressed.set(root,{x,y,until:performance.now()+350});
    drop(source,destination,x-startX,y-startY);
  }
  root.addEventListener('click',event => {
    const lock=suppressed.get(root);
    if (lock && event.detail && performance.now() < lock.until && Math.hypot(event.clientX-lock.x,event.clientY-lock.y) < 36) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
    suppressed.delete(root);
  },{signal,capture:true});
  root.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === 'touch') return;
    begin(event.target,event.pointerId,event.clientX,event.clientY);
    gesture?.source.setPointerCapture?.(event.pointerId);
  },options);
  root.addEventListener('pointermove',event => {
    if (event.pointerType !== 'touch') move(event.pointerId,event.clientX,event.clientY,event);
  },options);
  for (const type of ['pointerup','pointercancel']) root.addEventListener(type,event => {
    if (event.pointerType !== 'touch') finish(event.pointerId,event.clientX,event.clientY,type==='pointercancel');
  },options);
  root.addEventListener('contextmenu',event => {
    if (gesture?.touch) event.preventDefault();
  },options);
  root.addEventListener('touchstart',event => {
    const touch = event.changedTouches[0];
    if (event.touches.length === 1) begin(event.target,touch.identifier,touch.clientX,touch.clientY,true);
    else if (gesture?.touch) finish(gesture.id,0,0,true);
  },{signal,passive:true});
  root.addEventListener('touchmove',event => {
    for (const touch of event.changedTouches) move(touch.identifier,touch.clientX,touch.clientY,event);
  },{signal,passive:false});
  for (const type of ['touchend','touchcancel']) root.addEventListener(type,event => {
    for (const touch of event.changedTouches) finish(touch.identifier,touch.clientX,touch.clientY,type==='touchcancel');
  },{signal,passive:true});
  signal.addEventListener('abort',() => {
    target?.classList.remove(highlightClass);
    gesture?.source.classList.remove('exam-drag-active');
  },{once:true});
}
