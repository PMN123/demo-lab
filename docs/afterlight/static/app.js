"use strict";

// No external assets or telemetry. The local server can rerun the fixed cases.
// From a file or a static host, the same controls browse recorded SDK captures.
const $ = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const label = (id, value) => { $(id).textContent = value; };
const viewNames = {before:"Before", guard:"Guard only", fixed:"Fixed"};
const policyNames = {before:"Whole-second cache", guard:"Check frame identity", fixed:"Exact frame cache"};
const frame = n => "F" + String(n).padStart(3,"0");
const pad = n => String(n).padStart(2,"0");
const ms = n => n.toFixed(2) + " ms";
const pct = n => (100*n).toFixed(1) + "%";
const light = x => ({"1":"Lit","0":"Dark","?":"Missing"})[x];
const plates = {"1":"on", "0":"off", "?":"gap"};
const descriptions = {
  "1":"A lighthouse casts a golden beam over a sailboat at dusk.",
  "0":"A dark lantern overlooks a sailboat and the setting sun.",
  "?":"Hatching covers the missing lighthouse signal."
};
const live = false; // Static edition replays the recorded experiment on every host.
const saved = window.AFTERLIGHT;
const state = {traces:[], raw:null, mode:"before", layer:"patch", cursor:96,
               timer:null, focus:0, download:null, running:false};
