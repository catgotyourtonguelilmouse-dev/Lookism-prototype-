import * as THREE from 'three';
import './style.css';

// Original placeholder combat sandbox. No official Lookism assets are used.
const $ = id => document.getElementById(id);
const canvas = $('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb2c5);
scene.fog = new THREE.Fog(0x9eb2c5, 28, 100);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 150);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0xe5efff, 0x50545b, 2));
const sun = new THREE.DirectionalLight(0xffe4c2, 2.2);
sun.position.set(-15, 28, 18); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat = (color, roughness=.85) => new THREE.MeshStandardMaterial({ color, roughness });
const M = { ground:mat(0x737b78), road:mat(0x343b45), concrete:mat(0x92999b), dark:mat(0x202633), glass:mat(0x718c9c,.3), skin:mat(0xd6a17f), player:mat(0x263247), pants:mat(0x202630), enemy:mat(0x873e4b), enemy2:mat(0x496779), hair:mat(0x151820), shoe:mat(0x10141b), yellow:mat(0xe4bd6a) };
const cube = new THREE.BoxGeometry(1,1,1), ball = new THREE.SphereGeometry(1,12,10), cyl = new THREE.CylinderGeometry(.5,.5,1,10);
function block(parent, material, x,y,z,sx,sy,sz) { const o=new THREE.Mesh(cube,material); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o; }
function building(x,z,w,d,h,color) { const g=new THREE.Group(); g.position.set(x,0,z); block(g,mat(color),0,h/2,0,w,h,d); block(g,M.dark,0,h+.12,0,w+.2,.24,d+.2); for(let y=1.5;y<h-1;y+=2.6){ for(let s=-1;s<=1;s++) block(g,M.glass,s*w*.28,y,d/2+.02,w*.17,1,.04); } scene.add(g); }
const floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120),M.ground); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
block(scene,M.road,0,.02,0,15,.04,100); block(scene,M.road,0,.02,0,100,.04,13);
for(let z=-44;z<50;z+=8) block(scene,M.yellow,0,.05,z,.12,.025,3.2);
[[ -24,-20,12,12,12,0x7c858c],[23,-23,13,11,17,0x8b7773],[-25,23,12,13,15,0x687b86],[24,23,14,12,11,0x858078],[-39,-5,8,10,8,0x747b83],[39,7,9,12,13,0x8d7c70]].forEach(a=>building(...a));
// Training court, bags and lamps.
block(scene,M.concrete,0,.08,-13,18,.16,12); block(scene,M.dark,0,.18,-13,14,.05,8);
for(let x=-6;x<=6;x+=3){ const p=new THREE.Mesh(cyl,M.dark); p.position.set(x,1,-19); p.scale.set(.22,2,.22); p.castShadow=true; scene.add(p); }
for(const x of [-11,11]){ const p=new THREE.Mesh(cyl,M.dark); p.position.set(x,2.3,-5); p.scale.set(.18,4.6,.18); scene.add(p); block(scene,M.yellow,x,4.65,-5,.7,.12,.22); }

