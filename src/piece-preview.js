import { drawSurfaces } from "./mesh-raster.js";
import { pieceGeometry } from "./piece-geometry.js";
import { assessSpace } from "./space-fit.js";
import { axes, limits } from "./catalogue.js";

const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const title = s => s[0].toUpperCase() + s.slice(1);
const homeCamera = { yaw: -.54, pitch: .32 };
export function drawModel(canvas, faces, spec, camera, showMeasures) {
  const ctx=canvas.getContext("2d", {willReadFrequently:true}), w=canvas.width, h=canvas.height;
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const spans=[Math.abs(cy)*spec.width+Math.abs(sy)*spec.depth,
    cp*spec.height+Math.abs(sp)*(Math.abs(sy)*spec.width+Math.abs(cy)*spec.depth)];
  const scale=.77*Math.min(w/spans[0],h/spans[1]);
  function project([x,y,z]) {
    const towards=x*sy+z*cy;
    return [w/2+(x*cy-z*sy)*scale,h*.48+(-y*cp+towards*sp)*scale,y*sp+towards*cp];
  }
  ctx.fillStyle="#f2efe6";
  ctx.fillRect(0,0,w,h);
  const floor=project([0,-spec.height/2,0]);
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,"rgba(65,52,38,.19)");shadow.addColorStop(1,"rgba(65,52,38,0)");
  ctx.save();ctx.translate(floor[0],floor[1]);ctx.scale(Math.max(5,spans[0]*scale*.60),Math.max(5,sp*spans[0]*scale*.45));
  ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  drawSurfaces(ctx,faces,project,[sy*cp,sp,cy*cp]);
  if(!showMeasures) return;
  const x=spec.width/2,y=spec.height/2,z=spec.depth/2;
  const edgeX=sy>=0?x:-x, edgeZ=cy>=0?z:-z;
  function measure(from,to,label,offsetX,offsetY){
    const a=project(from),b=project(to);
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<22) return;
    ctx.strokeStyle="#556953";ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(a[0]+offsetX,a[1]+offsetY);
    ctx.lineTo(b[0]+offsetX,b[1]+offsetY);ctx.lineTo(b[0],b[1]);ctx.stroke();
    ctx.font="500 16px sans-serif";ctx.textAlign="center";
    const width=ctx.measureText(label).width+9;
    const cx=Math.max(width/2+2,Math.min(w-width/2-2,(a[0]+b[0])/2+offsetX));
    const yy=Math.max(14,Math.min(h-14,(a[1]+b[1])/2+offsetY));
    ctx.fillStyle="#f2efe6";ctx.fillRect(cx-width/2,yy-10,width,21);
    ctx.fillStyle="#354935";ctx.fillText(label,cx,yy+5);
  }
  measure([-x,-y,edgeZ],[x,-y,edgeZ],spec.width+" cm",0,17);
  measure([edgeX,-y,-z],[edgeX,-y,z],spec.depth+" cm",0,32);
  measure([-edgeX,-y,edgeZ],[-edgeX,y,edgeZ],spec.height+" cm",cy*edgeX>0?-23:23,0);
}
export function previewMarkup() {
  return `<div class="preview-switch" role="group" aria-label="Product view">
    <button type="button" data-view="photo" aria-pressed="true">Photo</button>
    <button type="button" data-view="model" aria-pressed="false">3D workshop</button></div>
    <div class="model-panel" hidden>
      <canvas class="model-stage" width="760" height="600" tabindex="0" aria-label="3D size model. Drag or use arrow keys to orbit."></canvas>
      <div class="model-tools"><button type="button" data-camera="reset">Perspective</button><button type="button" data-camera="front">Front</button><button type="button" data-camera="side">Side</button><button type="button" data-camera="top">Top</button>
      <label><input type="checkbox" checked data-measures> Dimensions</label></div>
      <div class="model-sizing"><label>Edit dimension<select data-axis><option value="width">Width</option><option value="depth">Depth</option><option value="height">Height</option></select></label>
        <label><span>Model size <output data-dimension></output></span><input type="range" step="1" data-resize></label></div>
      <button type="button" class="outline mesh-download">Download 3D model (.obj)</button>
      <p class="model-hint">Drag to rotate · Arrow keys to orbit</p></div>`;
}
export function fitMarkup() {
  return `<details class="space-check"><summary>Will it fit my space?</summary>
    <p>Enter the clear space at the installation point, in centimetres.</p>
    <div class="three">${axes.map(k=>`<label>Available ${k}<input type="number" data-space="${k}" min="0.1" step="0.1" inputmode="decimal"></label>`).join("")}</div>
    <label>Clearance (cm)<input type="number" data-space="gap" value="0" min="0" step="0.1" inputmode="decimal"></label>
    <small>Reserved on each side, behind and above the piece.</small>
    <p data-fit-result role="status"></p><button type="button" class="outline" data-fit-apply hidden></button></details>`;
}

