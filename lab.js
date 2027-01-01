"use strict";

const { forward, inverse, reach, clamp, rad } = ArmMath;
const $ = id => document.getElementById(id);
const defaults = { a: 60, b: -85, l1: 3, l2: 2 };
let pose = { ...defaults };
let branch = -1, target = null, limit = null, zoom = 1;
let frame, drag, view, trace = [];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const controls = [
  ["a", "θ₁", "Shoulder", "°", -180, 180, 1],
  ["b", "θ₂", "Elbow", "°", -180, 180, 1],
  ["l1", "L₁", "Link 1", "m", 0.5, 5, 0.1],
  ["l2", "L₂", "Link 2", "m", 0.5, 5, 0.1]
];

const pressed = id => $(id).getAttribute("aria-pressed") === "true";
const fix = (v, n=2) => (Math.abs(v) < .5 * 10 ** -n ? 0 : v).toFixed(n);
const compact = v => String(Number(fix(v, 1)));
const signed = s => s.replace("-", "−");

function solve(point) {
  target = point;
  const result = inverse(target, pose, branch);
  pose.a = result.a;
  pose.b = result.b;
  limit = result.limit;
}

function adjust(key, value) {
  stopDrawing();
  pose[key] = value;
  if (key === "a" || key === "b") {
    target = limit = null;
    if (pose.b) branch = Math.sign(pose.b);
  } else if (target) solve(target);
  update();
}

for (const [key, symbol, name, unit, min, max, step] of controls) {
  const row = document.createElement("div");
  row.className = "control";
  row.innerHTML = `<div class="row"><label for="${key}"><span>${symbol}</span>${name}</label>
    <div class="field"><input id="${key}Value" aria-label="${name} in ${unit === "m" ? "metres" : "degrees"}" type="number" step="0.1" min="${min}" max="${max}">${unit}</div></div>
    <input id="${key}" type="range" min="${min}" max="${max}" step="any">`;
  $(unit === "m" ? "lengths" : "angles").append(row);
  const field = $(key+"Value");
  const slider = $(key);
  slider.oninput = () => adjust(key, Math.round(slider.valueAsNumber / step) * step);
  slider.onkeydown = e => {
    const change = {ArrowLeft:-1, ArrowDown:-1, ArrowRight:1, ArrowUp:1}[e.key];
    if (change) {
      e.preventDefault();
      adjust(key, clamp(+fix(pose[key] + change * step, 1), min, max));
    }
  };
  field.onchange = () => {
    if (Number.isFinite(field.valueAsNumber)) {
      const value = clamp(+fix(field.valueAsNumber, 1), min, max);
      field.value = value;
      adjust(key, value);
    }
  };
  field.onblur = () => { field.value = unit === "m" ? fix(pose[key],1) : compact(pose[key]); };
  field.onkeydown = e => {
    if (e.key === "Escape") field.value = compact(pose[key]);
    if (e.key === "Enter" || e.key === "Escape") field.blur();
  };
}

function update() {
  for (const [key,,,unit,min,max] of controls) {
    const field = $(key+"Value");
    if (field !== document.activeElement) field.value = unit === "m" ? fix(pose[key],1) : compact(pose[key]);
    $(key).value = pose[key];
    $(key).setAttribute("aria-valuetext", compact(pose[key]) + unit);
    $(key).style.setProperty("--progress", 100 * (pose[key]-min)/(max-min) + "%");
  }
  const p = forward(pose);
  progress(p);
  const {a,b,l1,l2} = pose;
  for (const axis of ["x","y"]) {
    const fn = axis === "x" ? "cos" : "sin";
    const val = signed(fix(p[axis]));
    $(axis).textContent = val;
    $("eval"+axis.toUpperCase()).innerHTML =
      `${compact(l1)}${fn}(${signed(compact(a))}°) + ${compact(l2)}${fn}(${signed(compact(a+b))}°) ≈ <b>${val} m</b>`;
  }
  const {inner,outer} = reach(pose);
  const radius = Math.hypot(p.x,p.y);
  $("radius").textContent = fix(radius)+" m";
  $("inner").textContent = fix(inner,1)+" m";
  $("outer").textContent = fix(outer,1)+" m";
  $("radius").closest(".radius").style.setProperty("--amount",100*clamp((radius-inner)/(outer-inner),0,1)+"%");
  $("status").textContent = limit ? "Unreachable" : "Reachable";
  $("status").classList.toggle("warn", !!limit);
  $("warning").hidden = !limit;
  if (limit) {
    const distance = Math.hypot(target.x,target.y);
    $("warning").textContent = `Target ${fix(distance)} m · ${limit === "inner" ? "Min" : "Max"} reach ${fix(reach(pose)[limit])} m`;
  }
  $("elbowUp").setAttribute("aria-pressed",branch === -1);
  $("elbowDown").setAttribute("aria-pressed",branch === 1);
  if (pressed("showTrace")) {
    const last = trace.at(-1);
    if (!last || Math.hypot(last.x-p.x,last.y-p.y) > .0001) trace.push(p);
    if (trace.length > 2500) trace.shift();
  }
  draw();
}

