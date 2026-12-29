// Completely fictional network, dispatch records and origin/destination counts.
// A row's signal is a separate lift sensor reading, never a model input.
const Atlas = (() => {
  const north = ['Birch','Foundry','Union','Canal','Market','Mill','Easton'];
  const south = ['Park','Foundry','Union','Canal','Market','Mill','Wharf'];
  const lifts = ['E1','E2','E3','E4','E5'];
  const names = Object.fromEntries(lifts.map((id, i) => [id, north[i+1]]));
  const nodes = [], edges = [], stops = {};
  for (const [line, names] of [['N',north],['S',south]]) {
    names.forEach((name, i) => {
      const id = line + i;
      stops[id] = name;
      nodes.push(id);
      if (i) edges.push({a:line+(i-1), b:id, minutes:4});
    });
  }
  lifts.forEach((lift,i) => edges.push({a:'N'+(i+1), b:'S'+(i+1), lift, minutes:2}));
  const network = {nodes, edges};
  function trips(rows) {
    return rows.map(([from,to,limit,riders],i) => ({id:'T'+(i+1),from,to,limit,riders}));
  }
  function notes(rows) {
    return rows.map(([asset,time,text,signal],i) => ({id:'D'+(i+1),asset,time,text,signal}));
  }

  const cases = {
    rush: {
      title:'Morning peak', now:'08:15', boardings:{E1:192,E2:684,E3:210,E4:375,E5:335},
      notes:notes([
        ['E2','07:38','Test ride passed. Back in service on both levels.','open'],
        ['E3','07:54','Out of service. Crew has the key.','closed'],
        ['E1','08:03','Lift running again. Both levels served.','open'],
        ['E2','08:05','Return to service expected around nine. No sign-off.',null],
        ['E5','08:06','Lift offline. Access restricted to crew.','open'],
        ['E4','08:08','Lift remains out of service. Door fault.','closed'],
        ['E3','08:12','Test ride pending. Reopening time unknown.',null],
      ]),
      trips:trips([
        ['N2','S3',8,16], ['S4','N3',7,12], ['N3','S3',5,9],
        ['N5','S6',9,7], ['S5','N4',8,6], ['N2','S1',7,18],
        ['S0','N6',28,8], ['N0','N4',19,12], ['N4','S4',5,4],
      ])
    },
    match: {
      title:'After the match', now:'21:40', boardings:{E1:304,E2:442,E3:472,E4:287,E5:895},
      notes:notes([
        ['E2','20:39','Both levels served. Lift in passenger service.','open'],
        ['E3','21:26','Work is complete. Open to riders.','open'],
        ['E1','21:27','Lift offline. Doors jammed.','closed'],
        ['E4','21:34','Closed until further notice.','closed'],
        ['E4','21:34','Back in service. Test ride passed.','open'],
        ['E5','21:37','Technician en route. Restoration pending.',null],
      ]),
      trips:trips([
        ['N6','S5',8,28], ['S6','N4',13,18], ['N5','S5',4,8],
        ['N2','S2',5,11], ['N4','S4',6,9], ['S0','N3',17,14],
        ['N3','S6',15,12], ['S2','S5',14,5],
      ])
    },
    detour: {
      title:'Weekend works', now:'12:30', boardings:{E1:280,E2:433,E3:184,E4:321,E5:278},
      notes:notes([
        ['E1','12:12','Repairs in progress. No service.','closed'],
        ['E2','12:13','Inspection planned, return time TBD.',null],
        ['E3','12:18','Both levels served. Back in service.','open'],
        ['E4','12:22','Crew called. Awaiting clearance.',null],
        ['E5','12:29','Inspection complete. Open to riders.','open'],
      ]),
      trips:trips([
        ['S4','N4',6,12], ['S3','N4',7,11], ['N2','S0',11,5],
        ['S2','N1',7,4], ['N1','S5',20,9], ['N0','S0',4,3],
        ['N4','S5',8,6], ['N0','N5',24,10],
      ])
    }
  };
  return {cases,lifts,names,network,stops};
})();
if (typeof module !== 'undefined') module.exports = Atlas;
