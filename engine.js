// URBAN LIFE 3D — COSTA AURORA
// GRAPHICS ENGINE V7
// Three.js r160

(function(U){

"use strict";

const T=THREE;

const profiles=[
{
name:"Baixo",
scale:0.72,
shadow:0,
distance:115,
detail:0,
anisotropy:1
},
{
name:"Médio",
scale:1,
shadow:1024,
distance:175,
detail:1,
anisotropy:2
},
{
name:"Alto",
scale:1.3,
shadow:1536,
distance:235,
detail:2,
anisotropy:4
},
{
name:"Extremo",
scale:1.65,
shadow:2048,
distance:320,
detail:3,
anisotropy:8
}
];

let scene,camera,renderer;
let sun,ambient,sky;
let current=1;
let frames=0;
let elapsed=0;

function detect(){

const ram=navigator.deviceMemory||4;
const cores=navigator.hardwareConcurrency||4;

if(ram<=3||cores<=4)return 0;
if(ram>=8&&cores>=8)return 2;

return 1;
}

function createSky(){

const canvas=document.createElement("canvas");

canvas.width=1024;
canvas.height=512;

const c=canvas.getContext("2d");

const gradient=c.createLinearGradient(
0,0,0,512
);

gradient.addColorStop(0,"#387fbc");
gradient.addColorStop(.25,"#80bde5");
gradient.addColorStop(.46,"#d0e1e9");
gradient.addColorStop(.52,"#eee2ce");
gradient.addColorStop(1,"#a39883");

c.fillStyle=gradient;
c.fillRect(0,0,1024,512);

let seed=7612;

function random(){
seed=(Math.imul(seed,1664525)+1013904223)>>>0;
return seed/4294967296;
}

for(let i=0;i<38;i++){

const x=random()*1024;
const y=75+random()*135;
const size=12+random()*38;

for(let j=0;j<12;j++){

const px=x+(random()-.5)*size*3;
const py=y+(random()-.5)*size*.6;

const r=size*(.25+random()*.5);

const cloud=c.createRadialGradient(
px,py,0,px,py,r
);

cloud.addColorStop(0,"rgba(255,255,255,.17)");
cloud.addColorStop(1,"rgba(255,255,255,0)");

c.fillStyle=cloud;
c.fillRect(px-r,py-r,r*2,r*2);
}
}

const glow=c.createRadialGradient(
603,116,2,603,116,90
);

glow.addColorStop(0,"#fffbea");
glow.addColorStop(.12,"#fff9dc");
glow.addColorStop(.35,"#fff0bb55");
glow.addColorStop(1,"#ffffff00");

c.fillStyle=glow;
c.fillRect(510,20,190,190);

const texture=new T.CanvasTexture(canvas);

texture.mapping=T.EquirectangularReflectionMapping;
texture.colorSpace=T.SRGBColorSpace;

return texture;
}

function resize(){

if(!renderer||!camera)return;

const w=window.innerWidth;
const h=window.innerHeight;

if(!w||!h)return;

camera.aspect=w/h;
camera.updateProjectionMatrix();

const p=profiles[current];

const limit=renderer.capabilities.maxTextureSize;

const ratio=Math.min(
window.devicePixelRatio||1,
p.scale,
limit/Math.max(w,h)
);

renderer.setPixelRatio(ratio);
renderer.setSize(w,h);
}

function quality(index){

index=Number(index);

if(!Number.isInteger(index)||
index<0||index>3)return;

current=index;

const p=profiles[index];

U.graphics=p;
U.qualityIndex=index;

camera.far=p.distance;
camera.updateProjectionMatrix();

scene.fog.near=p.distance*.28;
scene.fog.far=p.distance*.94;

renderer.shadowMap.enabled=p.shadow>0;

renderer.shadowMap.type=
index>=2?
T.PCFSoftShadowMap:
T.PCFShadowMap;

sun.castShadow=p.shadow>0;

if(sun.shadow.map){

sun.shadow.map.dispose();
sun.shadow.map=null;
}

if(p.shadow){

const size=Math.min(
p.shadow,
renderer.capabilities.maxTextureSize
);

sun.shadow.mapSize.set(size,size);

sun.shadow.needsUpdate=true;
}

scene.environment=index===0?null:sky;

scene.traverse(obj=>{

if(obj.userData.minDetail!==undefined){

obj.visible=
obj.userData.minDetail<=p.detail;
}

if(!obj.material)return;

const materials=Array.isArray(obj.material)?
obj.material:[obj.material];

for(const mat of materials){

if(mat.map){

mat.map.anisotropy=Math.min(
p.anisotropy,
renderer.capabilities.getMaxAnisotropy()
);

mat.map.needsUpdate=true;
}

mat.needsUpdate=true;
}
});

try{

localStorage.setItem(
"urbanGraphicsV7",
String(index)
);

}catch(e){}

resize();

if(typeof U.onQualityChange==="function"){
U.onQualityChange(p);
}
}

function init(){

if(renderer)return;

scene=new T.Scene();

scene.fog=new T.Fog(
0xc9d9e3,
50,
170
);

camera=new T.PerspectiveCamera(
64,
innerWidth/innerHeight,
.1,
235
);

camera.position.set(3,3.6,13);
camera.lookAt(3,1.4,8);

let initial=detect();

try{

const saved=localStorage.getItem(
"urbanGraphicsV7"
);

if(saved!==null&&/^[0-3]$/.test(saved)){
initial=Number(saved);
}

}catch(e){}

renderer=new T.WebGLRenderer({

antialias:initial>0,
alpha:false,
powerPreference:"high-performance",
preserveDrawingBuffer:false

});

renderer.outputColorSpace=T.SRGBColorSpace;

renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;

renderer.domElement.id="gameCanvas";

Object.assign(renderer.domElement.style,{
position:"fixed",
inset:"0",
zIndex:"0",
width:"100%",
height:"100%",
touchAction:"none"
});

document.body.prepend(renderer.domElement);

sky=createSky();

scene.background=sky;

ambient=new T.HemisphereLight(
0xe4f1ff,
0xbca58c,
1.55
);

scene.add(ambient);

sun=new T.DirectionalLight(
0xffecd0,
3.12
);

sun.position.set(48,65,30);

sun.shadow.camera.left=-38;
sun.shadow.camera.right=38;
sun.shadow.camera.top=38;
sun.shadow.camera.bottom=-38;
sun.shadow.camera.near=1;
sun.shadow.camera.far=210;

sun.shadow.camera.updateProjectionMatrix();

sun.shadow.bias=-.0003;
sun.shadow.normalBias=.045;
sun.shadow.radius=2;

scene.add(sun);
scene.add(sun.target);

U.scene=scene;
U.camera=camera;
U.renderer=renderer;
U.sun=sun;
U.ambient=ambient;
U.sky=sky;

U.stats={
fps:0,
ms:0,
calls:0,
triangles:0,
geometries:0,
textures:0
};

quality(initial);

window.addEventListener(
"resize",resize
);

renderer.domElement.addEventListener(
"webglcontextlost",event=>{

event.preventDefault();

U.contextLost=true;

const warning=document.createElement("div");

warning.id="graphicsWarning";

warning.style.cssText=
"position:fixed;inset:0;z-index:500;"+
"display:grid;place-items:center;"+
"background:#091421;color:white;"+
"text-align:center;font:16px Arial;"+
"padding:20px";

warning.textContent=
"Recuperando o sistema gráfico...";

document.body.appendChild(warning);
});

renderer.domElement.addEventListener(
"webglcontextrestored",()=>{

U.contextLost=false;

document.getElementById(
"graphicsWarning"
)?.remove();

quality(current);
});

renderer.render(scene,camera);
}

function update(target,dt){

if(!renderer||U.contextLost)return;

if(target){

const p=target.position||target;

const x=Math.round(p.x*2)/2;
const z=Math.round(p.z*2)/2;

sun.position.set(
x+48,
65,
z+30
);

sun.target.position.set(x,0,z);
sun.target.updateMatrixWorld();
}

renderer.render(scene,camera);

if(dt>0&&Number.isFinite(dt)){

frames++;
elapsed+=dt;

if(elapsed>=1){

U.stats.fps=Math.round(frames/elapsed);

U.stats.ms=Number(
(elapsed*1000/frames).toFixed(1)
);

U.stats.calls=renderer.info.render.calls;

U.stats.triangles=
renderer.info.render.triangles;

U.stats.geometries=
renderer.info.memory.geometries;

U.stats.textures=
renderer.info.memory.textures;

frames=0;
elapsed=0;
}
}
}

function material(
color,
roughness=.75,
metalness=0
){

return new T.MeshStandardMaterial({

color,
roughness,
metalness

});
}

function texture(size,draw){

const canvas=document.createElement("canvas");

canvas.width=size;
canvas.height=size;

const ctx=canvas.getContext("2d");

draw(ctx,size);

const map=new T.CanvasTexture(canvas);

map.colorSpace=T.SRGBColorSpace;
map.wrapS=T.RepeatWrapping;
map.wrapT=T.RepeatWrapping;

if(renderer){

map.anisotropy=Math.min(
profiles[current].anisotropy,
renderer.capabilities.getMaxAnisotropy()
);
}

return map;
}

function box(
w,h,d,mat,x,y,z,
parent=scene
){

const object=new T.Mesh(
new T.BoxGeometry(w,h,d),
mat
);

object.position.set(x,y,z);

object.castShadow=true;
object.receiveShadow=true;

parent.add(object);

return object;
}

U.engine={
init,
update,
resize,
quality,
profiles,
material,
texture,
box
};

U.modules.engine=true;

console.log(
"Urban Life 3D | Engine V7 carregado"
);

})(window.Urban);
