"use strict";
const $ = id => document.getElementById(id);
const cases = {late: {}, cutoff: {delay: 19}, bay: {outage: true}, peak: {party: 6}};
const controls = ["delay","limit","party"];
const clock = n => (18 + Math.floor(n/60)) + ":" + String(n%60).padStart(2, "0");
const ratio = (n, total) => n + " <i>/ " + total + "</i>";
const groupList = a => a.join(", ");
let view = "optimum", result;
function setPreset(name) {
  const state = {...Quayplan.defaults, ...cases[name]};
  controls.forEach(id => {$(id).value = state[id];});
  $("outage").checked = state.outage;
  $("policy").value = state.policy;
  view = "optimum";
  render();
}
function render() {
  const settings = {delay:+$("delay").value, limit:+$("limit").value, party:+$("party").value,
    outage:$("outage").checked, policy:$("policy").value};
  result = Quayplan.analyze(settings);
  const {optimum:p, baseline:b, total, bayRequests, curve, feasible} = result;
  controls.forEach(id => {
    const phrase = settings[id] + (id === "party" ? (settings[id] === 1 ? " rider" : " riders") : " min");
    $(id+"Read").textContent = phrase;
    $(id).setAttribute("aria-valuetext", phrase);
  });
  document.querySelectorAll("[data-case]").forEach(btn=>{
    const s = {...Quayplan.defaults, ...cases[btn.dataset.case]};
    btn.setAttribute("aria-pressed", Object.keys(s).every(k=>s[k]===settings[k]));
  });
  $("proof").textContent = feasible + " feasible assignments";
  const holds = p.runs.filter(r=>r.actual>r.depart);
  $("decision").textContent = holds.length ? "Hold " + holds.map(r=>r.id+" for "+(r.actual-r.depart)+" min").join(", ") + "." : "Leave on schedule.";
  $("story").textContent = total === p.served ?
    "All seven parties make their gates. First come connects " + b.served + " of " + total + " riders." :
    (total-p.served) + (total-p.served===1?" rider still needs a transfer. ":" riders still need a transfer. ") + (p.accessible < bayRequests ?
      "Review the unmet bay request below." : "Both bay requests fit.");
  $("tradeHint").textContent = settings.policy === "access"
    ? "Then serve as many riders as possible. Bays are required for C and D."
    : "Then maximize bay requests met. Parties C and D still need a bay to ride.";
  $("riders").innerHTML = ratio(p.served,total);
  $("first").innerHTML = ratio(b.served,total);
  $("bays").innerHTML = ratio(p.accessible,bayRequests);
  $("announcement").textContent = $("decision").textContent+" "+p.served+" of "+total+" riders. "+p.accessible+" of 2 bay requests met.";
  drawBoard();
  const missed = result.unassigned;
  $("issues").hidden = !missed.length;
  $("issues").innerHTML = "<h2>Who still needs a ride?</h2>" + missed.map(u=>{
    const g = result.groups.find(g=>g.id===u.id), a=u.alternate;
    return "<p><b>Party "+u.id+" · "+g.size+(g.size===1?" rider":" riders")+(g.bay?" · bay required":"")+"</b> &nbsp;"+
      (a ? "Including "+u.id+" on "+a.run+" in the best alternative displaces "+groupList(a.displaced)+
        ". That plan connects "+a.served+" riders and meets "+a.accessible+" of 2 bay requests." :
        "No shuttle can meet this party’s constraints, even if empty.")+
      "</p><details><summary>Check each route for "+u.id+"</summary><ul>"+
      u.reasons.map(r=>"<li>"+r.run+" "+r.reason+"</li>").join("")+"</ul></details>";
  }).join("");
  const next = curve.find(x=>x.limit>settings.limit && x.served>p.served && x.accessible>=p.accessible);
  const first = curve.find(x=>x.served===p.served && x.accessible===p.accessible);
  $("curveText").textContent = next ?
    "At a "+next.limit+" min limit, "+(next.served-p.served)+" more riders can connect with at least as many bay requests met." :
    "A limit of "+first.limit+" min is enough for "+p.served+" riders and "+p.accessible+" of 2 bay requests. More hold time buys no extra riders at this level of bay access.";
  curve.forEach(c=>{
    const btn=$("cap"+c.limit);
    btn.innerHTML="<span>"+c.served+"</span><span class='bar' style='height:"+Math.round(95*c.served/total)+"px'></span><b>"+c.limit+"m</b>";
    btn.setAttribute("aria-pressed",c.limit===settings.limit);
    btn.setAttribute("aria-label",c.limit+" minute limit, "+c.served+" riders, "+c.accessible+" bay requests met");
  });
  const ride=(plan,id)=>plan.byParty[id] ? plan.byParty[id].run+" · "+clock(plan.byParty[id].arrival):"Unassigned";
  $("manifest").innerHTML = result.groups.map(g=>{
    const trip=p.byParty[g.id];
    const fields = [g.size,g.bay?"Required":"No",clock(g.ready),g.gate+" "+clock(g.by),ride(b,g.id),ride(p,g.id),trip?g.by-trip.arrival+" min":"—"];
    const labels = ["Riders","Bay","Ready","Gate by","First come","Suggested","Time left"];
    return "<tr><th scope='row'>"+g.id+(g.ferry?" · Ferry":"")+"</th>"+fields.map((v,i)=>
      "<td data-key='"+labels[i]+"' class='"+(v==="Unassigned"?"missed":i===5?"ok":"")+"'>"+v+"</td>").join("")+"</tr>";
  }).join("");
}
function drawBoard() {
  const plan = result[view];
  document.querySelectorAll("[data-view]").forEach(btn=>btn.setAttribute("aria-pressed",btn.dataset.view===view));
  $("board").innerHTML = plan.runs.map(r=>{
    const stops = Object.entries(r.to).map(([name,leg])=>"<span class='arrival'><b>"+clock(r.actual+leg)+"</b><small>"+name+"</small></span>").join("");
    return "<div class='run'><div class='run-id'>"+r.id+"</div><div class='time'><strong>"+clock(r.actual)+
      "</strong>"+(r.actual===r.depart?"<small>On time</small>":"<small class='held'>+"+(r.actual-r.depart)+" min hold</small>")+
      "</div><div class='route'>"+stops+"</div><div class='parties'><strong>"+(groupList(r.parties)||"None")+
      "</strong><small>Parties</small></div><div class='places'><strong>"+r.load+" / "+r.seats+
      " riders</strong><small>"+(r.bays?r.used+" / "+r.bays+" bay used":r.id==="Q3"?"Bay offline":"No bay")+"</small></div></div>";
  }).join("");
  $("boardSummary").textContent = plan.served+" connected · "+plan.hold+" min total hold";
  $("boardWait").textContent = plan.wait+" rider-min waiting";
}
for (let i=0;i<=Quayplan.cap;i++) {
  const btn = document.createElement("button");
  btn.id="cap"+i;
  btn.addEventListener("click",()=>{$("limit").value=i;render();});
  $("curve").appendChild(btn);
}
document.querySelectorAll("[data-case]").forEach(btn=>btn.onclick=()=>setPreset(btn.dataset.case));
document.querySelectorAll("[data-view]").forEach(btn=>btn.onclick=()=>{view=btn.dataset.view;drawBoard();});
[...controls, "outage","policy"].forEach(id=>$(id).addEventListener("input",render));
$("reset").onclick=()=>setPreset("late");
$("explain").onclick=()=>$("method").showModal();
$("close").onclick=()=>$("method").close();
$("save").onclick=()=>{
  const link=document.createElement("a");
  const data={version:"0.1",context:"Synthetic exercise only. Times in minutes after 18:00. No dispatch.",...result};
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  link.download="quayplan-synthetic.json"; link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1500);
};
render();
