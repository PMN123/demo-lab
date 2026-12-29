'use strict';
const {controls,candidates,compare,reduce,suite,sum}=Overtime;
const $=id=>document.getElementById(id);
const show=(id,text)=>{$(id).textContent=text};
let current, corrected=false, reduced=false;
const inputs=[], bars=[];
for(const [value,name] of Object.entries(candidates))$('candidate').add(new Option(name,value));
for(let w=0;w<2;w++){
  const section=document.createElement('div');
  section.innerHTML='<div class="line week"><b>Week '+(w+1)+'</b><span id="sum'+w+'"></span></div>';
  const days=document.createElement('div');days.className='days';
  section.append(days);$('weeks').append(section);
  for(let i=0;i<7;i++){
    const n=w*7+i+1;
    const day=document.createElement('label');
    day.innerHTML='<span>D'+n+'</span><div class="track"><i></i></div>';
    const field=document.createElement('input');
    Object.assign(field,{type:'number',min:'0',max:'24',step:'1',required:true,inputMode:'numeric'});
    field.setAttribute('aria-label','Day '+n+' hours');field.setAttribute('aria-describedby','hint');
    field.oninput=()=>{reduced=false;render()};
    field.onfocus=()=>field.select();
    day.append(field);inputs.push(field);bars.push(day.querySelector('i'));days.append(day);
  }
}
const days=()=>inputs.map(x=>x.valueAsNumber);
const rule=()=>corrected?'reference':$('candidate').value;
function load(row){
  current=row;reduced=false;
  row.days.forEach((h,i)=>{inputs[i].value=h});
  $('system').value=row.system;render();
}
function replay(){
  const result=suite(rule());
  const failures=result.filter(r=>r.expected!==r.actual);
  show('score',10-failures.length+' / 10 pass');
  show('conflicts',failures.length+' conflict'+(failures.length===1?'':'s'));
  $('ticks').innerHTML=result.map(r=>'<i class="'+(r.expected===r.actual?'':'miss')+'"></i>').join('');
  $('rows').replaceChildren();
  for(const row of result){
    const fail=row.expected!==row.actual;
    if($('filter').checked&&!fail)continue;
    const b=document.createElement('button');
    b.className='columns'+(fail?' fail':'');
    b.dataset.id=row.id;
    b.setAttribute('aria-pressed',row.id===current.id);
    b.setAttribute('aria-label','Load '+row.id+' '+row.name+', reference '+row.expected+', test '+row.actual+(fail?', conflict':', pass'));
    b.innerHTML='<span><small>'+row.id+'</small>'+row.name+'</span><span>'+row.expected+'</span><span>'+row.actual+'</span><span>'+(fail?'×':'✓')+'</span>';
    b.onclick=()=>{
      load(row);
      $('name').focus({preventScroll:true});
      if(innerWidth<820)$('system').scrollIntoView({block:'center'});
    };
    $('rows').append(b);
  }
  $('empty').hidden=!!$('rows').children.length;
  $('repairs').hidden=!corrected;
  if(corrected){
    const ids=suite($('candidate').value).filter(r=>r.expected!==r.actual).map(r=>r.id);
    show('repairs','Resolved '+ids.join(', ')+' · 0 new conflicts');
  }
}
function render(){
  const hours=days(), system=$('system').value, candidate=rule();
  replay();
  const modified=hours.some((h,i)=>h!==current.days[i])||system!==current.system;
  show('name',current.id+' · '+current.name+(reduced?' / reduced':modified?' / edited':''));
  let invalid=false;
  inputs.forEach((input,i)=>{
    const valid=input.validity.valid&&Number.isInteger(hours[i]);
    if(!valid)invalid=true;
    input.setAttribute('aria-invalid',!valid);
    bars[i].style.height=(valid?100*hours[i]/24:0)+'%';
    bars[i].classList.toggle('excess',hours[i]>8);
  });
  $('comparison').hidden=invalid;$('error').hidden=!invalid;
  $('candidate').disabled=corrected;
  if(invalid){
    show('error','Use whole hours from 0 to 24 for every day.');
    for(const id of ['sum0','sum1','total','actual','difference','expected','math'])show(id,'');
    return;
  }
  const row=compare(hours,system,candidate), delta=row.actual-row.expected;
  show('sum0',row.first+' h');show('sum1',row.second+' h');show('total',sum(hours)+' h total');
  show('candidateLabel',corrected?'Corrected':'Candidate');
  show('actual',row.actual);show('expected',row.expected);
  show('difference',(delta>0?'+':'')+delta);
  $('delta').className=delta?'mismatch':'match';
  const weekly=Math.max(0,row.first-40)+' + '+Math.max(0,row.second-40)+' weekly excess';
  const base=system==='hospital'?row.daily+' daily + '+row.period+' period − '+row.credit+' credit':weekly;
  const test=system==='hospital'?({
    stack: row.daily+' daily + '+row.period+' period',
    weekly, period:row.period+' period only',
    reference:'max('+row.daily+', '+row.period+')',
    average:'Weekly fault inactive'
  })[candidate]:candidate==='average'?row.period+' over 80 in total':candidate==='reference'?
    'Total hours − capped weekly hours':'Hospital fault inactive';
  $('math').innerHTML='<div><b>Reference</b><span>'+base+' = '+row.expected+'</span></div><div><b>'+(corrected?'Corrected':'Candidate')+'</b><span>'+test+' = '+row.actual+'</span></div>';
  const witness=delta?reduce(hours,system,candidate):null;
  $('shrink').hidden=!witness;
  if(witness){
    $('shrink').disabled=sum(witness)===sum(hours);
    show('shrink',$('shrink').disabled?'No single hour removable':'Reduce to '+sum(witness)+' h');
  }
  show('correct',corrected?'Restore candidate':'Test correction');
}
$('name').tabIndex=-1;
$('reset').onclick=()=>{corrected=false;$('filter').checked=false;$('candidate').value='stack';load(controls[0])};
$('shrink').onclick=()=>{
  const next=reduce(days(),$('system').value,rule());
  if(next){next.forEach((h,i)=>inputs[i].value=h);reduced=true;render();}
};
$('correct').onclick=()=>{corrected=!corrected;render()};
$('candidate').onchange=$('system').onchange=()=>{reduced=false;render()};
$('filter').onchange=replay;
$('about').onclick=()=>$('method').showModal();
$('export').onclick=()=>{
  const input={days:days(),system:$('system').value,candidate:rule()};
  const witness=reduce(input.days,input.system,input.candidate);
  const output={
    source:'Trapdoor browser lab · synthetic software test only',
    scope:'Hypothetical premium-hour equivalents, constant rate, aligned days, full overlap credit. No legal or payroll advice.',
    input,result:compare(input.days,input.system,input.candidate),
    witness:witness?{days:witness,...compare(witness,input.system,input.candidate)}:null,
    suite:suite(rule())
  };
  const file=new Blob([JSON.stringify(output,null,2)],{type:'application/json'});
  const link=document.createElement('a');
  link.download='trapdoor-synthetic.json';link.href=URL.createObjectURL(file);
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
load(controls[0]);
