// Local character n-gram nearest neighbour. Small, deliberately inspectable training set.
// The reporter and the independent signal must agree. Missing evidence fails closed.
const Dispatch = (() => {
  const examples = {
    open: [
      'Back in service. Both doors cycle normally.', 'Open to riders on both levels.',
      'Running again after the reset.', 'In passenger service. Testing finished.',
      'Repairs complete. Test ride passed.', 'Normal operation restored.',
    ],
    closed: [
      'Temporarily out of service.', 'Lift offline. Waiting for a part.',
      'Closed until repairs finish.', 'No service during repairs.',
      'Doors jammed, offline.', 'Remains closed until further notice.',
    ],
    unclear: [
      'Waiting for confirmation.', 'Reopening time not yet known.', 'Return to service expected later.',
      'Technician en route to inspect.', 'Test ride scheduled, clearance pending.',
      'Status unavailable. Please call.',
    ],
  };
  function grams(text) {
    const s = ' ' + text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim() + ' ';
    return new Set(Array.from({length:Math.max(0,s.length-2)}, (_,i) => s.slice(i,i+3)));
  }
  const train = Object.entries(examples).flatMap(([label,rows]) =>
    rows.map(text => ({label,features:grams(text)})));
  function predict(text) {
    const query = grams(text);
    const scores = {open:0,closed:0,unclear:0};
    for (const {label,features} of train) {
      let common = 0;
      for (const item of features) if (query.has(item)) common++;
      const sim = 2 * common / (query.size + features.size);
      scores[label] = Math.max(scores[label],sim);
    }
    const [best,next] = Object.keys(scores).sort((a,b) => scores[b]-scores[a]);
    return scores[best] >= 0.32 && scores[best]-scores[next] >= 0.06 ? best : 'unclear';
  }
  function provisional(text) {
    return /\b(expected|estimate\w*|scheduled|planned|may|might|could|pending|unconfirmed|awaiting|unknown|tbd|not|never|no sign.off|en route|if|reportedly|possible|tomorrow|soon|tentative|test(?:ing)? only|staff only|restricted|no public access|barred|cannot|can't|unavailable|until cleared|without clearance|delayed|awaits|forecast|was|yesterday)\b|\?/i.test(text);
  }
  // Classification alone cannot grant access. Require a positive passenger-service phrase.
  function supportsOpening(text) {
    const positive = /\b(back in service|in passenger service|open to riders|running again|normal operation restored|both levels served)\b/i;
    const contrary = /\b(no|out of service|offline|closed|failed|stuck|fault|broken|suspended|only|false|cancelled|unverified|denied|except|but|unless|isn't|wasn't|won't|isn’t|won’t)\b/i;
    return positive.test(text) && !contrary.test(text) && !provisional(text);
  }
  function local(notes) {
    return notes.map(n => ({id:n.id, label:predict(n.text), evidence:n.text}));
  }
  function minutes(s) {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)) throw Error('Expected same-day HH:MM');
    return Number(s.slice(0,2))*60 + Number(s.slice(3));
  }
  const ttl = 30;
  function resolve(scenario,lifts,readings = local(scenario.notes)) {
    const now = minutes(scenario.now);
    const states = {}, audit = {};
    for (const id of lifts) {
      const available = scenario.notes.filter(n => n.asset===id && minutes(n.time)<=now)
        .sort((a,b) => minutes(b.time)-minutes(a.time));
      const top = available.filter(n => n.time===available[0].time);
      const n = top[0];
      const results = n ? readings.filter(r => r.id===n.id) : [];
      const r = results[0];
      let state = 'unknown', reason;
      if (!n) reason = 'No current report';
      else if (top.length !== 1) reason = 'Simultaneous reports need review';
      else if (now-minutes(n.time)>ttl) reason = 'Report older than 30 minutes';
      else if (results.length!==1 || !n.text.trim() || n.text!==r.evidence || scenario.notes.filter(item=>item.id===n.id).length!==1) reason = 'Missing or invalid evidence';
      else if (provisional(n.text)) reason = 'Unconfirmed or future wording';
      else if (!['open','closed'].includes(r.label)) reason = 'Unclear report';
      else if (r.label==='open' && (!supportsOpening(n.text) || predict(n.text)!=='open')) reason = 'Passenger service not established';
      else if (!n.signal) reason = 'No independent signal';
      else if (n.signal!==r.label) reason = 'Signal disagrees with report';
      else {
        state = r.label;
        reason = 'Report and signal agree';
      }
      states[id] = state;
      audit[id] = {state,reason,history:available,reading:r};
    }
    return {states,audit};
  }
  return {local,resolve,predict,provisional,supportsOpening};
})();
if (typeof module !== 'undefined') module.exports = Dispatch;