// SVG uses pixels with y down. Only this layer converts world coordinates.
const pt = (p, angle, length) => [p[0]+length*Math.cos(angle*rad), p[1]-length*Math.sin(angle*rad)];
const line = (p,q,color,width=1,dash="") =>
  `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
const circle = (p,r,fill,stroke="none",sw=1) =>
  `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const textAt = ([x,y],str,color,size=13,anchor="middle") =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" paint-order="stroke" stroke="#0b1c32" stroke-width="3" stroke-linejoin="round">${str}</text>`;

function axes({w,h,ox,oy,k,small}, occupied) {
  const clear = (x,y) => !occupied.some(([bx,by,bw,bh]) =>
    Math.abs(x-bx) < bw/2+10 && Math.abs(y-by) < bh/2+9);
  let step = 1;
  while (k*step < (small ? 30 : 38)) step *= 2;
  while (k*step > 108) step /= 2;
  for (const id of ["major","minor"]) {
    const grid = $(id);
    const size = k*step / (id === "major" ? 1 : 4);
    grid.setAttribute("x", ox);
    grid.setAttribute("y", oy);
    grid.setAttribute("width", size);
    grid.setAttribute("height", size);
    grid.firstElementChild.setAttribute("d", `M0 ${size}V0H${size}`);
  }
  const top = ox < 270 ? 85 : 9;
  const c = "#6684a5", d = "#8ba6c5";
  const sz = small ? 10 : 12;
  let result = line([0,oy],[w-16,oy],c) + line([ox,top+3],[ox,h],c);
  result += `<path fill="${c}" d="M${w-10} ${oy}l-9 -4v8zM${ox} ${top}l-4 9h8z"/>`;
  result += textAt([w-15,oy-18],"x","#c9def6",16) + textAt([ox+17,top+7],"y","#c9def6",16);
  for (let i = -Math.ceil(ox/(k*step)); i < (w-32-ox)/(k*step); i++) {
    const x = ox + i*k*step;
    if (!i || x < 14) continue;
    result += line([x,oy-4],[x,oy+4],c);
    if (clear(x,oy+16)) result += textAt([x,oy+16],signed(String(i*step)),d,sz);
  }
  for (let i = -Math.ceil((h-oy)/(k*step)); i < (oy-23)/(k*step); i++) {
    const y = oy - i*k*step;
    if (!i || y > h-16 || (y < 105 && ox < 270) || (y > h-66 && ox < 390)) continue;
    result += line([ox-4,y],[ox+4,y],c);
    if (clear(ox-16,y)) result += textAt([ox-10,y],signed(String(i*step)),d,sz,"end");
  }
  $("axes").innerHTML = result;
}

function joint(p, radius, color) {
  const o = [0,0];
  let parts = circle(o,25,"#071225","#456381",1.2) + circle(o,22,"url(#steel)") +
    circle(o,19,"url(#hub)","#102035",1.5) + circle(o,12,"#0c1a2c",color,2) +
    circle(o,7.5,"url(#steel)","#030f20",1.5) + circle(o,4,"#263c58");
  for (let i=45;i<360;i+=90) parts += circle(pt(o,i,16),1.45,"#071221","#91acc9",.55);
  return `<g transform="translate(${p}) scale(${radius/25})">${parts}</g>`;
}

