// A monotonic clock. The UI refresh rate never determines elapsed time.
(function (root) {
  'use strict';
  const duration = 60_000;
  const cues = [
    [0, 'The problem', 'Who is struggling, and what are they trying to do?'],
    [12, 'Your idea', 'Explain your idea in one sentence. What changes for that person?'],
    [30, 'The evidence', 'Give one concrete example. What did you learn from it?'],
    [50, 'The next step', 'Finish with one specific request for your listener.'],
  ];

  function createClock(now = () => performance.now()) {
    let elapsed = 0;
    let anchor = null;
    function read() {
      const ms = anchor === null ? elapsed : Math.min(duration, elapsed + now() - anchor);
      if (ms >= duration) {
        elapsed = duration;
        anchor = null;
      }
      const left = Math.ceil((duration - ms) / 1000);
      const phase = ms === duration ? 'finished' : anchor !== null ? 'running' : ms ? 'paused' : 'ready';
      return {
        ms, phase,
        index: ms === duration ? -1 : cues.filter(cue => cue[0]*1000 <= ms).length - 1,
        label: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'),
      };
    }
    function pause() {
      elapsed = read().ms;
      anchor = null;
      return read();
    }
    function toggle() {
      if (read().phase === 'running') return pause();
      if (elapsed >= duration) elapsed = 0;
      anchor = now();
      return read();
    }
    function reset() {
      elapsed = 0;
      anchor = null;
      return read();
    }
    return { read, toggle, pause, reset };
  }
  const api = { createClock, cues, duration };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PitchClock = api;
})(globalThis);
