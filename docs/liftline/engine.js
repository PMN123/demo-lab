// All paths are recomputed after exactly one intervention. No predictive state is committed.
const Engine = (() => {
  function route(network, states, trips) {
    const adj = new Map(network.nodes.map(v => [v, []]));
    for (const {a,b,lift,minutes} of network.edges) {
      if (lift && states[lift] !== 'open') continue;
      adj.get(a).push({to:b,lift,minutes});
      adj.get(b).push({to:a,lift,minutes});
    }
    const cache = new Map();
    function paths(source) {
      if (cache.has(source)) return cache.get(source);
      const todo = new Set(network.nodes);
      const best = new Map([[source, {minutes:0, nodes:[source], lifts:[]}]]);
      while (todo.size) {
        let v, cost = Infinity;
        for (const key of todo) {
          const path = best.get(key);
          if (path && path.minutes < cost) { v = key; cost = path.minutes; }
        }
        if (v === undefined) break;
        todo.delete(v);
        const path = best.get(v);
        for (const {to,lift,minutes} of adj.get(v)) {
          const next = cost + minutes;
          if (next >= (best.get(to)?.minutes ?? Infinity)) continue;
          best.set(to, {minutes:next, nodes:[...path.nodes,to],
            lifts:lift ? [...path.lifts,lift] : path.lifts});
        }
      }
      cache.set(source,best);
      return best;
    }
    const routes = trips.map(t => {
      const path = paths(t.from).get(t.to);
      return {...t, path:path ?? null, eligible:!!path && path.minutes <= t.limit};
    });
    return {routes,covered:routes.reduce((s,t) => s + (t.eligible ? t.riders : 0),0)};
  }
  function plan(network, states, trips) {
    const base = route(network,states,trips);
    const ranking = [];
    for (const [id,status] of Object.entries(states)) {
      if (status !== 'unknown') continue;
      const alt = route(network,{...states,[id]:'open'},trips);
      ranking.push({id, gain:alt.covered-base.covered, routes:alt.routes});
    }
    ranking.sort((a,b) => b.gain-a.gain || a.id.localeCompare(b.id));
    return {...base,ranking};
  }
  function busiest(ranking,boardings) {
    return [...ranking].sort((a,b) => boardings[b.id]-boardings[a.id] || a.id.localeCompare(b.id))[0];
  }
  return {plan,busiest,route};
})();
if (typeof module !== 'undefined') module.exports = Engine;
