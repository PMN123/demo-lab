// Integer milliseconds in the editor. No media or subtitle text is sent anywhere.
(function (root) {
  'use strict';
  const day = 86400000;
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  function stamp(ms) {
    const pad = (n, digits = 2) => String(Math.floor(n)).padStart(digits, '0');
    return pad(ms / 3600000) + ':' + pad((ms / 60000) % 60) + ':' +
      pad((ms / 1000) % 60) + '.' + pad(ms % 1000, 3);
  }
  function time(raw) {
    const m = /^(?:(\d{2}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/.exec(raw);
    check(m, 'Use MM:SS.mmm or HH:MM:SS.mmm.');
    return ((Number(m[1] || 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4]);
  }
  function seconds(raw) {
    check(typeof raw === 'number' || typeof raw === 'string', 'Expected a number of seconds.');
    const value = String(raw).trim();
    check(/^\d+(?:\.\d+)?$/.test(value) && Number(value) > 0 && Number(value) <= 86400,
      'Enter a positive duration of up to 86,400 seconds.');
    const [whole, fraction = ''] = value.split('.');
    // Round down to complete milliseconds. Never promise time after the media ends.
    const ms = Number(whole) * 1000 + Number(fraction.slice(0, 3).padEnd(3, '0'));
    check(ms > 0, 'A duration must last at least one millisecond.');
    return ms;
  }
  function probe(report) {
    // Consider the container and every reported video/audio length. A subtitle
    // track must never extend the reference duration used to check itself.
    const lengths = [seconds(report?.format?.duration)];
    const streams = report.streams ?? [];
    check(Array.isArray(streams), 'Expected a stream list.');
    for (const stream of streams) {
      if (['audio', 'video'].includes(stream?.codec_type) && stream.duration !== undefined) {
        lengths.push(seconds(stream.duration));
      }
    }
    return lengths.reduce((max, value) => Math.max(max, value));
  }
  function validate(cues) {
    check(cues.length && cues.length <= 500, 'Use 1–500 cues.');
    let last = 0;
    cues.forEach(({ start, end, text }, i) => {
      const prefix = 'Cue ' + (i + 1) + ' — ';
      check(Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end && end <= day,
        prefix + 'use a positive interval within one day.');
      check(start >= last, prefix + 'keep start times in order.');
      last = start;
      check(text.trim().length && text.length <= 500 && !text.includes('-->') &&
        !/[<>&\u0000-\u0008\u000b-\u001f]/.test(text) && !text.split('\n').some(line => !line.trim()),
        prefix + 'use 1–500 plain text characters without tags, entities, arrows or blank lines.');
    });
    return cues;
  }
  function parse(source) {
    const parts = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '').split(/\n(?:[ \t]*\n)+/);
    check(parts.shift() === 'WEBVTT', 'Expected WEBVTT followed by a blank line.');
    return validate(parts.map((part, i) => {
      const [timing, ...text] = part.split('\n');
      const fields = timing.trim().split(/[ \t]+-->[ \t]+/);
      check(fields.length === 2, 'Cue ' + (i + 1) + ' requires a plain timing line. IDs and metadata are unsupported.');
      return { start: time(fields[0]), end: time(fields[1]), text: text.join('\n') };
    }));
  }
  function serialize(cues) {
    return 'WEBVTT\n\n' + validate(cues).map(c => stamp(c.start) + ' --> ' + stamp(c.end) +
      '\n' + c.text).join('\n\n') + '\n';
  }
  function needed(cue, rate) {
    return Math.ceil(Array.from(cue.text.replace(/\n/g, ' ')).length * 1000 / rate);
  }
  function issues(cues, duration, rate) {
    let latest = 0;
    return cues.map(cue => {
      const reasons = [];
      if (cue.start < latest) reasons.push('Overlap');
      if (needed(cue, rate) > cue.end - cue.start) reasons.push('Too fast');
      if (cue.end > duration) reasons.push('Past end');
      latest = Math.max(latest, cue.end);
      return reasons;
    });
  }
  function repair(cues, duration, rate) {
    return cues.map((cue, i) => {
      const limit = Math.min(cues[i + 1]?.start ?? duration, duration);
      if (limit <= cue.start) return { ...cue };
      const end = Math.min(limit, Math.max(cue.end, cue.start + needed(cue, rate)));
      return { ...cue, end };
    });
  }
  function shift(cues, offset) {
    return validate(cues.map(c => ({ ...c, start: c.start + offset, end: c.end + offset })));
  }
  const api = { stamp, time, seconds, probe, validate, parse, serialize, issues, repair, shift };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Captions = api;
})(globalThis);
