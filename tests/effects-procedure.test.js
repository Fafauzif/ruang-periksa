import assert from 'node:assert/strict';
import test from 'node:test';
import { playCue, setSound } from '../src/effects.js';

test('procedure audio plays once per enabled cue and shuts down on mute', async () => {
  const original = globalThis.AudioContext;
  const contexts = [];
  const scheduled = [];

  class AudioContextStub {
    state = 'running';
    currentTime = 0;
    destination = {};

    constructor() { contexts.push(this); }

    createGain() {
      return {
        connect() {},
        disconnect() {},
        gain: {setValueAtTime() {}, exponentialRampToValueAtTime() {}},
      };
    }

    createOscillator() {
      return {
        frequency: {value:0},
        connect() {},
        disconnect() {},
        start(at) { scheduled.push({start:at,frequency:this.frequency.value}); },
        stop(at) { scheduled.at(-1).end=at; },
      };
    }

    async close() { this.state='closed'; }
  }

  globalThis.AudioContext=AudioContextStub;
  try {
    const cues=[['step-ok',2],['snip',2],['gentle-warn',2],['star-win',3]];
    for (const [name] of cues) await playCue(name);
    assert.equal(contexts.length,0);

    setSound(true);
    for (const [name,notes] of cues) {
      const count=scheduled.length;
      await playCue(name);
      assert.equal(scheduled.length-count,notes);
      assert.ok(scheduled.slice(count).every(note => note.end > note.start && note.frequency > 0));
      await playCue(name);
      assert.equal(scheduled.length-count,notes);
      contexts[0].currentTime++;
    }
    setSound(false);
    assert.equal(contexts[0].state,'closed');
    await playCue('star-win');
    assert.equal(contexts.length,1);
  } finally {
    setSound(false);
    if (original === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext=original;
  }
});