export function initWorkshop(figure, piece, onResize) {
  const photo=figure.querySelector(".piece-photo"),panel=figure.querySelector(".model-panel");
  const canvas=panel.querySelector("canvas"), caption=figure.querySelector("figcaption");
  const measures=panel.querySelector("[data-measures]");
  const check=figure.querySelector(".space-check"),apply=check.querySelector("[data-fit-apply]");
  const result=check.querySelector("[data-fit-result]");
  const fields=[...check.querySelectorAll("[data-space]")];
  const storageKey="ff.space."+piece.id;
  let camera={...homeCamera},spec=null,faces=[],proposal=null,drag=null;
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey));
    if(saved) for(const f of fields) f.value=saved[f.dataset.space]??"";
  } catch {}
  function render(){
    if(!panel.hidden && spec) drawModel(canvas,faces,spec,camera,measures.checked);
  }
  function refreshFit() {
    const raw=Object.fromEntries(fields.map(f=>[f.dataset.space,f.value]));
    try { sessionStorage.setItem(storageKey,JSON.stringify(raw)); } catch {}
    const room=Object.fromEntries(fields.map(f=>[f.dataset.space,f.valueAsNumber]));
    const fit=spec && fields.every(f=>f.validity.valid) && assessSpace(piece,spec,room);
    proposal=fit?.proposal;
    apply.hidden=!proposal;
    result.removeAttribute("data-state");
    if(!fit) { result.textContent=spec?"Enter all three available dimensions and the clearance to check this piece.":"Correct the product dimensions first."; return; }
    result.dataset.state=fit.fits?"fits":"over";
    const differences=axes.filter(k=>fit.fits || fit.spare[k]<0).map(k=>title(k)+" "+format.format(Math.abs(fit.spare[k]))+" cm");
    result.textContent=(fit.fits?"Fits with the requested clearance. Space remaining — ":"Too large for this space. Over by — ")+differences.join(" · ")+".";
    if(proposal) apply.textContent="Use "+axes.map(k=>proposal[k]).join(" × ")+" cm";
    else if(!fit.fits) result.textContent+=" The space is below this model’s minimum size.";
  }
  check.oninput=refreshFit;
  apply.onclick=()=>{if(proposal) onResize(proposal);};
  function selectView(mode){
    panel.hidden=mode!=="model";photo.hidden=!panel.hidden;
    for(const b of figure.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed",b.dataset.view===mode);
    caption.textContent=panel.hidden?"Reference photograph":"Schematic 3D model of your finished dimensions.";
    render();
  }
  for(const b of figure.querySelectorAll("[data-view]")) b.onclick=()=>selectView(b.dataset.view);
  const presets={reset:homeCamera,front:{yaw:0,pitch:0},side:{yaw:Math.PI/2,pitch:0},top:{yaw:0,pitch:Math.PI/2}};
  for(const b of panel.querySelectorAll("[data-camera]")) b.onclick=()=>{camera={...presets[b.dataset.camera]};render();};
  const axis=panel.querySelector("[data-axis]"), slider=panel.querySelector("[data-resize]");
  function syncDimension() {
    slider.disabled=!spec;
    const output=panel.querySelector("[data-dimension]");
    if(!spec) { output.value=""; return; }
    const key=axis.value;
    [slider.min,slider.max]=limits(piece[key]);
    slider.value=spec[key];
    output.value=spec[key]+" cm";
    slider.setAttribute("aria-valuetext",output.value);
  }
  axis.onchange=syncDimension;
  slider.oninput=()=>onResize({[axis.value]:slider.valueAsNumber});
  const download=panel.querySelector(".mesh-download");
  download.onclick=()=>{
    if(!spec) return;
    const lines=["# Form & Folk sizing model. Millimetres. Y up.", "o "+piece.id];
    const indices=new Map();
    for(const f of faces) for(const point of f.points){
      if(!indices.has(point)){
        indices.set(point,indices.size+1);
        lines.push("v "+point.map(n=>(n*10).toFixed(5)).join(" "));
      }
    }
    for(const f of faces) lines.push("f "+f.points.map(pt=>indices.get(pt)).join(" "));
    const url=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/plain"}));
    const a=document.createElement("a");
    a.href=url;a.download=piece.id+"-"+axes.map(k=>spec[k]).join("x")+"cm.obj";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  measures.onchange=render;
  function orbit(dx,dy){
    camera.yaw+=dx;camera.pitch=Math.max(-.75,Math.min(Math.PI/2,camera.pitch+dy));render();
  }
  canvas.onpointerdown=e=>{if(e.button===0){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}};
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onpointermove=e=>{if(drag){orbit((e.clientX-drag[0])*.01,(e.clientY-drag[1])*.008);drag=[e.clientX,e.clientY];}};
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];
    if(delta){e.preventDefault();orbit(...delta);}
  };
  return function update(next) {
    spec=next;canvas.hidden=!next;
    faces=next?pieceGeometry(piece,next):[];
    panel.querySelector(".model-hint").textContent=next?"Drag to rotate · Arrow keys to orbit":"Enter valid product dimensions to preview the model.";
    download.disabled=!next;syncDimension();render();refreshFit();
  };
}