function fighter(x,z,shirt,pants=M.pants){
 const root=new THREE.Group(); root.position.set(x,0,z); const torso=new THREE.Group(); root.add(torso);
 block(torso,shirt,0,1.45,0,.76,.88,.42); block(torso,pants,0,.88,0,.66,.32,.38);
 const head=new THREE.Mesh(ball,M.skin); head.position.set(0,2.12,0); head.scale.set(.26,.33,.25); head.castShadow=true; torso.add(head);
 const hair=new THREE.Mesh(ball,M.hair); hair.position.set(0,2.36,-.02); hair.scale.set(.28,.16,.27); torso.add(hair);
 const limbs={};
 for(const s of [-1,1]){
  const arm=new THREE.Group(); arm.position.set(s*.46,1.73,0); torso.add(arm);
  const a=new THREE.Mesh(cyl,M.skin); a.position.y=-.32; a.scale.set(.25,.68,.25); a.castShadow=true; arm.add(a);
  const hand=new THREE.Mesh(ball,M.skin); hand.position.set(0,-.69,.02); hand.scale.set(.14,.13,.14); arm.add(hand);
  const leg=new THREE.Group(); leg.position.set(s*.2,.8,0); torso.add(leg);
  const l=new THREE.Mesh(cyl,pants); l.position.y=-.35; l.scale.set(.3,.75,.3); l.castShadow=true; leg.add(l);
  block(leg,M.shoe,0,-.75,.1,.28,.15,.4);
  limbs[s<0?'la':'ra']=arm; limbs[s<0?'ll':'rl']=leg;
 }
 root.userData={torso,limbs,phase:0}; scene.add(root); return root;
}
const player=fighter(0,5,M.player); const enemies=[
 {mesh:fighter(-4,-5,M.enemy),hp:100,alive:true,cd:1.1,name:'STREET FIGHTER'},
 {mesh:fighter(4,-8,M.enemy2),hp:100,alive:true,cd:2,name:'ROOKIE BRAWLER'}
];
const keys=new Set(); const state={health:100,stamina:100,defeated:0,yaw:0,pitch:.16,attack:0,attackCd:0,dodge:0,invuln:0,jumpY:0,jumpV:0,block:false,paused:false};
let stick={x:0,y:0}, dragging=false,lastX=0,lastY=0;
function toast(t){const el=$('toast');if(!el)return;el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1300);}
function dist(a,b){return Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);}
function meter(id,text,v){const e=$(id);if(e)e.style.width=`${Math.max(0,v)}%`;const t=$(text);if(t)t.textContent=`${Math.ceil(v)} / 100`;}
function hud(){meter('healthBar','healthText',state.health);meter('staminaBar','staminaText',state.stamina);if($('defeatedText'))$('defeatedText').textContent=state.defeated;const e=enemies.find(q=>q.alive&&dist(player,q.mesh)<15);$('enemyPanel')?.classList.toggle('hidden',!e);if(e){meter('enemyBar','enemyText',e.hp);$('enemyPanel').querySelector('strong').textContent=e.name;}}
function hit(){if(state.attackCd>0||state.stamina<8||state.paused)return;state.attack=.32;state.attackCd=.48;state.stamina-=8;const e=enemies.filter(q=>q.alive&&dist(player,q.mesh)<2.1).sort((a,b)=>dist(player,a.mesh)-dist(player,b.mesh))[0];if(!e){toast('OUT OF RANGE');return;}const f=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));const d=e.mesh.position.clone().sub(player.position).normalize();if(d.dot(f)<.1){toast('FACE YOUR OPPONENT');return;}e.hp=Math.max(0,e.hp-22);e.mesh.position.addScaledVector(f,.4);toast('HIT! 22 DAMAGE');if(e.hp===0){e.alive=false;e.mesh.visible=false;state.defeated++;toast(e.name+' DEFEATED');if(state.defeated===2)toast('TRAINING COMPLETE!');}}
function dodge(){if(state.stamina<18||state.dodge>0)return;state.stamina-=18;state.dodge=.28;state.invuln=.32;}
function jump(){if(state.jumpY>0||state.stamina<7)return;state.stamina-=7;state.jumpV=5.6;}
function action(name,on=true){if(name==='attack'&&on)hit();if(name==='dodge'&&on)dodge();if(name==='jump'&&on)jump();if(name==='block')state.block=on;}
document.querySelectorAll('[data-action]').forEach(b=>{const a=b.dataset.action;b.addEventListener('pointerdown',e=>{e.preventDefault();action(a,true)});b.addEventListener('pointerup',()=>action(a,false));b.addEventListener('pointercancel',()=>action(a,false));});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if(k===' ')e.preventDefault();if(k==='j'||k==='f')hit();if(k==='l'||k==='e')dodge();if(k===' '&&!e.repeat)jump();if(k==='k')state.block=true;});
window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key.toLowerCase()==='k')state.block=false;});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;state.yaw-=(e.clientX-lastX)*.005;state.pitch=THREE.MathUtils.clamp(state.pitch+(e.clientY-lastY)*.003,-.1,.7);lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
let touchLook=null;canvas.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.touches[0].clientY<innerHeight-150)touchLook={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
canvas.addEventListener('touchmove',e=>{if(!touchLook||e.touches.length!==1)return;const t=e.touches[0];state.yaw-=(t.clientX-touchLook.x)*.006;state.pitch=THREE.MathUtils.clamp(state.pitch+(t.clientY-touchLook.y)*.003,-.1,.7);touchLook={x:t.clientX,y:t.clientY};},{passive:true});canvas.addEventListener('touchend',()=>touchLook=null,{passive:true});
const zone=$('stickZone'), knob=$('stick');let stickId=null;
function stickMove(e){if(stickId!==e.pointerId)return;const r=zone.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy)||1,s=Math.min(1,max/len);stick.x=dx*s/max;stick.y=dy*s/max;knob.style.transform=`translate(${stick.x*max}px,${stick.y*max}px)`;}
if(zone){zone.addEventListener('pointerdown',e=>{stickId=e.pointerId;zone.setPointerCapture(e.pointerId);stickMove(e);});zone.addEventListener('pointermove',stickMove);const end=()=>{stickId=null;stick.x=stick.y=0;knob.style.transform='';};zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);}
function setQuality(){const q=$('quality')?.value||'medium';renderer.setPixelRatio(Math.min(devicePixelRatio||1,q==='low'?1:q==='high'?1.7:1.35));renderer.shadowMap.enabled=q!=='low'&&($('shadows')?.checked??true);sun.castShadow=renderer.shadowMap.enabled;renderer.setSize(innerWidth,innerHeight);}
function pause(){state.paused=true;$('settings')?.classList.remove('hidden');}function resume(){state.paused=false;$('settings')?.classList.add('hidden');}
$('settingsBtn')?.addEventListener('click',pause);$('closeSettings')?.addEventListener('click',resume);$('resume')?.addEventListener('click',resume);$('quality')?.addEventListener('change',setQuality);$('shadows')?.addEventListener('change',setQuality);
const clock=new THREE.Clock(),target=new THREE.Vector3(),desired=new THREE.Vector3();let frames=0,fpsTime=0;
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);if(!state.paused){
 const kx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),kz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let x=kx||stick.x,z=kz||stick.y;const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
 const moving=len>.08,sprint=(keys.has('shift')||keys.has('shiftleft'))&&moving&&state.stamina>1,speed=sprint?7:4.2;const fwd=new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)),side=new THREE.Vector3(Math.cos(state.yaw),0,-Math.sin(state.yaw));const dir=side.multiplyScalar(x).addScaledVector(fwd,-z);
 if(moving){dir.normalize();player.position.addScaledVector(dir,speed*(state.dodge>0?2.4:1)*dt);player.rotation.y=Math.atan2(dir.x,dir.z);player.userData.phase+=dt*(sprint?13:8);}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-17,17);player.position.z=THREE.MathUtils.clamp(player.position.z,-18,18);
 if(sprint)state.stamina=Math.max(0,state.stamina-16*dt);else if(!state.block&&state.attack<=0)state.stamina=Math.min(100,state.stamina+12*dt);
 state.attack=Math.max(0,state.attack-dt);state.attackCd=Math.max(0,state.attackCd-dt);state.dodge=Math.max(0,state.dodge-dt);state.invuln=Math.max(0,state.invuln-dt);
 state.jumpV-=14*dt;state.jumpY=Math.max(0,state.jumpY+state.jumpV*dt);if(state.jumpY===0)state.jumpV=0;player.position.y=state.jumpY;
 const L=player.userData.limbs,p=player.userData.phase;L.ll.rotation.x=moving?Math.sin(p)*.5:0;L.rl.rotation.x=moving?-Math.sin(p)*.5:0;L.la.rotation.x=moving?-Math.sin(p)*.3:0;L.ra.rotation.x=state.attack>0?-2:moving?Math.sin(p)*.3:0;if(state.block){L.la.rotation.x=-1.25;L.ra.rotation.x=-1.25;}
 for(const e of enemies){if(!e.alive)continue;e.cd-=dt;const d=dist(player,e.mesh),to=player.position.clone().sub(e.mesh.position);to.y=0;if(d>1.5){to.normalize();e.mesh.position.addScaledVector(to,(d>7?2.4:1.55)*dt);e.mesh.rotation.y=Math.atan2(to.x,to.z);e.mesh.userData.phase+=dt*8;const el=e.mesh.userData.limbs,ph=e.mesh.userData.phase;el.ll.rotation.x=Math.sin(ph)*.42;el.rl.rotation.x=-Math.sin(ph)*.42;}else{e.mesh.rotation.y=Math.atan2(to.x,to.z);if(e.cd<=0){e.cd=1.45+Math.random()*.5;if(state.invuln<=0){if(state.block&&state.stamina>=5){state.stamina-=5;toast('BLOCKED');}else{state.health=Math.max(0,state.health-9);toast('YOU TOOK 9 DAMAGE');if(state.health===0){state.health=100;state.stamina=60;player.position.set(0,0,5);toast('RECOVERED AT TRAINING AREA');}}}}}e.mesh.position.x=THREE.MathUtils.clamp(e.mesh.position.x,-18,18);e.mesh.position.z=THREE.MathUtils.clamp(e.mesh.position.z,-19,19);}
 target.set(player.position.x,1.45+state.jumpY,player.position.z);const h=Math.cos(state.pitch)*6.8;desired.set(player.position.x+Math.sin(state.yaw)*h,target.y+1.5+Math.sin(state.pitch)*6.8,player.position.z+Math.cos(state.yaw)*h);camera.position.lerp(desired,1-Math.exp(-7*dt));camera.lookAt(target);hud();
 }
 frames++;fpsTime+=dt;if(fpsTime>.5){if($('fps'))$('fps').textContent=`${Math.round(frames/fpsTime)} FPS`;frames=0;fpsTime=0;}renderer.render(scene,camera);}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();setQuality();});window.addEventListener('blur',()=>{keys.clear();state.block=false;dragging=false;});document.addEventListener('contextmenu',e=>e.preventDefault());
setQuality();hud();frame();setTimeout(()=>$('loading')?.classList.add('done'),700);toast('TRAINING DISTRICT READY');
