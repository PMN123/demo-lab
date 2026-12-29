// Hand-encoded dates and scope from public news reporting. No BART feed payloads.
// Dates are local calendar dates in the Bay Area, at day resolution only.
// Keep event publication separate from forecast. Do not infer an actual end from an ETA.
const Notices = [
  {
    name:'24th St. Mission', asset:'Street to concourse', kind:'repair',
    source:'https://www.bart.gov/news/articles/2026/news20260702-0',
    start:'2026-07-13', through:'2026-10-17', focus:'2026-08-19',
    events:[
      {issued:'2026-07-10',eta:'2026-08-10'},
      {issued:'2026-08-26',eta:'2026-09-04'},
      {issued:'2026-08-28',eta:'2026-09-18'},
      {issued:'2026-09-16',eta:'2026-09-25'},
      {issued:'2026-09-22',eta:'2026-10-23'},
      {issued:'2026-10-15',restored:true},
    ],
    context:'Four revised estimates preceded a restoration report. Use the date control to see when each became known.'
  },
  {
    name:'16th St. Mission', asset:'Street to concourse', kind:'repair',
    source:'https://www.bart.gov/news/articles/2026/news20260501-0',
    start:'2026-05-03',through:'2026-05-10',focus:'2026-05-07',
    events:[{issued:'2026-05-01',eta:'2026-05-08'},{issued:'2026-05-07',restored:true}],
    context:'The restoration report came one day before the estimate. A working platform lift alone cannot confirm street access.'
  },
  {
    name:'MacArthur',asset:'Street to platforms 1 and 3',kind:'repair',
    source:'https://www.bart.gov/news/articles/2026/news20261209-0',
    start:'2026-12-04',through:'2026-12-25',focus:'2026-12-12',
    events:[{issued:'2026-12-09',eta:'2027-01-15'}],
    context:'The notice covers the Antioch and Richmond directions. It does not close the lift for platforms 2 and 4. No restoration label is available here.'
  },
  {
    name:'San Leandro',asset:'Elevators during alarm work',kind:'intermittent',
    source:'https://www.bart.gov/news/articles/2026/news20260420-0',
    start:'2026-05-04',through:'2026-05-18',focus:'2026-05-06',
    events:[{issued:'2026-04-20',intermittent:true}],
    context:'The announcement describes intermittent interruptions during roughly two weeks. A station remaining open does not establish lift availability.'
  }
];
if (typeof module !== 'undefined') module.exports=Notices;
