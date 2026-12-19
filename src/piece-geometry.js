// Build in a unit envelope: x runs left to right, y up, z towards the front.
// Meshes are finally normalised to the commissioned outer dimensions, in cm.
const TAU = Math.PI * 2;
const palette = {
  Oak: "#bd9063", Walnut: "#80583f", Ash: "#d0b991",
  Travertine: "#cabca3", Limestone: "#ddd1b9", Marble: "#c6c8c4",
  Oat: "#cfc0a3", Moss: "#758167", Rust: "#ad6550",
  "Ivory glaze": "#dbd3b9", "Terracotta glaze": "#ba7557", "Cobalt glaze": "#477392",
  Undyed: "#cbaa78", Honey: "#b38e50", Charcoal: "#645f59",
};
function mix(a,b,t) {
  const channels = [1,3,5].map(i => {
    const start = parseInt(a.slice(i,i+2),16), end = parseInt(b.slice(i,i+2),16);
    return Math.round(start + (end-start)*t).toString(16).padStart(2,"0");
  });
  return "#" + channels.join("");
}
export function pieceGeometry(piece, spec) {
  let base = palette[spec.finish] || palette[spec.material] || "#bfac91";
  if (spec.finish === "Smoked stain") base = mix(base,"#37291e",0.45);
  if (spec.finish === "Whitewash") base = mix(base,"#f2eadd",0.6);
  const accent = mix(base,"#352f24",0.19), light = mix(base,"#f6eede",0.24);
  const wood = piece.craft === "fabric" ? "#876849" : accent;
  const faces = [];
  const face = (points, color) => faces.push({points,color});
  function skin(rings,color,cap = true) {
    const n = rings[0].length;
    if (cap) face([...rings[0]].reverse(),color);
    for (let j=1;j<rings.length;j++) for (let i=0;i<n;i++) {
      const k=(i+1)%n;
      face([rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]],color);
    }
    if (cap) face(rings.at(-1),color);
  }
  function slab(x,y,z,w,h,d,color=base,radius=0) {
    // Rounded rectangular plan; keep the outer dimensions exact.
    const r=Math.min(radius,w/2,d/2);
    const loop=[];
    for(const [cx,cz,a] of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,1],[-w/2+r,-d/2+r,2],[w/2-r,-d/2+r,3]]) {
      if(!r) loop.push([x+cx,z+cz]);
      else for(let i=0;i<=4;i++) {
        const angle=(a+i/4)*Math.PI/2;
        loop.push([x+cx+r*Math.cos(angle),z+cz+r*Math.sin(angle)]);
      }
    }
    skin([y,y+h].map(v=>loop.map(([px,pz])=>[px,v,pz])),color);
  }
  function turned(x,z,w,d,profile,color=base) {
    const n = 40;
    const rings=profile.map(([y,radius])=>Array.from({length:n},(_,i)=>{
      const a=i*TAU/n;
      return [x+Math.cos(a)*w/2*radius,y,z+Math.sin(a)*d/2*radius];
    }));
    skin(rings,color);
  }
  function rail(a,b,r,color=wood) {
    // A round rail between arbitrary endpoints.
    const dir=b.map((v,i)=>v-a[i]), length=Math.hypot(...dir);
    const [dx,dy,dz]=dir.map(v=>v/length);
    const side=Math.hypot(dx,dz);
    const u=side ? [dz/side,0,-dx/side] : [1,0,0];
    const v=[dy*u[2]-dz*u[1],dz*u[0]-dx*u[2],dx*u[1]-dy*u[0]];
    skin([a,b].map(p=>Array.from({length:10},(_,j)=>p.map((c,i)=>c+r*(u[i]*Math.cos(j*TAU/10)+v[i]*Math.sin(j*TAU/10))))),color);
  }
  function legs(h,x=.43,z=.41,r=.034) {
    for (const sx of [-1,1]) for(const sz of [-1,1]) rail([sx*x,0,sz*z],[sx*x*.94,h,sz*z*.94],r);
  }
  function frame(x,y,z,w,h,d,color=base) {
    const t=.045;
    slab(x-w/2+t/2,y,z,t,h,d,color);
    slab(x+w/2-t/2,y,z,t,h,d,color);
    slab(x,y,z,w-2*t,t,d,color);
    slab(x,y+h-t,z,w-2*t,t,d,color);
  }
  function cabinet(rows,cols,front,feet=.06) {
    const top=1-feet;
    if(feet) legs(feet+.01);
    frame(0,feet,0,1,top,1);
    slab(0,feet,-.477,.92,top,.04,accent);
    for(let row=1;row<rows;row++) slab(0,feet+row*top/rows,0,.92,.028,.92);
    for(let col=1;col<cols;col++) slab(-.5+col/cols,feet,0,.026,top,.94);
    if(front==="open") return;
    for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
      const w=.91/cols,h=(top-.09)/rows,x=-.455+(col+.5)*w,y=feet+.045+row*h;
      if(front==="glass") {
        frame(x,y,.475,w-.012,h-.012,.046);
        slab(x,y+.045,.45,w-.09,h-.10,.015,"#aabbb4");
      } else {
        slab(x,y,.475,w-.013,h-.016,.05,front==="cane" ? light : base);
        if(front==="slats"||front==="cane") for(let j=1;j<10;j++) slab(x-w/2+j*w/10,y,.507,.009,h-.016,.016,accent);
        slab(x,y+h*.74,.527,Math.min(.12,w*.34),.018,.045,wood);
      }
    }
  }
  const edge = spec.style.startsWith("Rounded") ? .075 : spec.style.startsWith("Bevel") ? .025 : .012;
  const index = Number(piece.id.split("-")[1]);
  if(piece.group==="seating") {
    if(index<=3) {
      const seat=index===3?.40:.48;
      legs(seat);
      slab(0,seat,0,1,.07,.93,index===3?light:base,.09);
      for(const x of [-.42,.42]) rail([x,seat,-.36],[x, .95,-.47],.032);
      rail([-.43,.96,-.46],[.43,.96,-.46],.042);
      if(index===1) for(const x of [-.30,.30]) rail([0,seat+.09,-.42],[x,.94,-.46],.025);
      if(index===2) for(let i=-3;i<=3;i++) rail([i*.10,seat,-.4],[i*.11,.96,-.46],.013);
      if(index===3) {
        slab(0,seat+.07,-.43,.79,.39,.07,light,.015);
        for(const x of [-.46,.46]) {slab(x,.63,0,.08,.045,.86);rail([x,seat,.31],[x,.65,.31],.025);}
      }
    } else if(index===4) {
      legs(.91,.37,.37,.05);
      turned(0,0,1,1,[[.91,.91],[.94,1],[1,.96]]);
      for(const z of [-.34,.34]) rail([-.35,.36,z],[.35,.36,z],.018);
    } else if(index===5) {
      slab(0,.85,0,1,.15,1,base,edge);
      for(const x of [-.35,.35]) slab(x,0,0,.11,.85,.80);
    } else {
      const count=index===6?1:index===7?2:3;
      legs(.16);
      slab(0,.12,0,1,.27,.92,accent,.09);
      for(let i=0;i<count;i++){
        const x=(i+.5)/count-.5;
        const bend=index===8?.12*Math.abs(2*x):0;
        slab(x*.79,.36,bend+.055,.79/count-.007,.16,.75,base,.075);
        slab(x*.82,.46,bend-.34,.82/count-.005,.54,.20,base,.07);
      }
      for(const x of [-.445,.445]) slab(x,.32,.012,.11,.39,.91,base,.052);
    }
  } else if(piece.group==="tables") {
    if(index===2||index===4) {
      turned(0,0,1,1,index===2?[[0,.62],[.055,.60],[.36,.25],[.79,.20],[.92,.49]]:[[0,.64],[.71,.65],[.75,.59]],accent);
      turned(0,0,1,1,[[index===2?.92:.75,.96],[index===2?.95:.79,1],[.98,1],[1,.97]]);
    } else if(index===5) {
      for(let i=0;i<3;i++){
        const w=1-i*.20,h=1-i*.19,z=i*.12;
        slab(0,h-.07,z,w,.07,.72,base,edge);
        for(const x of [-1,1]) for(const side of [-1,1]) slab(x*(w/2-.026),0,z+side*.33,.05,h-.07,.05,accent);
      }
    } else if(index===8) {
      frame(0,.35,-.32,1,.65,.30);
      slab(0,.33,.08,1,.055,.85);
      slab(-.19,.4,-.32,.04,.53,.22);
    } else {
      slab(0,.91,0,1,.09,1,base,edge);
      legs(.91,.42,.40,index===1?.055:.034);
      if(index===1||index===3) slab(0,.25,0,.85,.08,.08,accent);
      if(index===7) for(const x of [-.23,.23]) slab(x,.73,0,.44,.17,.79);
    }
  } else if(piece.group==="storage") {
    if(index===3) {
      const shape=[];
      for(let i=0;i<=20;i++) { const a=i*Math.PI/20;shape.push([.5*Math.cos(a),.75+.25*Math.sin(a)]); }
      shape.push([-.5,.06],[.5,.06]);
      skin([-.48,.45].map(z=>shape.map(([x,y])=>[x,y,z])),base);
      const glass=shape.map(([x,y])=>[x*.86,.1+y*.84,.46]);
      face(glass,"#9cafaa");
      for(const y of [.38,.65]) slab(0,y,.48,.87,.018,.02,accent);
      slab(0,.15,.48,.026,.76,.025,accent); legs(.08);
    } else {
      const layouts={1:[1,3,"slats"],2:[1,3,"solid",0],4:[2,3,"glass"],5:[5,1,"solid"],6:[2,1,"solid",.13],7:[4,4,"open",0],8:[1,3,"cane",.16]};
      cabinet(...layouts[index]);
    }
  } else if(piece.group==="joinery") {
    if(index===2) {
      const arch=(s,baseY,z)=>Array.from({length:25},(_,i)=>{const a=i*Math.PI/24;return [.5*s*Math.cos(a),.65+.35*s*Math.sin(a),z];}).concat([[-.5*s,baseY,z],[.5*s,baseY,z]]);
      skin([arch(1,0,-.5),arch(1,0,.5)],base);
      face(arch(.84,.07,.505),"#b4c6bf");
      slab(0,.07,.509,.035,.84,.02,accent);
      slab(0,.61,.509,.84,.035,.02,accent);
    } else if(index<=5) {
      frame(0,0,0,1,1,1);
      if(index===5) for(let j=0;j<12;j++) slab(0,.055+j*.075,0,.92,.046,.73);
      else {
        slab(0,.04,0,.92,.92,.19,index===4?accent:"#b9cbc5");
        slab(0,.045,.17,.04,.91,.15);
        for(const y of index===4?[.36,.68]:[.49]) slab(0,y,.17,.92,.035,.15);
        if(index===4) slab(.34,.47,.37,.09,.022,.25,"#644c33");
        if(index===1) slab(.38,.43,.23,.025,.15,.30,accent);
      }
    } else if(index===6) {
      slab(0,0,0,1,.08,1);
      for(const x of [-.47,.47]) slab(x,.08,0,.06,.86,.94);
      slab(0,.08,-.47,.89,.85,.06); slab(0,.04,.47,1,.96,.06);
      slab(0,.64,.52,.19,.07,.08,accent);
    } else cabinet(index===7?3:1,index===8?2:1,index===8?"slats":"solid",0);
  } else if(piece.group==="objects") {
    const shapes={
      1:[[0,.50],[.05,.63],[.22,.93],[.52,1],[.74,.77],[.85,.48],[1,.49],[1,.39],[.88,.37]],
      2:[[0,.42],[.09,.57],[.35,.75],[.8,.95],[1,1],[1,.94],[.55,.74],[.18,.45],[.16,.01]],
      3:[[0,.54],[.1,.72],[.3,.93],[.58,.88],[.76,.56],[.96,.59],[1,.68],[1,.52],[.9,.49]],
      5:[[0,.72],[.12,.84],[.75,1],[.82,1],[.82,.94],[.16,.73],[.12,.01]],
      6:[[0,.85],[.09,.91],[.91,1],[.95,1],[.97,.94],[1,.25]],
      7:[[0,.80],[.08,.94],[.27,1],[.78,1],[.94,.88],[1,.58]],
    };
    if(index===4) {
      turned(0,0,.72,.72,[[0,.7],[.05,.8],[.19,1],[.36,.94],[.51,.42],[.6,.3]]);
      turned(0,0,1,1,[[.58,1],[1,.68]],"#e9dabe");
    } else if(index===8) {
      slab(0,0,0,1,1,1,base,.045);
      for(let i=0;i<17;i++) slab(0,.99,(i-8)*.056,.97,.01,.012,light);
    } else {
      turned(0,0,1,1,shapes[index]);
      if(index===3||index===5) {
        const handles=index===3?[1]:[-1,1];
        for(const side of handles){
          let last;
          for(let i=0;i<=12;i++){
            const a=Math.PI*i/12, pt=[side*(.40+.23*Math.sin(a)),.61+.22*Math.cos(a),0];
            if(last) rail(last,pt,.034,accent);
            last=pt;
          }
        }
      }
      if(index===6||index===7) for(let j=1;j<=6;j++){
        const y=.17+j*.097, radius=index===6?.91+(y-.09)*.11:1;
        turned(0,0,1,1,[[y,radius],[y+.011,radius+.004]],light);
      }
    }
  }
  if(!faces.length) throw new Error("No geometry for " + piece.id);
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for(const f of faces) for(const pt of f.points) for(let i=0;i<3;i++){
    min[i]=Math.min(min[i],pt[i]); max[i]=Math.max(max[i],pt[i]);
  }
  const size=[spec.width,spec.height,spec.depth];
  // Adjacent faces may share point arrays; transform each unique vertex once.
  const transformed=new Map();
  for(const f of faces) f.points=f.points.map(pt=>{
    if(!transformed.has(pt)) transformed.set(pt,pt.map((v,i)=>((v-min[i])/(max[i]-min[i])-.5)*size[i]));
    return transformed.get(pt);
  });
  return faces;
}
