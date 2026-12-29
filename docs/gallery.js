const $ = s => document.querySelector(s);
const cards = [...document.querySelectorAll('article')];
const filters = $('.filters'), search = $('#search');
let group = 'All';
const params = new URLSearchParams(location.search);
const groups = ['All', ...new Set(cards.map(c=>c.dataset.category))];
if (groups.includes(params.get('group'))) group=params.get('group');
search.value=(params.get('q')||'').slice(0,120);
for (const name of groups) {
  const button=document.createElement('button');
  button.textContent=name;
  button.addEventListener('click',()=>{group=name; refresh()});
  filters.append(button);
}
function refresh(){
  const words=search.value.toLowerCase().trim().split(/\s+/);
  let count=0;
  for (const card of cards){
    const text=(card.textContent+' '+card.id).toLowerCase();
    card.hidden=(group!=='All' && card.dataset.category!==group) || !words.every(w=>text.includes(w));
    if(!card.hidden) count++;
  }
  for(const button of filters.children) button.setAttribute('aria-pressed', String(button.textContent===group));
  $('#status').textContent=count+' '+(count===1?'project':'projects');
  $('#empty').hidden=count>0;
  $('#random').disabled=!count;
  const url = new URL(location.href);
  for(const [key,value] of [['group',group==='All'?'':group],['q',search.value.trim()]]){
    if(value)url.searchParams.set(key,value); else url.searchParams.delete(key);
  }
  if(location.protocol!=='file:' && url.href!==location.href)history.replaceState(null,'',url);
}
search.addEventListener('input',refresh);
$('#clear').onclick=()=>{search.value='';group='All';refresh();search.focus()};
$('#random').onclick=()=>{
 const visible=cards.filter(c=>!c.hidden);
 if(visible.length)visible[Math.floor(Math.random()*visible.length)].querySelector('.launch').click();
};
$('.toolbar').hidden=$('#random').hidden=false;
refresh();
