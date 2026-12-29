/* Quayplan v0.1 · a finite-domain planning exercise. All times are minutes after 18:00. */
(function (root, build) {
  "use strict";
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Quayplan = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const defaults = Object.freeze({delay: 8, limit: 4, party: 3, outage: false, policy: "access"});
  const cap = 10;
  const count = (items, value) => items.reduce((sum, x) => sum + value(x), 0);
  const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  function validate(s) {
    if (!s || typeof s !== "object" || Object.keys(s).length !== 5 || Object.keys(s).some(k => !Object.hasOwn(defaults, k)) ||
        !integer(s.delay, 0, 24) || !integer(s.limit, 0, cap) ||
        !integer(s.party, 1, 6) || typeof s.outage !== "boolean" || !["access", "riders"].includes(s.policy))
      throw new RangeError("Expected delay 0–24, limit 0–10, party size 1–6, boolean outage and access or riders priority.");
    return {...s};
  }
  function fixture(settings = defaults) {
    const {delay, outage, party} = validate(settings);
    const runs = [
      {id: "Q1", depart: 8, seats: 7, bays: 1, to: {West: 6, East: 12}},
      {id: "Q2", depart: 13, seats: 6, bays: 0, to: {West: 5}},
      {id: "Q3", depart: 19, seats: 7, bays: outage ? 0 : 1, to: {East: 6}}
    ];
    const groups = [
      // Anonymous party, riders, bay requirement, ready time, gate, latest arrival, inbound ferry.
      ["A", 5, 0, 2, "West", 22, false],
      ["B", 3, 0, 4, "East", 26, false],
      ["C", 2, 1, 6, "West", 18, false],
      ["D", 4, 1, 8, "East", 32, false],
      ["E", 1, 0, 7, "West", 24, false],
      ["F", 2, 0, 3, "East", 26, true],
      ["G", party, 0, 4, "East", 24, true]
    ].map(([id, size, bay, ready, gate, by, ferry]) =>
      ({id, size, bay, ready: ready + (ferry ? delay : 0), gate, by, ferry}));
    return {runs, groups};
  }
  function empty(runs) {
    return runs.map(run => ({
      ...run, actual: run.depart, latest: Infinity, load: 0, used: 0, parties: []
    }));
  }
  // There is never a benefit to departing later than the last party's ready time.
  // The minimum of *all* assigned cutoffs prevents a new hold stranding an earlier party.
  function add(run, group, limit) {
    const travel = run.to[group.gate];
    if (!travel || run.load + group.size > run.seats || run.used + group.bay > run.bays) return null;
    const actual = Math.max(run.actual, group.ready);
    const latest = Math.min(run.latest, group.by - travel, run.depart + limit);
    if (actual > latest) return null;
    return {...run, actual, latest, load: run.load + group.size, used: run.used + group.bay,
      parties: [...run.parties, group]};
  }
  function summary(fleet) {
    const byParty = {};
    let served = 0, accessible = 0, hold = 0, wait = 0, needed = 0;
    const runs = fleet.map(run => {
      const delay = run.actual - run.depart;
      served += run.load;
      accessible += run.used;
      hold += delay;
      needed = Math.max(needed, delay);
      for (const g of run.parties) {
        wait += (run.actual - g.ready) * g.size;
        byParty[g.id] = {run: run.id, arrival: run.actual + run.to[g.gate], departure: run.actual};
      }
      const {latest, ...record} = run;
      return {...record, parties: run.parties.map(g => g.id)};
    });
    return {served, accessible, hold, wait, needed, runs, byParty};
  }
  function wins(candidate, current, policy) {
    if (!current) return true;
    const order = policy === "access" ? ["accessible", "served"] : ["served", "accessible"];
    for (const key of order) if (candidate[key] !== current[key]) return candidate[key] > current[key];
    if (candidate.hold !== current.hold) return candidate.hold < current.hold;
    if (candidate.wait !== current.wait) return candidate.wait < current.wait;
    return false; // Stable first optimum in party ID, then Q1/Q2/Q3/unassigned order.
  }
  function firstFit(runs, groups, limit) {
    const fleet = empty(runs);
    for (const g of [...groups].sort((a,b) => a.ready - b.ready || a.id.charCodeAt(0) - b.id.charCodeAt(0))) {
      let pick = -1, chosen = null;
      for (const [i, run] of fleet.entries()) {
        const trial = add(run, g, limit);
        if (trial && (!chosen || trial.actual < chosen.actual)) {
          pick = i;
          chosen = trial;
        }
      }
      if (chosen) fleet[pick] = chosen;
    }
    return summary(fleet);
  }
  function diagnose(runs, group, limit) {
    return runs.map(run => {
      let reason;
      const leg = run.to[group.gate];
      if (!leg) reason = "does not serve " + group.gate;
      else if (group.size > run.seats) reason = "party exceeds total capacity";
      else if (group.bay > run.bays) reason = "no usable bay";
      else if (group.ready > run.depart + limit) reason = "leaves before ready, even at the hold limit";
      else if (Math.max(run.depart, group.ready) + leg > group.by) reason = "would miss the gate cutoff";
      else reason = "feasible alone, subject to other assignments";
      return {run: run.id, reason};
    });
  }
  function analyze(raw = defaults) {
    const settings = validate(raw);
    const {limit, policy} = settings;
    const {runs, groups} = fixture(settings);
    const bins = Array.from({length: cap + 1}, () => ({count: 0, best: null}));
    const force = {};
    const fleet = empty(runs);
    function visit(i) {
      if (i === groups.length) {
        const plan = summary(fleet);
        const bin = bins[plan.needed];
        bin.count++;
        if (wins(plan, bin.best, policy)) bin.best = plan;
        if (plan.needed <= limit) {
          for (const id of Object.keys(plan.byParty)) if (wins(plan, force[id], policy)) force[id] = plan;
        }
        return;
      }
      for (let j = 0; j < fleet.length; j++) {
        const saved = fleet[j], trial = add(saved, groups[i], cap);
        if (!trial) continue;
        fleet[j] = trial;
        visit(i+1);
        fleet[j] = saved;
      }
      visit(i+1); // A party may remain unassigned. No split, double-booking or late arrival.
    }
    visit(0);
    let best = null, feasible = 0;
    const curve = bins.map((bin, n) => {
      feasible += bin.count;
      if (bin.best && wins(bin.best, best, policy)) best = bin.best;
      return {limit: n, served: best.served, accessible: best.accessible, hold: best.hold, feasible, best};
    });
    const optimum = curve[limit].best;
    const baseline = firstFit(runs, groups, limit);
    const unassigned = groups.filter(g => !optimum.byParty[g.id]).map(g => {
      const alternate = force[g.id];
      return {id: g.id, reasons: diagnose(runs, g, limit),
        alternate: alternate ? {
          served: alternate.served, accessible: alternate.accessible, run: alternate.byParty[g.id].run,
          displaced: Object.keys(optimum.byParty).filter(id => !alternate.byParty[id]).sort()
        } : null};
    });
    return {
      settings, groups, total: count(groups, g => g.size), bayRequests: count(groups, g => g.bay),
      feasible: curve[limit].feasible, optimum, baseline, unassigned,
      curve: curve.map(({best, ...point}) => point)
    };
  }
  return Object.freeze({defaults, cap, fixture, analyze});
});