function pilot(o,t,tip) {
  const dx = clamp((tip[0]-o[0])/57,-3,3);
  const dy = clamp((tip[1]-o[1])/65,-2.5,2.5);
  const glow = limit ? "#ffb756" : "#5cffef";
  return `<g transform="translate(${o}) scale(${t})">
    <circle r="32" stroke="#5386ff" stroke-width="2" fill="#0f1944"/>
    <path d="M-29 18h58l7 10H-36Z" fill="url(#steel)" stroke="#0b1531" stroke-width="2"/>
    <rect x="-33" y="-10" width="66" height="22" rx="8" fill="url(#blue)" stroke="#11153b" stroke-width="2"/>
    <rect x="-27" y="-24" width="54" height="48" rx="20" fill="url(#ceramic)" stroke="#192f60" stroke-width="2"/>
    <rect x="-23" y="-18" width="46" height="35" rx="15" fill="url(#visor)" stroke="#6a80b4" stroke-width="1.5"/>
    <path d="M-14-13q7-4 24-1" stroke="#cde3ff" stroke-opacity=".48" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g transform="translate(${dx} ${dy})" fill="${glow}">
      <rect x="-11" y="-6" width="6" height="13" rx="3"/><rect x="5" y="-6" width="6" height="13" rx="3"/>
    </g>
    <path d="M-4 20h8" stroke="#6676a4" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}

function link(p,angle,length,t,color) {
  const slot = length-52*t;
  const rail = color==="blue" ? "#729cff" : "#5ffff2";
  return `<g transform="translate(${p}) rotate(${-angle})">
    <path d="M0 ${-16*t}L${length} ${-12*t}v${24*t}L0 ${16*t}Z" fill="url(#ceramic)" stroke="#091931" stroke-width="2"/>
    ${slot>5 ? `<rect x="${28*t}" y="${-5*t}" width="${slot}" height="${10*t}" rx="${5*t}" fill="url(#${color})" stroke="#253965" stroke-width="1.5"/>
    ${line([32*t,0],[length-28*t,0],rail,2*t)}` : ""}
    ${slot>18*t ? line([28*t,-10*t],[length-23*t,-8*t],"#f7fbff",1.5*t) : ""}
    ${slot>28*t ? [0,1,2].map(i=>line([(31+i*5)*t,8*t],[(33+i*5)*t,12*t],"#223467",2*t)).join("") : ""}
    </g>`;
}

function arc(p, start, span, radius) {
  if (Math.abs(span) < 5) return "";
  const s = pt(p,start,radius), e = pt(p,start+span,radius);
  const cmd = `M${s} A${radius} ${radius} 0 0 ${span>0 ? 0 : 1} ${e}`;
  return `<path d="${cmd}" fill="none" stroke="#ffbf65" stroke-width="1.8" marker-end="url(#arrow)"/>`;
}
// Place labels beside their geometry, avoiding joints and previously placed labels.
function annotations(o,j,e,t,k) {
  const {w,h,small} = view;
  const {a,b,l1,l2} = pose;
  const boxes = [[...o,60*t,60*t],[...j,42*t,42*t],[...e,35*t,35*t],[145,42,290,92]];
  const font = small ? 11 : 14;
  const mark = small ? 10 : 14;
  // Keep labels off the two links, the projected target and angle arcs.
  for (const [start,angle,length] of [[o,a,l1*k],[j,a+b,l2*k]]) {
    for (let d=0;d<length;d+=9) boxes.push([...pt(start,angle,d),20*t,20*t]);
  }
  if (w>=700 && h>560) boxes.push([118,130,236,84]);
  if (limit) boxes.push([view.ox+target.x*k,view.oy-target.y*k,20,20]);
  if (pressed("showAngles")) {
    for(const [p,start,span,radius] of [[o,0,a,Math.min(56*t,k*l1*.65)],[j,a,b,Math.min(48*t,k*l2*.62)]]) {
      for (let i=0;i<=10;i++) boxes.push([...pt(p,start+span*i/10,radius),2,2]);
    }
  }
  let html = "";
  function label(points, str, color, width, size=font, optional=false) {
    const visible = ([x,y]) => x > width/2+5 && x < w-width/2-5 && y > 13 && y < h-14;
    const fits = p => visible(p) && !boxes.some(([x,y,bw,bh]) =>
        Math.abs(p[0]-x)<(width+bw)/2+2 && Math.abs(p[1]-y)<(size+bh)/2+4);
    const pos = points.find(fits) || (!optional && points.find(visible));
    if (!pos) return;
    if (str.startsWith("L")) {
      const pad = small ? 3 : 6;
      html += `<rect x="${pos[0]-width/2-pad}" y="${pos[1]-size/2-4}" width="${width+2*pad}" height="${size+8}" rx="5" fill="#07182e" fill-opacity=".94" stroke="${color}" stroke-opacity=".44"/>`;
      boxes.push([...pos,width+2*pad,size+8]);
    } else boxes.push([...pos,width,size]);
    html += textAt(pos,str,color,size);
  }
  function dimension(p, angle, length, name, color, side) {
    const mid = pt(p,angle,length*k/2);
    const dirs = [side,-side].map(s => angle + s*90);
    const offset = 16*t+13+Math.abs(Math.sin(rad*angle))*font*1.56;
    const candidates = [1,1.38,1.85,2.45].flatMap(f => dirs.flatMap(d => {
      const sidePoint = pt(mid,d,f*offset);
      return [sidePoint,pt(sidePoint,angle,font),pt(sidePoint,angle,-font)];
    }));
    label(candidates, name+" "+fix(length,1)+" m", color, font*5.2);
  }
  dimension(o,a,l1,"L₁","#95c6ff",b<=0?1:-1);
  dimension(j,a+b,l2,"L₂","#62efff",b<=0?-1:1);
  const around = (p,angles,r) => angles.map(deg=>pt(p,deg,r));
  label(around(o,[-135,-45,135,45,-158,155,110,-70,15],32*t+19),"J₁","#d2e3fa",22);
  label(around(j,[138,45,-134,-45,165,95,-90,15,-65],22*t+20),"J₂","#d2e3fa",22);
  if (pressed("showAngles")) {
    const r = Math.min(56*t, k*l1*.65);
    const s = Math.min(48*t,k*l2*.62);
    if (r>33*t) {
      html += arc(o,0,a,r);
      if (Math.abs(a)>12) label([pt(o,a/2,r+mark),pt(o,a/2,r+mark*2),pt(o,a*.28,r+mark*1.6)],"θ₁","#ffc870",20,font+1,true);
    }
    if (s>21*t) {
      html += arc(j,a,b,s);
      if (Math.abs(b)>12) label([pt(j,a+b/2,s+mark),pt(j,a+b/2,s+mark*2)],"θ₂","#ffc870",20,font+1,true);
    }
  }
  if (level < 0 && !small && !target && !drag && !limit) {
    const dx = e[0]+105 < w ? 1 : -1;
    const p = [e[0]+dx*60,e[1]-32];
    if (p[1]>14 && (p[0]>265 || p[1]>90) && Math.hypot(e[0]-j[0],e[1]-j[1])>56) {
      const prev = html;
      label([p],"Drag tip","#93efff",58,13,true);
      if (html !== prev) html += line([e[0]+dx*13,e[1]-13],[e[0]+dx*27,e[1]-27],"#6ddbea");
    }
  }
  $("labels").innerHTML = html;
  return boxes;
}

function draw() {
  const w = $("plot").clientWidth, h = $("plot").clientHeight;
  if (!w || !h) return;
  const small = w < 620;
  sky(w,h);
  const {inner, outer} = reach(pose);
  const k = Math.min(w*.445,(h-(small ? 155 : 102))/2)/Math.max(outer, level>=0 ? 5 : Math.min(5,outer*1.6))*zoom;
  const ox = Math.round(w*.48), oy = Math.round(h*.5+(small ? 10 : 0));
  view = { w,h,small,ox,oy,k };
  const {a,b,l1,l2} = pose;
  const p = forward(pose);
  const project = ({x,y}) => [ox+x*k,oy-y*k];
  const o = [ox,oy], j = project({x:p.jx,y:p.jy}), e = project(p);
  const t = clamp(Math.min(w/665,h/600,l1*k/60,l2*k/50),.46,1.25);
  const ring = r => `M${ox-r} ${oy}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
  $("area").innerHTML = pressed("showArea") ?
    `<path fill="url(#wash)" fill-rule="evenodd" stroke="#478cef" stroke-opacity=".94" stroke-dasharray="6 5" stroke-width="1.5" d="${ring(k*outer)}${inner ? ring(k*inner) : ""}"/>` : "";
  const dash = "#4bcddfad";
  let guides = line([ox,e[1]],e,dash,1.3,"5 5")+line([e[0],oy],e,dash,1.3,"5 5");
  if (pressed("showAngles")) guides += line(j,pt(j,a,73*t),"#ffcb80aa",1.2,"5 4");
  let targetMark = "";
  if (limit) {
    const q = project(target);
    targetMark = line(e,q,"#ffbc65",2,"5 4") + circle(q,10,"#2f231d","#ffbe69",1.5);
    for (const d of [45,135]) targetMark += line(pt(q,d,6),pt(q,d,-6),"#ffbe69",2);
  }
  $("guides").innerHTML = guides;
  $("trail").setAttribute("points",trace.map(project).join(" "));
  $("arm").innerHTML = link(o,a,k*l1,t,"blue")+link(j,a+b,k*l2,t*.88,"aqua")+
    pilot(o,t,e)+joint(j,21*t,"#5bdff4")+
    circle(e,42*t,"url(#halo)")+circle(e,21*t,"#19d5f322","#70f7ff88")+
    circle(e,14*t,"#082338","#63ebf8",2.5*t)+circle(e,7*t,"#e8ffff","#25ddf3",2*t);
  constellation(project,small);
  const occupied = annotations(o,j,e,t,k);
  axes(view,occupied);
  if (targetMark) $("labels").insertAdjacentHTML("beforeend",targetMark);
  $("handle").style.left = e[0]+"px";
  $("handle").style.top = e[1]+"px";
  $("plusZoom").disabled = zoom>=3;
  $("minusZoom").disabled = zoom<=.6;
}

