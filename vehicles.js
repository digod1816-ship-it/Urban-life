// URBAN LIFE 3D V7
// COSTA AURORA — VEHICLE SYSTEM

(function(U){
"use strict";

const T=THREE;
const PI=Math.PI;
const TAU=PI*2;

let scene;
let initialized=false;

const cars=[];

const cube=new T.BoxGeometry(1,1,1);
const sphere=new T.SphereGeometry(1,16,10);
const cylinder=new T.CylinderGeometry(1,1,1,16);

const up=new T.Vector3(0,1,0);

const materials={};

let bodyGeometry;
let cabinGeometry;
let roofGeometry;
let wheelTemplate;
let contactMap;

const models=[
{
name:"Vértice GT",
color:0xbd1824,
x:0,z:5,
maxSpeed:42,
acceleration:17,
plate:"CA 4827"
},
{
name:"Atlântico RS",
color:0x205792,
x:40,z:12,
maxSpeed:36,
acceleration:15,
plate:"CA 2059"
},
{
name:"Tempest XR",
color:0xe1a324,
x:-40,z:-18,
maxSpeed:48,
acceleration:19,
plate:"CA 7134"
},
{
name:"Aurora LX",
color:0xdedfdc,
x:80,z:4,
maxSpeed:32,
acceleration:13,
plate:"CA 3491"
},
{
name:"Eclipse S",
color:0x643a80,
x:-80,z:15,
maxSpeed:44,
acceleration:18,
plate:"CA 8062"
}
];

// MATERIAIS

function standard(color,roughness,metalness){

return new T.MeshStandardMaterial({
color,
roughness,
metalness
});
}

function setupMaterials(){

materials.rubber=standard(
0x17191c,.94,.01
);

materials.trim=standard(
0x202328,.65,.12
);

materials.black=standard(
0x101215,.72,.08
);

materials.chrome=standard(
0xb8bfc4,.245,.82
);

materials.rim=standard(
0x949da5,.32,.74
);

materials.brake=standard(
0x777c80,.48,.63
);

materials.caliper=standard(
0xad2721,.48,.28
);

materials.glass=new T.MeshStandardMaterial({
color:0x263c4b,
roughness:.16,
metalness:.34,
envMapIntensity:1.15,
side:T.DoubleSide
});

materials.mirror=new T.MeshStandardMaterial({
color:0xb2c6d0,
metalness:.85,
roughness:.12
});

materials.headlamp=new T.MeshStandardMaterial({
color:0xdce7e9,
emissive:0xbaccdd,
emissiveIntensity:.38,
metalness:.22,
roughness:.21
});

materials.whiteLed=new T.MeshStandardMaterial({
color:0xf5f8fa,
emissive:0xe2efff,
emissiveIntensity:1.25,
roughness:.2
});

materials.orange=new T.MeshStandardMaterial({
color:0xff9d28,
emissive:0xe28118,
emissiveIntensity:.42,
roughness:.4
});

materials.red=standard(
0x791218,.32,.16
);

materials.seam=standard(
0x25272b,.78,.02
);

materials.grille=standard(
0x15191d,.68,.22
);
}

// UTILITÁRIOS

function mesh(parent,geo,mat,x=0,y=0,z=0){

const obj=new T.Mesh(geo,mat);

obj.position.set(x,y,z);

obj.castShadow=true;
obj.receiveShadow=true;

parent.add(obj);

return obj;
}

function box(parent,w,h,d,mat,x,y,z){

const obj=mesh(
parent,cube,mat,x,y,z
);

obj.scale.set(w,h,d);

return obj;
}

function oval(parent,w,h,d,mat,x,y,z){

const obj=mesh(
parent,sphere,mat,x,y,z
);

obj.scale.set(w,h,d);

return obj;
}

function rod(parent,a,b,r,mat){

const start=new T.Vector3(...a);
const end=new T.Vector3(...b);

const direction=end.clone().sub(start);

const length=direction.length();

if(length<.0001)return;

const center=start.clone()
.add(end)
.multiplyScalar(.5);

const obj=mesh(
parent,cylinder,mat,
center.x,center.y,center.z
);

obj.scale.set(r,length,r);

obj.quaternion.setFromUnitVectors(
up,direction.normalize()
);

return obj;
}

// AGRUPAMENTO DE PEÇAS RÍGIDAS

function mergeRigid(parent){

const groups=new Map();

for(const obj of [...parent.children]){

if(!obj.isMesh)continue;

if(Array.isArray(obj.material))continue;

if(obj.material.transparent)continue;

if(obj.userData.noMerge)continue;

const mat=obj.material;

if(!groups.has(mat)){
groups.set(mat,[]);
}

groups.get(mat).push(obj);
}

for(const [mat,list] of groups){

if(list.length<2)continue;

const positions=[];
const normals=[];
const uvs=[];

for(const obj of list){

obj.updateMatrix();

const geo=obj.geometry.index?
obj.geometry.toNonIndexed():
obj.geometry.clone();

geo.applyMatrix4(obj.matrix);

const p=geo.attributes.position;
const n=geo.attributes.normal;
const uv=geo.attributes.uv;

for(let i=0;i<p.count;i++){

positions.push(
p.getX(i),
p.getY(i),
p.getZ(i)
);

if(n){

normals.push(
n.getX(i),
n.getY(i),
n.getZ(i)
);

}else{

normals.push(0,1,0);
}

if(uv){

uvs.push(
uv.getX(i),
uv.getY(i)
);

}else{

uvs.push(0,0);
}
}

geo.dispose();

parent.remove(obj);
}

const merged=new T.BufferGeometry();

merged.setAttribute(
"position",
new T.Float32BufferAttribute(positions,3)
);

merged.setAttribute(
"normal",
new T.Float32BufferAttribute(normals,3)
);

merged.setAttribute(
"uv",
new T.Float32BufferAttribute(uvs,2)
);

merged.computeBoundingSphere();

mesh(parent,merged,mat);
}
}

// CARROCERIA PARAMÉTRICA

function loft(sections,arches=false){

const positions=[];
const indices=[];

let ringSize=0;

for(const section of sections){

const [z,w,bottom,shoulder,top,roof]=section;

let arch=bottom;

if(arches){

const d=Math.min(
Math.abs(z+1.365),
Math.abs(z-1.365)
);

if(d<.505){

arch=Math.max(
bottom,
.41+Math.sqrt(.505*.505-d*d)
);
}
}

const mid=Math.max(
arch,
shoulder-.13
);

const ring=[
[0,bottom],
[w*.76,bottom],
[w*.91,arch],
[w*.98,mid],
[w,Math.max(shoulder,arch+.025)],
[w*.965,Math.max(top-.095,arch+.035)],
[roof,top-.032],
[roof*.62,top],
[0,top+.018],
[-roof*.62,top],
[-roof,top-.032],
[-w*.965,Math.max(top-.095,arch+.035)],
[-w,Math.max(shoulder,arch+.025)],
[-w*.98,mid],
[-w*.91,arch],
[-w*.76,bottom]
];

ringSize=ring.length;

for(const point of ring){

positions.push(
point[0],point[1],z
);
}
}

for(let i=0;i<sections.length-1;i++){

for(let j=0;j<ringSize;j++){

const a=i*ringSize+j;
const b=i*ringSize+(j+1)%ringSize;

const c=a+ringSize;
const d=b+ringSize;

indices.push(
a,b,c,
b,d,c
);
}
}

for(let j=1;j<ringSize-1;j++){

indices.push(0,j+1,j);

const last=(sections.length-1)*ringSize;

indices.push(
last,last+j,last+j+1
);
}

const geo=new T.BufferGeometry();

geo.setAttribute(
"position",
new T.Float32BufferAttribute(positions,3)
);

geo.setIndex(indices);

geo.computeVertexNormals();
geo.computeBoundingSphere();

return geo;
}

function makeBody(){

bodyGeometry=loft([

// Z, largura, base, cintura, topo, capô

[-2.26,.74,.30,.51,.66,.54],
[-2.20,.88,.255,.62,.74,.66],
[-2.08,.975,.23,.71,.82,.72],
[-1.92,1.015,.23,.79,.91,.75],
[-1.82,1.03,.23,.86,.955,.77],
[-1.69,1.045,.23,.91,.99,.78],
[-1.53,1.055,.23,.935,1.025,.78],
[-1.365,1.06,.23,.94,1.045,.78],
[-1.20,1.05,.23,.925,1.045,.78],
[-1.03,1.035,.23,.90,1.04,.78],
[-.90,1.015,.23,.87,1.035,.78],
[-.83,1.005,.23,.85,1.03,.78],
[-.58,1.0,.23,.84,1.025,.78],
[0,.995,.23,.85,1.035,.78],
[.55,1.015,.23,.87,1.055,.79],
[.84,1.035,.23,.90,1.075,.79],
[.96,1.05,.23,.92,1.09,.79],
[1.12,1.065,.23,.94,1.105,.79],
[1.365,1.075,.23,.955,1.12,.80],
[1.55,1.065,.23,.94,1.115,.80],
[1.72,1.045,.23,.91,1.09,.78],
[1.83,1.025,.23,.89,1.06,.77],
[1.92,1.005,.24,.86,1.035,.76],
[2.08,.96,.26,.80,.98,.72],
[2.19,.89,.29,.76,.94,.67],
[2.23,.85,.32,.71,.91,.64]

],true);

cabinGeometry=loft([

[-1.13,.795,.97,.995,1.015,.705],
[-.99,.81,.98,1.045,1.10,.70],
[-.78,.815,.985,1.115,1.23,.695],
[-.54,.81,.99,1.20,1.375,.685],
[-.32,.80,.995,1.275,1.47,.675],
[-.12,.795,1,1.315,1.505,.665],
[.18,.79,1.005,1.33,1.52,.66],
[.42,.79,1.015,1.315,1.50,.665],
[.65,.795,1.025,1.27,1.445,.68],
[.89,.805,1.035,1.21,1.345,.70],
[1.15,.81,1.04,1.13,1.22,.72],
[1.39,.80,1.045,1.07,1.105,.73],
[1.48,.76,1.04,1.055,1.075,.71]

]);

roofGeometry=loft([

[-.47,.68,1.392,1.409,1.43,.625],
[-.32,.69,1.445,1.465,1.49,.635],
[-.12,.69,1.48,1.50,1.525,.64],
[.18,.685,1.49,1.51,1.54,.635],
[.42,.68,1.47,1.49,1.52,.63],
[.62,.68,1.425,1.445,1.47,.625],
[.75,.67,1.365,1.39,1.415,.615]

]);
}

// SISTEMA DE RODAS

function makeWheel(){

const wheel=new T.Group();

const M=materials;

const tireGeo=new T.TorusGeometry(
.315,.105,12,32
);

const tire=mesh(
wheel,tireGeo,M.rubber
);

const core=mesh(
wheel,cylinder,M.rubber
);

core.rotation.x=PI/2;
core.scale.set(.34,.185,.34);

const rim=mesh(
wheel,cylinder,M.trim
);

rim.rotation.x=PI/2;
rim.scale.set(.287,.196,.287);

const disc=mesh(
wheel,cylinder,M.brake,
0,0,.099
);

disc.rotation.x=PI/2;
disc.scale.set(.235,.012,.235);

const rimRing=new T.TorusGeometry(
.267,.019,8,32
);

mesh(
wheel,rimRing,M.chrome,
0,0,.112
);

for(let i=0;i<5;i++){

const a=i*TAU/5;

const x=Math.cos(a);
const y=Math.sin(a);

rod(
wheel,
[x*.055,y*.055,.116],
[x*.248,y*.248,.116],
.032,M.rim
);

rod(
wheel,
[x*.14,y*.14,.115],
[
Math.cos(a+.19)*.258,
Math.sin(a+.19)*.258,
.115
],
.016,M.chrome
);

oval(
wheel,
.014,.014,.012,
M.chrome,
x*.063,y*.063,.142
);
}

const hub=mesh(
wheel,cylinder,M.rim,
0,0,.125
);

hub.rotation.x=PI/2;
hub.scale.set(.079,.038,.079);

oval(
wheel,
.043,.043,.014,
M.black,0,0,.149
);

mergeRigid(wheel);

return wheel;
}

function installWheel(car,side,end){

const pivot=new T.Group();
const rolling=new T.Group();
const visual=wheelTemplate.clone(true);

pivot.position.set(
side*1.015,
.422,
end*1.365
);

visual.rotation.y=side*PI/2;

rolling.add(visual);
pivot.add(rolling);

car.add(pivot);

// Pinça fixa em relação ao eixo

const caliper=box(
pivot,
.045,.16,.085,
materials.caliper,
side*.093,.055,.175
);

caliper.rotation.x=-.16;

return {
pivot,
rolling,
front:end===-1,
side,
end
};
}

// PLACAS

function plateTexture(text){

return U.engine.texture(256,(c,s)=>{

c.fillStyle="#e6e6dc";
c.fillRect(0,0,s,s);

c.fillStyle="#21558d";
c.fillRect(0,0,s,48);

c.textAlign="center";
c.textBaseline="middle";

c.fillStyle="white";
c.font="bold 20px Arial";
c.fillText("COSTA AURORA",128,25);

c.fillStyle="#19242c";

c.save();
c.translate(128,151);
c.scale(1,2.25);

c.font="bold 54px Arial";
c.fillText(text,0,0,240);

c.restore();

c.strokeStyle="#383c40";
c.lineWidth=5;
c.strokeRect(2,2,252,252);

});
}

function addPlate(car,text){

const plateMat=new T.MeshStandardMaterial({
map:plateTexture(text),
roughness:.48
});

const plateGeo=new T.PlaneGeometry(.62,.175);

const rear=mesh(
car,plateGeo,plateMat,
0,.57,2.247
);

rear.castShadow=false;

const front=mesh(
car,plateGeo,plateMat,
0,.39,-2.285
);

front.rotation.y=PI;
front.castShadow=false;
}

// SOMBRA DE CONTATO

function makeContactMap(){

return U.engine.texture(128,(c,s)=>{

const g=c.createRadialGradient(
64,64,4,64,64,64
);

g.addColorStop(0,"rgba(0,0,0,.78)");
g.addColorStop(.55,"rgba(0,0,0,.6)");
g.addColorStop(.83,"rgba(0,0,0,.25)");
g.addColorStop(1,"rgba(0,0,0,0)");

c.fillStyle=g;
c.fillRect(0,0,s,s);
});
}

function contactShadow(car){

const plane=new T.Mesh(
new T.PlaneGeometry(3.4,6.3),
new T.MeshBasicMaterial({
map:contactMap,
transparent:true,
opacity:.68,
depthWrite:false,
polygonOffset:true,
polygonOffsetFactor:-1
})
);

plane.rotation.x=-PI/2;
plane.position.y=-.018;

car.add(plane);
}

// CARRO ESPORTIVO

function createCar(spec){

const car=new T.Group();

const M=materials;

const paint=new T.MeshPhysicalMaterial({

color:spec.color,
metalness:.47,
roughness:.255,
clearcoat:U.qualityIndex===0?.35:.91,
clearcoatRoughness:.19,
envMapIntensity:1.12

});

const tail=new T.MeshStandardMaterial({

color:0x9e0714,
emissive:0xff1020,
emissiveIntensity:.75,
roughness:.28,
metalness:.12

});

car.name=spec.name;

// Estrutura principal

mesh(car,bodyGeometry,paint);
mesh(car,cabinGeometry,M.glass);
mesh(car,roofGeometry,paint);

// Chassi inferior

box(
car,1.55,.14,3.7,
M.black,0,.235,0
);

// Grade central dianteira

box(
car,1.18,.285,.065,
M.grille,0,.49,-2.235
);

for(let i=0;i<5;i++){

box(
car,1.12,.013,.016,
M.trim,0,.375+i*.052,-2.274
);
}

// Lábio aerodinâmico dianteiro

box(
car,1.72,.075,.23,
M.trim,0,.245,-2.12
);

box(
car,1.85,.045,.14,
M.black,0,.208,-2.16
);

// Difusor traseiro

box(
car,1.74,.205,.18,
M.trim,0,.345,2.12
);

for(let i=-3;i<=3;i++){

box(
car,.025,.135,.22,
M.black,i*.184,.245,2.10
);
}

// Acabamento traseiro

box(
car,1.67,.135,.055,
M.black,0,.755,2.205
);

// Aerofólio integrado

box(
car,1.66,.055,.235,
paint,0,1.003,2.035
);

for(const side of [-1,1]){

// Linhas do capô

rod(
car,
[side*.53,.786,-2.12],
[side*.62,1.025,-1.46],
.009,M.seam
);

rod(
car,
[side*.62,1.025,-1.46],
[side*.67,1.034,-1.12],
.009,M.seam
);

// Colunas A

rod(
car,
[side*.795,1.01,-1.06],
[side*.667,1.45,-.355],
.038,paint
);

// Colunas B

rod(
car,
[side*.797,1.02,.15],
[side*.683,1.477,.15],
.035,M.trim
);

// Colunas traseiras

rod(
car,
[side*.68,1.435,.62],
[side*.805,1.067,1.36],
.056,paint
);

// Acabamento inferior das janelas

rod(
car,
[side*.815,1.018,-1.04],
[side*.82,1.065,1.37],
.014,M.chrome
);

// Linha superior lateral

rod(
car,
[side*.69,1.46,-.34],
[side*.686,1.445,.64],
.018,paint
);

// Linha das portas

rod(
car,
[side*1.008,.885,-.84],
[side*1.015,.335,-.74],
.009,M.seam
);

rod(
car,
[side*1.015,.335,-.74],
[side*1.02,.335,.72],
.009,M.seam
);

rod(
car,
[side*1.02,.335,.72],
[side*1.031,.902,.77],
.009,M.seam
);

// Maçanetas

box(
car,.036,.046,.28,
M.chrome,
side*1.012,.857,.48
);

// Saia lateral

box(
car,.105,.145,1.71,
M.trim,
side*.973,.255,0
);

box(
car,.055,.055,1.73,
paint,
side*1.015,.305,0
);

// Retrovisores

rod(
car,
[side*.82,1.025,-.73],
[side*1.08,1.116,-.78],
.039,M.trim
);

oval(
car,.182,.079,.117,
paint,
side*1.128,1.137,-.79
);

oval(
car,.145,.059,.025,
M.mirror,
side*1.129,1.137,-.692
);

// Faróis

const lamp=box(
car,.445,.114,.153,
M.headlamp,
side*.646,.675,-2.135
);

lamp.rotation.y=-side*.19;
lamp.rotation.x=-.12;

const led=box(
car,.402,.026,.052,
M.whiteLed,
side*.65,.688,-2.21
);

led.rotation.y=-side*.19;

// Luz lateral

box(
car,.068,.049,.075,
M.orange,
side*.866,.643,-2.087
);

// Entradas de ar

box(
car,.225,.145,.08,
M.grille,
side*.70,.403,-2.184
);

for(let i=0;i<3;i++){

box(
car,.21,.012,.025,
M.trim,
side*.70,.36+i*.044,-2.229
);
}

// Lanternas traseiras

const rear=box(
car,.547,.137,.085,
tail,
side*.573,.797,2.198
);

rear.rotation.y=side*.125;

box(
car,.455,.034,.038,
tail,
side*.57,.815,2.245
);

box(
car,.115,.045,.05,
M.headlamp,
side*.353,.755,2.226
);

// Refletores

box(
car,.168,.042,.046,
M.red,
side*.722,.465,2.202
);

// Escapamentos

const exhaust=mesh(
car,cylinder,M.chrome,
side*.62,.309,2.201
);

exhaust.rotation.x=PI/2;
exhaust.scale.set(.088,.25,.088);

const hole=mesh(
car,cylinder,M.black,
side*.62,.309,2.332
);

hole.rotation.x=PI/2;
hole.scale.set(.068,.014,.068);

// Suportes do aerofólio

box(
car,.075,.11,.12,
paint,
side*.53,.958,2.02
);

// Arcos das rodas

for(const end of [-1,1]){

const center=end*1.365;

for(let i=0;i<14;i++){

const a=i*PI/14;
const b=(i+1)*PI/14;

rod(
car,
[
side*1.044,
.42+Math.sin(a)*.482,
center+Math.cos(a)*.482
],
[
side*1.044,
.42+Math.sin(b)*.482,
center+Math.cos(b)*.482
],
.021,M.trim
);
}
}
}

// Terceira luz de freio

box(
car,.53,.034,.052,
tail,
0,1.123,1.353
);

// Antena

rod(
car,
[0,1.493,.59],
[0,1.638,.76],
.012,M.black
);

// Emblema original

oval(
car,.087,.041,.017,
M.chrome,
0,.697,-2.235
);

oval(
car,.085,.04,.019,
M.chrome,
0,.877,2.232
);

// Redução de chamadas de desenho

mergeRigid(car);

addPlate(car,spec.plate);

contactShadow(car);

// Rodas independentes

const wheels=[];

for(const side of [-1,1]){

for(const end of [-1,1]){

wheels.push(
installWheel(car,side,end)
);
}
}

car.position.set(
spec.x,.04,spec.z
);

car.userData={

name:spec.name,

wheels,
tail,
paint,

maxSpeed:spec.maxSpeed,
acceleration:spec.acceleration,

startX:spec.x,
startZ:spec.z,

plate:spec.plate,

color:spec.color,

wheelRadius:.422,

collisionRadius:2.1,

speed:0,
steering:0,
braking:false
};

scene.add(car);

cars.push(car);

return car;
}

// ATUALIZAÇÃO DAS RODAS

function update(
car,speed,steering,braking,dt
){

if(!car||!car.userData.wheels)return;

const data=car.userData;

data.speed=speed;
data.steering=steering;
data.braking=braking;

const roll=speed*dt/data.wheelRadius;

for(const wheel of data.wheels){

wheel.rolling.rotation.x-=roll;

if(wheel.front){

wheel.pivot.rotation.y=steering*.4;
}
}

data.tail.emissiveIntensity=
braking?4:.75;
}

// AJUSTE DE QUALIDADE

function applyQuality(){

for(const car of cars){

const p=car.userData.paint;

p.clearcoat=
U.qualityIndex===0?.35:.91;

p.envMapIntensity=
U.qualityIndex===0?.3:1.12;

p.needsUpdate=true;
}
}

// CARRO MAIS PRÓXIMO

function nearest(position,maxDistance=5){

let selected=null;
let best=maxDistance;

for(const car of cars){

const distance=Math.hypot(
position.x-car.position.x,
position.z-car.position.z
);

if(distance<best){

best=distance;
selected=car;
}
}

return selected;
}

// COLISÃO COM OUTROS CARROS

function blocked(
position,radius,ignore=null
){

for(const car of cars){

if(car===ignore)continue;

const dx=position.x-car.position.x;
const dz=position.z-car.position.z;

const angle=car.rotation.y;

const cos=Math.cos(angle);
const sin=Math.sin(angle);

const localX=dx*cos-dz*sin;
const localZ=dx*sin+dz*cos;

if(
Math.abs(localX)<1.1+radius&&
Math.abs(localZ)<2.2+radius
){

return true;
}
}

return false;
}

// REINICIALIZAÇÃO

function reset(){

for(const car of cars){

const data=car.userData;

car.position.set(
data.startX,.04,data.startZ
);

car.rotation.set(0,0,0);

data.speed=0;
data.steering=0;
data.braking=false;

data.tail.emissiveIntensity=.75;

for(const wheel of data.wheels){

wheel.rolling.rotation.x=0;
wheel.pivot.rotation.y=0;
}
}
}

// INICIALIZAÇÃO

function init(){

if(initialized)return;

if(!U.scene){

throw new Error(
"Inicialize o motor antes dos veículos"
);
}

scene=U.scene;

setupMaterials();
makeBody();

wheelTemplate=makeWheel();

contactMap=makeContactMap();

for(const spec of models){

createCar(spec);
}

U.cars=cars;

const previousQuality=U.onQualityChange;

U.onQualityChange=function(profile){

if(typeof previousQuality==="function"){
previousQuality(profile);
}

applyQuality();
};

initialized=true;

console.log(
"Urban Life 3D |",
cars.length,
"veículos inicializados"
);
}

U.vehicles={

init,
update,
reset,
nearest,
blocked,
applyQuality,

cars,
models

};

U.modules.vehicles=true;

console.log(
"Urban Life 3D | Vehicles V7 carregado"
);

})(window.Urban);
