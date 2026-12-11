import * as THREE from 'three';

/* ================= EDIT YOUR CONTENT HERE ================= */
const EYE = { pupilU: 0.565, pupilV: 0.557 };   // where the pupil is in her-eye.jpg (0..1, from left / from bottom)
const GLOW = '#d9962b';                          // main accent colour
const FINAL_MESSAGE = [
  "Out of all the stars, galaxies, and endless possibilities in this universe, there's something about you that makes you worth discovering.",
  "I don't know every little thing about you yet, and maybe that's what makes this journey so interesting.",
  "But I already know that the little things that make you you deserve their own universe.",
  "So here's a tiny one, just for you, Chiquita."
];
const DISCOVERIES = [];  // add new things you learn, e.g. "Her favourite song is ..."
// mode: bands | blotch | checker | dots   sat: orbiting objects   ring: planetary ring
const PLANETS = [
  { name:'Strawberry World', base:'#8f1230', accent:'#ff5a6e', mode:'dots', sat:'sphere', satColor:'#ff2d4d', r:1.5, orbit:7,
    desc:'She absolutely loves strawberries. They are one of her favorite things.',
    msg:'I think this planet has an unhealthy amount of strawberries. Just like its favorite person.' },
  { name:'Puzzle Planet', base:'#1d2a55', accent:'#ffd23f', mode:'checker', sat:'box', satColor:'#3ddc84', ring:true, r:1.3, orbit:10,
    desc:'Rubik\'s cubes and problem-solving.', msg:'Some people see a mess. You see a puzzle waiting to be solved.' },
  { name:'Art Planet', base:'#2b2b33', accent:'#e8e4da', mode:'blotch', sat:'cone', satColor:'#f3ead9', r:1.2, orbit:13,
    desc:'Drawing and creativity.', msg:'Some people look at the world. You find a way to recreate it.' },
  { name:'Music Planet', base:'#10122b', accent:'#6a5cff', mode:'bands', sat:'torus', satColor:'#9b8cff', ring:true, r:1.4, orbit:16,
    desc:'Her love of playing guitar.', msg:'Somewhere between six strings and a thousand stars, there\'s your own little universe.' },
  { name:'Skate Planet', base:'#0b3b3a', accent:'#39ff9c', mode:'bands', sat:'box', satColor:'#2ec4ff', r:1.1, orbit:19,
    desc:'Skateboarding.', msg:'Gravity is just another thing you seem to challenge.' },
  { name:'Chess Planet', base:'#e8e8e8', accent:'#111111', mode:'checker', sat:'cone', satColor:'#ffffff', r:1.3, orbit:22,
    desc:'She is learning chess.', msg:'Every universe has its own strategy. You\'re still discovering yours.' },
  { name:'Dream Planet', base:'#14214f', accent:'#8fa7ff', mode:'blotch', sat:'sphere', satColor:'#fff3c4', r:1.6, orbit:25,
    desc:'Her love of sleeping.', msg:'An entire universe can wait. Chiquita needs her sleep.' },
  { name:'Anime Planet', base:'#1a0508', accent:'#e0102c', mode:'bands', sat:'octa', satColor:'#ff3355', r:1.3, orbit:28,
    desc:'Anime and cosplay. She likes dressing up as Choso from Jujutsu Kaisen.', msg:'' },
  { name:'Chaos Moon', base:'#ffb703', accent:'#8338ec', mode:'dots', sat:'octa', satColor:'#06d6a0', r:0.9, orbit:31,
    desc:'Funny stickers, Po from Kung Fu Panda, and laughter like JJAKAKAJAJAJAJJA.', msg:'' },
  { name:'The Unknown', base:'#05060c', accent:'#2a2f4a', mode:'blotch', ghost:true, r:1.3, orbit:34,
    desc:'', msg:'There\'s still so much about you I haven\'t discovered.\nMaybe that\'s the most beautiful part of this universe.', discoveries:true }
];
/* ========================================================== */