function aim(event) {
  const rect = $("plot").getBoundingClientRect();
  const {w,h,ox,oy,k} = view;
  const x = clamp(event.clientX-rect.left-(drag?.dx || 0),10,w-10);
  const y = clamp(event.clientY-rect.top-(drag?.dy || 0),10,h-10);
  stopDrawing();
  solve({x:(x-ox)/k,y:(oy-y)/k});
  update();
}
const tip = $("handle");
tip.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  stopDrawing();
  const box = tip.getBoundingClientRect();
  drag = { id:e.pointerId, dx:e.clientX-box.left-box.width/2, dy:e.clientY-box.top-box.height/2 };
  tip.setPointerCapture(e.pointerId);
};
tip.onpointermove = e => { if (drag?.id === e.pointerId) aim(e); };
tip.onlostpointercapture = () => { drag = null; draw(); };
$("drawing").onclick = aim;
tip.onkeydown = e => {
  const delta = {ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if (!delta) return;
  e.preventDefault();
  stopDrawing();
  const p = target || forward(pose), step = e.shiftKey ? .25 : .05;
  const max = reach(pose).outer + 1;
  solve({x:clamp(p.x+delta[0]*step,-max,max),y:clamp(p.y+delta[1]*step,-max,max)});
  update();
};

function changeBranch(next) {
  if (branch === next) return;
  stopDrawing();
  const before = $("arm").cloneNode(true);
  before.removeAttribute("id");
  branch = next;
  solve(target || forward(pose));
  update();
  if (!reduced.matches) {
    $("drawing").insertBefore(before,$("arm"));
    const fade = before.animate([{opacity:.48},{opacity:0}],{duration:330,easing:"ease-out"});
    fade.onfinish = () => before.remove();
  }
}
$("elbowUp").onclick = () => changeBranch(-1);
$("elbowDown").onclick = () => changeBranch(1);
for (const id of ["showArea","showTrace","showAngles"]) {
  $(id).onclick = () => {
    if (id === "showTrace") stopDrawing();
    $(id).setAttribute("aria-pressed", !pressed(id));
    if (id === "showTrace") trace = [];
    update();
  };
}
$("plusZoom").onclick = () => { zoom = Math.min(3,zoom*1.22); draw(); };
$("minusZoom").onclick = () => { zoom = Math.max(.6,zoom/1.22); draw(); };
$("fitZoom").onclick = () => { zoom = 1; draw(); };
$("guide").onclick = () => document.querySelector("dialog").showModal();
$("resetPose").onclick = () => {
  stopDrawing();
  if (level >= 0) { setMode(level); return; }
  const from = {...pose}, start = performance.now();
  target = limit = null;
  trace = [];
  zoom = 1;
  for (const id of ["showArea","showAngles","showTrace"]) $(id).setAttribute("aria-pressed",id !== "showTrace");
  function reset(now) {
    const u = reduced.matches ? 1 : clamp((now-start)/360,0,1);
    for (const key of Object.keys(defaults)) pose[key] = defaults[key]+(from[key]-defaults[key])*(1-u)**3;
    branch = Math.sign(pose.b) || -1;
    update();
    if (u < 1) frame = requestAnimationFrame(reset);
  }
  if (reduced.matches) reset(start);
  else frame = requestAnimationFrame(reset);
};
// Explore and Star Chase share the actual tip and solver. Neither track
// awards progress for an unreachable request projected onto a boundary.
let level = -1, collected = 0, saved, drawingPath = null;
const shapes = ["orbit","heart","eight"];
function stopDrawing() {
  if (drawingPath) $(drawingPath).setAttribute("aria-pressed",false);
  drawingPath = null;
  cancelAnimationFrame(frame);
}

function runPath(shape) {
  const running = drawingPath === shape;
  stopDrawing();
  if (running) return;
  zoom = 1;
  drawingPath = shape;
  $(shape).setAttribute("aria-pressed",true);
  $("showTrace").setAttribute("aria-pressed",true);
  trace = [];
  const start = performance.now();
  let sample = 0;
  function advance(now) {
    const end = reduced.matches ? 240 : clamp(Math.floor((now-start)/22),0,240);
    while (sample <= end) {
      solve(Orbit.sample(shape,sample++/240));
      trace.push(forward(pose));
    }
    update();
    if (sample <= 240) frame = requestAnimationFrame(advance);
    else stopDrawing();
  }
  advance(start);
}
for (const shape of shapes) $(shape).onclick = () => runPath(shape);

function setMode(next) {
  stopDrawing();
  const playing = next >= 0;
  if (playing && level < 0) {
    saved = {pose:{...pose},branch,target,limit,zoom,trace,showTrace:pressed("showTrace")};
  }
  level = next;
  collected = 0;
  $("explore").setAttribute("aria-pressed",!playing);
  $("chase").setAttribute("aria-pressed",playing);
  document.querySelector(".bench").classList.toggle("playing",playing);
  $("flight").hidden = !playing;
  if (playing) {
    pose = {...defaults};
    branch = -1;
    target = limit = null;
    zoom = 1;
    trace = [];
    $("showTrace").setAttribute("aria-pressed",false);
    $("mission").textContent = Orbit.levels[level].name;
  } else if (saved) {
    ({pose,branch,target,limit,zoom,trace} = saved);
    $("showTrace").setAttribute("aria-pressed",saved.showTrace);
    saved = null;
  }
  update();
}
$("chase").onclick = () => { if (level < 0) setMode(0); };
$("explore").onclick = () => { if (level >= 0) setMode(-1); };
$("next").onclick = () => setMode((level+1)%Orbit.levels.length);

function spark(point) {
  if (reduced.matches) return;
  const {ox,oy,k} = view;
  const start = [ox+point.x*k,oy-point.y*k];
  for (let deg=0;deg<360;deg+=30) {
    const node = document.createElementNS("http://www.w3.org/2000/svg","circle");
    node.setAttribute("cx",start[0]);
    node.setAttribute("cy",start[1]);
    node.setAttribute("r",deg%60 ? 2.5 : 4);
    node.setAttribute("fill",deg%60 ? "#8efff1" : "#ffdd78");
    node.style.pointerEvents = "none";
    $("drawing").append(node);
    const [x,y] = pt([0,0],deg,deg%60 ? 34 : 54);
    const animation = node.animate([{opacity:1},{transform:"translate("+x+"px,"+y+"px)",opacity:0}],
      {duration:520,easing:"ease-out"});
    animation.onfinish = () => node.remove();
  }
}

function progress(tip) {
  if (level < 0) return;
  const total = Orbit.levels[level].points.length;
  let star = Orbit.goal(level,collected);
  const check = () => Orbit.check(star,tip,branch,reach(pose));
  if (star && !limit && check()==="hit") {
    spark(star);
    star = Orbit.goal(level,++collected);
  }
  $("score").textContent = collected+" / "+total;
  $("next").hidden = !!star;
  $("next").textContent = level === Orbit.levels.length-1 ? "Play again" : "Next sky";
  const hint = {
    fold:"Match the two link lengths.",
    extend:"Lengthen the arm.",
    down:"Switch to elbow down.",
    up:"Switch to elbow up.",
    aim:"Reach the gold star."
  };
  const task = star ? hint[check()]+" ("+star.x+", "+star.y+") m" :
    level===Orbit.levels.length-1 ? "All three skies complete!" : "Constellation complete!";
  if ($("task").textContent !== task) $("task").textContent = task;
}

function constellation(project, small) {
  let stars = "", lines = "";
  if (level >= 0) {
    const {points,closeTo} = Orbit.levels[level];
    const coords = points.map(([x,y]) => project({x,y}));
    const size = small ? .8 : 1;
    for (const [i,p] of coords.entries()) {
      if (i) lines += line(coords[i-1],p,i<collected?"#ffd583":"#bba8ff75",
                           i<collected?2.2:1.3,i<collected?"":"4 6");
      if (i===collected) {
        stars += `<g transform="translate(${p}) scale(${size})">
          <circle class="beacon" r="19" stroke="#ffe79d" stroke-width="2" fill="#ffae2833"/>
          <path d="m0-13 4 8 9 1-6.7 6.4L8 12 0 7.5-8 12-6.3 2.4-13-4-4-5Z" stroke="#fff3bd" stroke-width="1.7" fill="#ffbf36"/>
          </g>`;
      } else if (i<collected) {
        stars += circle(p,5*size,"#fff0a9","#ffb640",2);
      } else {
        stars += circle(p,4*size,"#333462","#afafe2",1.4);
      }
    }
    if (collected===coords.length) lines += line(coords.at(-1),coords[closeTo],"#ffd583",2.2);
  }
  $("stars").innerHTML = stars;
  $("skyLines").innerHTML = lines;
}

// A deterministic star field stays still as joints move.
function sky(w,h) {
  if ($("sky").getAttribute("viewBox")==="0 0 "+w+" "+h) return;
  $("sky").setAttribute("viewBox","0 0 "+w+" "+h);
  let seed = 21, field = "";
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  for (let i=0; i<w*h/3400; i++) {
    const x=random()*w,y=random()*h;
    const border = Math.hypot(x-w*.48,y-h*.5)>Math.min(w,h)*.44;
    if (border && i%11===0) {
      const r=3+random()*4;
      field += `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1Q0 0 .8 0Q0 0 0 1Q0 0-.8 0Q0 0 0-1" fill="#b5d9ff"/>`;
    } else field += circle([x,y],.45+random()*(border?1.05:.55),border?"#d1e2ffa1":"#8cc3ff4d");
  }
  $("sky").innerHTML = field;
}

new ResizeObserver(draw).observe($("plot"));
update();