const current = () => state.traces.find(t => t.mode === state.mode);
const element = (tag, cls="", text="") => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};
function pressed(selector, key, value) {
  for (const node of all(selector)) node.setAttribute("aria-pressed", node.dataset[key] === value);
}
function announce(text) {
  label("notice", text);
}
function scrollToSection(section){
  $(section).focus({preventScroll:true});
  $(section).scrollIntoView({block:"start",behavior:"instant"});
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
const comparing = () => !$("divider").hidden;
const strip = $("strip");
function positionSplit(){
  const percent=Number($("split").value);
  // Keep both extreme positions reachable by touch without clipping the grip.
  const position=8+percent*.84;
  $("screen").style.setProperty("--split",position+"%");
  $("split").setAttribute("aria-valuetext", $("slate").textContent+", "+Math.round(position)+"% shown. "+
    $("sourceLabel").textContent+", "+Math.round(100-position)+"% shown.");
}
function setCompare(enabled){
  $("divider").hidden=$("sourceLabel").hidden=!enabled;
  $("clipLabel").hidden=enabled;
  $("screen").classList.toggle("comparing",enabled);
  $("compare").setAttribute("aria-pressed",enabled);
  label("compareLabel",enabled?"Full frame":"Compare lamp");
  $("compare").title=enabled?"Show the whole frame":"Compare the lamp with its original frame";
}
function compareLamp(){
  pause();
  const next=!comparing();
  setCompare(next);
  if(next && state.layer==="truth") state.layer="patch";
  if(next) $("split").value="50";
  const i=state.cursor;
  const t=current();
  // Start outside the gap? Lead with a mismatch when there is one.
  const first=t.patch==="HOLD"?-1:[...t.patch].findIndex((b,j)=>b!==t.expected[j]);
  setCursor(next && (i<105||i>110)?105+Math.max(first,0):i);
  if(next) {
    announce($("split").getAttribute("aria-valuetext")+" Use the slider to compare.");
    $("split").focus({preventScroll:true});
  }
}
function setupPlayer() {
  for (let n=96; n<120; n++){
    const btn=element("button", "cel" + (n>=105 && n<=110 ? " gap":""));
    btn.dataset.frame=n;
    btn.addEventListener("click",()=>{pause();setCursor(n);});
    btn.addEventListener("keydown",e=>{
      const next={ArrowLeft:n-1,ArrowRight:n+1,Home:96,End:119}[e.key];
      if(next !== undefined){
        e.preventDefault();
        pause();
        setCursor(Math.max(96, Math.min(119,next)));
        $("strip").children[state.cursor-96].focus();
      }
    });
    $("strip").append(btn);
  }
  $("compare").onclick=compareLamp;
  $("split").oninput=positionSplit;
  $("split").addEventListener("keydown",e=>{
    if(e.key!=="Escape") return;
    e.preventDefault();
    setCompare(false);
    setCursor(state.cursor);
    $("compare").focus({preventScroll:true});
  });
  let scrub=null;
  function drag(e){
    if(e.pointerId!==scrub) return;
    const box=strip.getBoundingClientRect();
    const frame=Math.max(0,Math.min(23,Math.floor(24*(e.clientX-box.left)/box.width)));
    if(state.cursor!==96+frame) setCursor(96+frame);
  }
  strip.addEventListener("pointerdown",e=>{
    if(e.button!==0 || !e.isPrimary || scrub!==null) return;
    pause();
    scrub=e.pointerId;
    strip.setPointerCapture(scrub);
    drag(e);
  });
  strip.addEventListener("pointermove",drag);
  strip.addEventListener("pointerup",e=>{
    if(e.pointerId!==scrub) return;
    drag(e);
    strip.children[state.cursor-96].focus({preventScroll:true});
  });
  strip.addEventListener("lostpointercapture",()=>{scrub=null;});
  document.addEventListener("visibilitychange",()=>{if(document.hidden) pause();});
  $("play").onclick=()=>{
    if(state.timer) {pause();return;}
    setCursor(96);
    $("playIcon").setAttribute("d","M4 3H9V17H4ZM12 3H17V17H12Z");
    $("play").setAttribute("aria-label","Pause");
    $("play").title="Pause";
    state.timer=setInterval(()=>{
      if(state.cursor===119) {pause();return;}
      setCursor(state.cursor+1);
    },1000/6);
  };
  for(const b of all("[data-layer]")){
    b.addEventListener("click",()=>{pause();state.layer=b.dataset.layer;setCursor(105);});
  }
}
function pause(){
  clearInterval(state.timer);
  state.timer=null;
  $("playIcon").setAttribute("d","M5 2L18 10L5 18Z");
  $("play").setAttribute("aria-label","Play once in slow motion");
  $("play").title="Play once in slow motion";
}
function bit(t,n){
  if(n>=105 && n<=110){
    if(state.layer==="gap" || (state.layer==="patch" && t.patch==="HOLD")) return "?";
    return (state.layer==="truth"?t.expected:t.patch)[n-105];
  }
  return ((n-96-t.phase+24)%24 < 12)?"1":"0";
}
function setCursor(n){
  state.cursor=n;
  const t=current(), val=bit(t,n);
  const url="static/art/light-"+plates[val]+".png";
  if($("plate").getAttribute("src")!==url) $("plate").src=url;
  $("plate").alt=descriptions[val];
  if (state.layer==="truth" && comparing()) setCompare(false);
  $("screen").dataset.light=val;
  $("pointer").style.transform="translateX("+((n-96)*100)+"%)";
  const side=state.layer==="gap"?"Damaged":"Patch";
  label("slate",frame(n)+" · "+(comparing()?side+" ":"")+light(val));
  if(comparing()){
    const truth = n>=105 && n<=110?t.expected[n-105]:val;
    const original="static/art/light-"+plates[truth]+".png";
    if($("originalPlate").getAttribute("src")!==original) $("originalPlate").src=original;
    label("sourceLabel","Original "+light(truth));
    positionSplit();
  }
  label("clipLabel","Phase "+pad(t.phase)+" / "+t.budget+(t.budget===1?" read max":" reads max"));
  pressed("[data-layer]","layer",state.layer);
  for(const cell of $("strip").children){
    const i=Number(cell.dataset.frame);
    const b=bit(t,i);
    cell.dataset.light=b;
    cell.setAttribute("aria-current",String(i===n));
    cell.tabIndex=i===n?0:-1;
    cell.title=frame(i)+" · "+light(b)+(i>=105 && i<=110?" · repair region":"");
    cell.setAttribute("aria-label",cell.title);
  }
  for(const c of all(".cell")){
    c.setAttribute("aria-current",String(Number(c.dataset.frame)===n && c.dataset.row===state.layer));
  }
}
function renderSignals(t){
  const box=$("signals");
  box.replaceChildren(element("span"));
  for(let n=105;n<=110;n++) box.append(element("span","head",n));
  for(const row of ["patch","truth"]){
    const name=row==="truth"?"Original":"Patch";
    const code=row==="truth"?t.expected:t.patch==="HOLD"?"??????":t.patch;
    box.append(element("span","label",name));
    for(let i=0;i<6;i++){
      const v=code[i], n=i+105;
      const bad=row==="patch" && v!=="?" && v!==t.expected[i];
      const c=element("button","cell"+(bad?" wrong":""),v==="1"?"☀":v==="0"?"–":"?");
      c.dataset.frame=n;
      c.dataset.row=row;
      c.dataset.light=v;
      c.title=name+" · "+frame(n)+" · "+light(v)+(bad?" · differs from original":"");
      c.setAttribute("aria-label",c.title);
      c.onclick=()=>{pause();state.layer=row;setCursor(n);};
      box.append(c);
    }
  }
}
function renderReport(t) {
  const held=t.outcome==="hold";
  label("policy",policyNames[t.mode]);
  label("verdict",held?"Held for review":t.outcome==="wrong"?"Wrong patch":
        t.mismatches?"Right by chance":"Exact match");
  label("prob",pct(t.probability));
  label("probLabel",held?"Last estimate":"Patch probability");
  label("latency",ms(t.duration));
  label("tokens",t.tokensIn+" / "+t.tokensOut);
  label("reads",t.reads);
  label("fees","$"+t.fee.toFixed(2));
  renderSignals(t);
  const reads=t.steps.filter(s=>s.kind==="tool");
  const r=reads.find(s=>s.mismatch) || reads[1] || reads[0];
  const uncertain=t.stop==="uncertain";
  $("clue").dataset.theme=t.mismatches && t.mode==="before"?"before":held?"hold":"fixed";
  const key=frame(r.requested)+" requested, "+frame(r.served)+" returned";
  let title, detail;
  if(t.stop==="identity_guard"){
    title="The guard rejected "+frame(r.served);
    detail="Read "+r.turn+" asked for "+frame(r.requested)+". The trace records a FrameMismatch error.";
  }else if(t.mismatches){
    title=key;
    detail=t.outcome==="exact"?"The patch matches despite stale reads.":
      uncertain?"The agent ran out of reads.":"The key "+r.key+" hid "+t.mismatches+" stale reads. Inspect the scan.";
  }else if(uncertain){
    title="Too little evidence for a patch";
    detail="The model stopped below its 97% threshold. Inspect the final call.";
  }else{
    title="All "+t.reads+" reads matched their frames";
    detail="Read "+r.turn+" used "+r.key+" and returned "+frame(r.served)+". Inspect the scan.";
  }
  label("clueTitle",title);
  label("clueDetail",detail);
  state.focus=uncertain && !t.mismatches ? t.steps.length-1 : t.steps.indexOf(r);
  $("clue").onclick=()=>{
    selectSpan(uncertain && !t.mismatches?t.steps.length-1:t.steps.indexOf(r));
    scrollToSection("trace");
    if(matchMedia("(max-width:780px)").matches) document.querySelector(".inspect").scrollIntoView({block:"center"});
  };
}
function attribute(key,val,text=false){
  const row=element("div","attr"+(text?" text":""));
  row.append(element("span","",key),element("b","",val));
  $("attrs").append(row);
}
function selectSpan(index){
  state.focus=index;
  const t=current(), s=t.steps[index];
  for(const [i,b] of Array.from($("rows").children).entries()){
    b.setAttribute("aria-pressed",String(i===index));
  }
  const tool=s.kind==="tool";
  label("spanType","gen_ai."+(tool?"execute_tool":"generate_content"));
  label("status",s.status);
  $("status").dataset.status=s.status;
  label("spanId","Span "+s.id+" · "+s.duration.toFixed(3)+" ms");
  $("attrs").replaceChildren();
  if(tool){
    label("inspectTitle",frame(s.requested)+" → "+frame(s.served));
    label("explanation",!s.accepted?"The identity check rejected the stale sample before the next model call. The agent held the repair for review.":
      s.mismatch?"A cache hit hid the wrong frame. The agent used the lamp reading as evidence for "+frame(s.requested)+" even though it came from "+frame(s.served)+".":
      "The sample belongs to the requested frame. Its 25 lamp pixels became a single "+(s.luma>=128?"LIT":"DARK")+" observation.");
    attribute("gen_ai.tool.name","scan_lamp");
    attribute("afterlight.key",s.key+" · "+(s.hit?"hit":"miss"));
    attribute("afterlight.luma",s.luma.toFixed(2)+" / 255");
    attribute("afterlight.accepted",s.accepted?"true":"false");
    attribute(s.error?"error.type":"afterlight.mismatch",s.error || String(s.mismatch));
  } else {
    label("inspectTitle",s.action.startsWith("PROBE")?"Scan "+s.action.slice(6):s.action==="HOLD"?"Hold for review":"Generate patch");
    label("explanation",s.action.startsWith("PROBE")?"This scan has the highest expected information gain about the six missing frames, "+s.bits.toFixed(3)+" bits.":
      s.action==="HOLD"?"The read limit was reached before one patch cleared 97%.":"The most likely six-frame pattern cleared the threshold. Its probability assumes every accepted observation belongs to the right frame.");
    attribute("Model","beacon-cycle-24-v1");
    attribute("Best patch probability",pct(s.probability));
    attribute("Input · "+s.tokensIn+" tokens",s.prompt,true);
    attribute("Output · "+s.tokensOut+" tokens",s.action,true);
  }
}
function renderTrace(t){
  label("localLabel","Local Sentry SDK "+t.sdk+" · "+(state.raw?"New capture":"Recorded replay")+" · No hosted data");
  label("traceMeta",t.models+" model calls · "+t.reads+" tool calls");
  label("case",viewNames[t.mode]+" · phase "+pad(t.phase));
  label("wall",ms(t.duration));
  label("traceFoot","Trace "+t.id+" · Bars use the agent’s full duration. Very short spans have a 2 px minimum. Times include instrumentation.");
  $("rows").replaceChildren();
  t.steps.forEach((s,i)=>{
    const btn=element("button","spanrow"+(s.mismatch?" warn":""));
    const txt=s.kind==="tool"?frame(s.requested)+" → "+frame(s.served)+(s.mismatch?" !":""):
      s.action.startsWith("PROBE")?"Probe "+s.action.slice(6):s.action==="HOLD"?"Hold":"Patch";
    const track=element("span","track");
    const bar=element("i",s.mismatch?"mismatch":s.kind);
    bar.style.left=(100*s.offset/t.duration)+"%";
    bar.style.width=(100*s.duration/t.duration)+"%";
    track.append(bar);
    btn.append(element("span","idx",pad(i+1)),element("span","descriptor",txt),track,element("span","ms",ms(s.duration)));
    btn.append(element("span","sr-only"," "+s.kind+(s.mismatch?" identity mismatch":"")+" "+s.status));
    btn.onclick=()=>{
      selectSpan(i);
      if(matchMedia("(max-width:780px)").matches) document.querySelector(".inspect").scrollIntoView({block:"nearest"});
    };
    $("rows").append(btn);
  });
  selectSpan(state.focus);
  const name="p"+pad(t.phase)+"-"+t.mode+"-b"+t.budget+".envelope";
  if(state.download) URL.revokeObjectURL(state.download);
  state.download=null;
  if(state.raw){
    const bytes=Uint8Array.from(atob(state.raw[t.mode]),c=>c.charCodeAt(0));
    state.download=URL.createObjectURL(new Blob([bytes],{type:"application/octet-stream"}));
  }
  const link=$("raw");
  link.hidden=!state.download;
  if (state.download) {
    link.download="live-"+name;
    link.href=state.download;
  } else {
    link.removeAttribute("href");
  }

}
function display(mode){
  pause();
  state.mode=mode;
  const t=current();
  pressed("[data-mode]","mode",mode);
  renderReport(t);
  renderTrace(t);
  setCursor(state.cursor);
  label("source",state.raw?"Local SDK · Fresh capture":"Local SDK · Saved replay");
  announce(viewNames[t.mode]+". "+$("verdict").textContent+". "+$("clueTitle").textContent+
    ". "+t.tokensIn+" input and "+t.tokensOut+" output tokens.");
}
function showStudy(){
  const a=saved.summary.before,b=saved.summary.fixed;
  label("takeaway",a.mismatches+" stale reads, zero tool errors. Even the "+a.exact+" correct baseline patches used the wrong frames. Exact frame keys recovered "+b.exact+" of "+b.n+" patches, with more reads and higher median latency.");
  for(const [mode,name] of Object.entries(viewNames)){
    const x=saved.summary[mode], row=element("tr");
    const title=element("th","",name);
    title.scope="row";
    row.append(title);
    for(const value of [x.exact,x.wrong,x.hold,x.mismatches,x.errors,x.tokensIn+" / "+x.tokensOut,ms(x.medianMs),ms(x.p95Ms)]){
      row.append(element("td","",value));
    }
    $("totals").append(row);
  }
}
function getSaved(phase,budget){
  const traces=saved.traces.filter(t=>t.phase===phase && t.budget===budget);
  if(traces.length!==3) throw Error("Incomplete capture");
  return {traces,raw:null};
}
async function run(e){
  e.preventDefault();
  if(state.running) return;
  state.running=true;
  pause();
  $("failure").hidden=true;
  const phase=Number($("phase").value),budget=Number($("budget").value);
  for(const n of [$("run"),$("phase"),$("budget")]) n.disabled=true;
  label("runLabel",live?"Running…":"Loading…");
  try{
    let result;
    if(live){
      const response=await fetch("/run",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({phase,budget}),signal:AbortSignal.timeout(7000)});
      if(!response.ok) throw Error("Local run failed");
      result=await response.json();
    } else result=getSaved(phase,budget);
    Object.assign(state,result,{cursor:105,layer:"patch"});
    display("before");
    if(!live && !still.matches) $("play").click();
  }catch{
    $("failure").hidden=false;
    label("failure","No new result. Restart the local viewer or open index.html directly to explore saved traces.");
  }finally{
    for(const n of [$("run"),$("phase"),$("budget")]) n.disabled=false;
    label("runLabel",live?"Run comparison":"Replay traces");
    state.running=false;
  }
}
function init(){
  if(!saved) {
    $("failure").hidden=false;
    label("failure","Saved evidence missing. Extract the full Afterlight folder before opening this page.");
    return;
  }
  for(let i=0;i<24;i++) $("phase").add(new Option(pad(i),String(i)));
  for(const n of (live?[6,5,4,3,2,1]:[6,2])) $("budget").add(new Option(String(n),String(n)));
  setupPlayer();
  showStudy();
  Object.assign(state,getSaved(0,6));
  display("before");
  label("runLabel",live?"Run comparison":"Replay traces");
  label("helpSource",live?"Run comparison processes the original PNGs again on your computer. All spans stay local. The study table remains the saved benchmark.":
    "You’re viewing captured SDK data. Replay traces switches between the saved experiments. Use python -m afterlight serve for a fresh run.");
  for(const b of all("[data-mode]")) b.onclick=()=>{state.layer="patch";state.cursor=105;display(b.dataset.mode);};
  $("runForm").onsubmit=run;
  $("help").onclick=()=>{pause();$("guide").showModal();};
  $("back").onclick=()=>$("guide").close();
  window.addEventListener("pagehide",pause);
}
init();