const $ = s => document.querySelector(s);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const ss = (a,b,x) => { x = clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth < 768;

function showError(msg){ const e=$('#error'); e.textContent=msg; e.hidden=false; }
try { const t=document.createElement('canvas'); if(!(t.getContext('webgl2')||t.getContext('webgl'))) throw 0; }
catch { showError("Your browser can't show the 3D universe. Try a newer browser."); throw new Error('no webgl'); }

const renderer = new THREE.WebGLRenderer({ canvas:$('#c'), antialias:!mobile });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile?1.5:2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
const SYS = new THREE.Vector3(0,0,-70);   // centre of the solar system

/* ---------- loading ---------- */
const mgr = new THREE.LoadingManager();
mgr.onProgress = (u,l,t) => $('#loading').textContent = Math.round(l/t*100)+'%';
mgr.onLoad = () => setTimeout(()=>$('#loading').classList.add('done'), 300);
mgr.onError = u => showError('Could not load '+u+'. Make sure assets/her-eye.jpg exists and you opened the site with Live Server.');

/* ---------- helpers ---------- */
function glowTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(255,255,255,.35)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
}
const GLOWTEX = glowTexture();
function glowSprite(color,size,opacity=1){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWTEX,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.scale.setScalar(size); return s;
}
function planetTexture(base,accent,mode){
  const c=document.createElement('canvas'); c.width=512; c.height=256; const g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,512,256); g.fillStyle=accent;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  if(mode==='bands'){ for(let i=0;i<14;i++){ g.globalAlpha=rnd(.12,.45); g.fillRect(0,rnd(0,256),512,rnd(4,26)); } }
  else if(mode==='checker'){ g.globalAlpha=.9; for(let y=0;y<8;y++)for(let x=0;x<16;x++) if((x+y)%2) g.fillRect(x*32,y*32,32,32); }
  else if(mode==='dots'){ g.globalAlpha=.8; for(let i=0;i<260;i++){ g.beginPath(); g.ellipse(rnd(0,512),rnd(0,256),rnd(1.5,4),rnd(2,6),0,0,7); g.fill(); } }
  else { for(let i=0;i<40;i++){ g.globalAlpha=rnd(.05,.22); g.beginPath(); g.ellipse(rnd(0,512),rnd(0,256),rnd(20,80),rnd(8,30),rnd(0,3),0,7); g.fill(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
const SATGEO = { sphere:()=>new THREE.SphereGeometry(.22,16,12), box:()=>new THREE.BoxGeometry(.32,.32,.32),
  cone:()=>new THREE.ConeGeometry(.2,.45,12), torus:()=>new THREE.TorusGeometry(.2,.06,8,20), octa:()=>new THREE.OctahedronGeometry(.28) };

/* ---------- sky: nebula dome + stars + dust ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(600,32,16), new THREE.ShaderMaterial({
  side:THREE.BackSide, depthWrite:false, uniforms:{uTime:{value:0}, uC:{value:new THREE.Color(GLOW)}},
  vertexShader:`varying vec3 vD; void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime; uniform vec3 uC; varying vec3 vD;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
   return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
              mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  void main(){ vec3 p=vD*2.2+uTime*.004; float f=fbm(p+fbm(p));
   vec3 col=mix(vec3(.008,.01,.03),vec3(.07,.035,.17),smoothstep(.3,.8,f));
   col=mix(col,vec3(.02,.07,.16),smoothstep(.5,.9,fbm(p*1.7+5.)));
   col+=uC*.14*pow(fbm(p*2.5+9.),3.);
   gl_FragColor=vec4(col,1.); }`}));
sky.renderOrder=-10; scene.add(sky);

function makeStars(count){
  const pos=new Float32Array(count*3), col=new Float32Array(count*3), c=new THREE.Color();
  for(let i=0;i<count;i++){
    const r=40+Math.random()*420, th=Math.random()*6.283, ph=Math.acos(2*Math.random()-1);
    pos.set([r*Math.sin(ph)*Math.cos(th), r*Math.sin(ph)*Math.sin(th), -30+r*Math.cos(ph)], i*3);
    c.setHSL(Math.random()<.2?0.08:0.6, .5, .7+Math.random()*.3); col.set([c.r,c.g,c.b], i*3);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3));
  return new THREE.Points(g,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.9,depthWrite:false}));
}
const stars = makeStars(mobile?1500:4000); scene.add(stars);

const dustN = mobile?60:150, dustPos=new Float32Array(dustN*3);
for(let i=0;i<dustN;i++) dustPos.set([(Math.random()-.5)*20,(Math.random()-.5)*10,(Math.random()-.5)*14],i*3);
const dustGeo=new THREE.BufferGeometry(); dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:GLOW,size:.05,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(dust);

/* ---------- the eye ---------- */
let EW=8, EH=4, eyeGroup=new THREE.Group(), eyeMat, glowMesh;
scene.add(eyeGroup);
new THREE.TextureLoader(mgr).load('assets/her-eye.jpg', tex=>{
  tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  EH = EW/(tex.image.width/tex.image.height);
  eyeMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false,
    uniforms:{uTex:{value:tex},uTime:{value:0},uHole:{value:0},uPupil:{value:new THREE.Vector2(EYE.pupilU,EYE.pupilV)},uSize:{value:new THREE.Vector2(EW,EH)}},
    vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D uTex; uniform float uTime,uHole; uniform vec2 uPupil,uSize; varying vec2 vUv;
    void main(){ vec4 c=texture2D(uTex,vUv);
     float edge=1.-smoothstep(.72,1.,length((vUv-.5)*2.));
     float d=length((vUv-uPupil)*uSize);
     float hole=smoothstep(uHole,uHole+.25,d);
     gl_FragColor=vec4(c.rgb*(.97+.03*sin(uTime*.8)),edge*hole);
     #include <colorspace_fragment>
    }`});
  eyeGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(EW,EH),eyeMat));
  glowMesh=glowSprite(GLOW,EW*1.9,.45); glowMesh.position.z=-.3; eyeGroup.add(glowMesh);
});
const pupilWorld=()=>new THREE.Vector2((EYE.pupilU-.5)*EW,(EYE.pupilV-.5)*EH);

/* ---------- the solar system ---------- */
const sysGroup=new THREE.Group(); sysGroup.position.copy(SYS); scene.add(sysGroup);
const sun=new THREE.Mesh(new THREE.SphereGeometry(2.2,32,24),new THREE.MeshBasicMaterial({color:'#ffd48a'}));
sun.add(glowSprite(GLOW,18,.9)); sysGroup.add(sun);
scene.add(new THREE.AmbientLight('#8090c0',.5));
const sunLight=new THREE.PointLight('#ffd9a0',900,0,2); sunLight.position.copy(SYS); scene.add(sunLight);

const pickables=[], labels=$('#labels');
const atmoMat=color=>new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{c:{value:new THREE.Color(color)}},
  vertexShader:`varying vec3 n,v; void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform vec3 c; varying vec3 n,v; void main(){float f=pow(.75-dot(-n,v)*.75,2.5);gl_FragColor=vec4(c,1.)*clamp(f*2.,0.,1.);}`});

PLANETS.forEach((d,i)=>{
  const g=new THREE.Group(); sysGroup.add(g);
  const mat=d.ghost?new THREE.MeshStandardMaterial({color:'#0a0c18',wireframe:true,emissive:'#2a2f4a',emissiveIntensity:.6})
    :new THREE.MeshStandardMaterial({map:planetTexture(d.base,d.accent,d.mode),roughness:.85,emissive:d.accent,emissiveIntensity:.06});
  const m=new THREE.Mesh(new THREE.SphereGeometry(d.r,mobile?32:48,mobile?24:36),mat); m.userData.i=i; g.add(m); pickables.push(m);
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(d.r*1.18,32,24),atmoMat(d.accent)); g.add(atmo);
  if(d.ring){ const rg=new THREE.Mesh(new THREE.RingGeometry(d.r*1.5,d.r*2.1,64),new THREE.MeshBasicMaterial({color:d.accent,transparent:true,opacity:.35,side:THREE.DoubleSide})); rg.rotation.x=1.2; g.add(rg); }
  d.sats=[];
  if(d.sat){ for(let k=0;k<3;k++){ const s=new THREE.Mesh(SATGEO[d.sat](),new THREE.MeshStandardMaterial({color:d.satColor,emissive:d.satColor,emissiveIntensity:.35,roughness:.5})); g.add(s); d.sats.push({s,a:k*2.1,r:d.r*(1.7+k*.35),sp:.5+k*.2}); } }
  d.group=g; d.mesh=m; d.angle=i*2.4; d.speed=.35/Math.sqrt(d.orbit); d.scaleT=1;
  const lab=document.createElement('span'); lab.textContent=d.name; labels.appendChild(lab); d.label=lab;
  const o=new THREE.Mesh(new THREE.RingGeometry(d.orbit-.03,d.orbit+.03,128),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.05,side:THREE.DoubleSide}));
  o.rotation.x=Math.PI/2; sysGroup.add(o);
});

/* final destination: a far, quiet star */
const FINAL_POS=new THREE.Vector3(34,18,-52).add(SYS);
const finalStar=glowSprite('#ffe6b0',3.2,1); finalStar.position.copy(FINAL_POS); scene.add(finalStar);
const finalCore=new THREE.Mesh(new THREE.SphereGeometry(.18,12,8),new THREE.MeshBasicMaterial({color:'#fff6dc'})); finalCore.position.copy(FINAL_POS); scene.add(finalCore);

/* ---------- camera path ---------- */
let z0=9, endOff=new THREE.Vector3(0,12,36);
function onResize(){
  const w=innerWidth,h=innerHeight,a=w/h; renderer.setSize(w,h,false); camera.aspect=a; camera.updateProjectionMatrix();
  z0=9/Math.min(1,a/1.25); endOff.set(0,12,clamp(36/Math.min(1,a/1.3),36,90));
}
addEventListener('resize',onResize); addEventListener('orientationchange',()=>setTimeout(onResize,200)); onResize();

const _p=new THREE.Vector3(), _l=new THREE.Vector3();
function journey(p,pos,look){
  const a=ss(0,.58,p), b=ss(.6,1,p), pw=pupilWorld();
  const x=lerp(0,pw.x,a), y=lerp(0,pw.y,a), zA=lerp(z0,.9,a);
  const end=_p.copy(SYS).add(endOff);
  pos.set(lerp(x,end.x,b),lerp(y,end.y,b),lerp(zA,end.z,b));
  look.set(x,y,zA-10).lerp(SYS,b);
}

/* ---------- state & input ---------- */
let prog=0, selected=-1, finalMode=false, t=0;
const pointer=new THREE.Vector2(); const ray=new THREE.Raycaster(); let hovered=-1;
const scrollP=()=>clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1);
addEventListener('pointermove',e=>{ pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1); });
const exploring=()=>prog>.97;

function pick(e){
  if(!exploring()||selected>=0||finalMode) return;
  pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1); ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObjects(pickables)[0]; if(hit){ select(hit.object.userData.i); return; }
  const fs=camera.position.distanceTo(FINAL_POS); const sp=FINAL_POS.clone().project(camera);
  if(sp.z<1 && Math.hypot((sp.x-pointer.x)*innerWidth,(sp.y-pointer.y)*innerHeight)<40) openFinal();
}
$('#c').addEventListener('click',pick);
$('#c').addEventListener('pointermove',e=>{
  if(!exploring()||selected>=0||finalMode){ $('#c').style.cursor=''; return; }
  ray.setFromCamera(pointer,camera); const h=ray.intersectObjects(pickables)[0]; hovered=h?h.object.userData.i:-1;
  $('#c').style.cursor=hovered>=0?'pointer':'';
});

function select(i){
  selected=i; const d=PLANETS[i], p=$('#panel');
  p.querySelector('h2').textContent=d.name; p.querySelector('.desc').textContent=d.desc;
  p.querySelector('.msg').innerHTML=d.msg.split('\n').join('<br>');
  const ul=p.querySelector('.disc'); ul.innerHTML='';
  if(d.discoveries) DISCOVERIES.forEach(x=>{ const li=document.createElement('li'); li.textContent=x; ul.appendChild(li); });
  p.classList.add('show');
}
function back(){ selected=-1; finalMode=false; $('#panel').classList.remove('show'); $('#final').classList.remove('show'); }
function openFinal(){
  finalMode=true; const box=$('#finalText'); box.innerHTML='';
  FINAL_MESSAGE.forEach(txt=>{ const p=document.createElement('p'); p.textContent=txt; box.appendChild(p); });
  setTimeout(()=>{ $('#final').classList.add('show'); [...box.children].forEach((p,i)=>setTimeout(()=>p.classList.add('in'),1500+i*3200)); },2200);
}
$('#back').onclick=$('#back2').onclick=back; addEventListener('keydown',e=>{ if(e.key==='Escape') back(); });

/* ---------- main loop ---------- */
const desired=new THREE.Vector3(), look=new THREE.Vector3(), lookS=new THREE.Vector3(0,0,-10), clock=new THREE.Clock(), tmp=new THREE.Vector3();
let first=true;
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05); t+=dt;
  prog+=(scrollP()-prog)*(1-Math.exp(-dt*(reduce?14:4)));

  // camera target
  if(finalMode){ desired.copy(FINAL_POS).add(tmp.set(0,0,9)); look.copy(FINAL_POS); }
  else if(selected>=0){ const d=PLANETS[selected]; d.mesh.getWorldPosition(tmp); desired.copy(tmp).add(new THREE.Vector3(0,d.r*.7,d.r*4.2)); look.copy(tmp); }
  else { journey(prog,desired,look); if(!reduce){ const k=exploring()?3:.6*(1-ss(0,.4,prog)); desired.x+=pointer.x*k*.4; desired.y+=pointer.y*k*.3; } }
  const k=1-Math.exp(-dt*(first?100:3)); first=false;
  camera.position.lerp(desired,k); lookS.lerp(look,k); camera.lookAt(lookS);

  // eye
  const a=ss(0,.58,prog);
  if(eyeMat){ eyeMat.uniforms.uTime.value=t; eyeMat.uniforms.uHole.value=ss(.46,.6,prog)*5; }
  if(glowMesh) glowMesh.material.opacity=.45*(1-ss(.4,.58,prog));
  eyeGroup.visible=prog<.66; dust.visible=prog<.66;
  if(!reduce){ eyeGroup.rotation.y=lerp(eyeGroup.rotation.y,pointer.x*.12*(1-a),.05); eyeGroup.rotation.x=lerp(eyeGroup.rotation.x,-pointer.y*.08*(1-a),.05); eyeGroup.position.y=Math.sin(t*.5)*.08*(1-a); dust.rotation.y=t*.02; }

  // sky follows camera
  sky.position.copy(camera.position); sky.material.uniforms.uTime.value=t;
  finalStar.scale.setScalar(3.2+Math.sin(t*1.5)*.4); sun.rotation.y=t*.1;

  // planets
  PLANETS.forEach((d,i)=>{
    if(i!==selected && !finalMode && !reduce) d.angle+=d.speed*dt;
    d.group.position.set(Math.cos(d.angle)*d.orbit,Math.sin(d.angle*.7+i)*1.2,Math.sin(d.angle)*d.orbit*.8);
    d.mesh.rotation.y+=dt*.15;
    d.sats.forEach(s=>{ s.a+=dt*s.sp; s.s.position.set(Math.cos(s.a)*s.r,Math.sin(s.a*1.3)*.4,Math.sin(s.a)*s.r); s.s.rotation.x+=dt; s.s.rotation.y+=dt*.8; });
    const target=(hovered===i&&selected<0)?1.12:1; d.scaleT+=(target-d.scaleT)*.12; d.group.scale.setScalar(d.scaleT);
    // label
    const show=exploring()&&selected<0&&!finalMode; d.mesh.getWorldPosition(tmp); const sp=tmp.clone().project(camera);
    d.label.style.opacity=show&&sp.z<1?.75:0;
    d.label.style.left=(sp.x*.5+.5)*innerWidth+'px'; d.label.style.top=(-sp.y*.5+.5)*innerHeight+d.r*18+14+'px';
  });

  // UI
  const ui=1-ss(.02,.1,prog); $('#intro').style.opacity=ui; $('#hint').style.opacity=ui*.55;
  $('#flash').style.opacity=Math.exp(-(((prog-.6)/.045)**2))*.55;
  $('#progress b').style.transform=`scaleY(${prog})`;
  renderer.render(scene,camera);
}
frame();
