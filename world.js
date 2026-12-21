// URBAN LIFE 3D V7
// COSTA AURORA — WORLD SYSTEM

(function(U){
"use strict";

const T=THREE;
const PI=Math.PI;
const TAU=PI*2;

let scene,E;
let seed=835029;
let water;
let waterTime=0;
let initialized=false;

const obstacles=[];
const buildings=[];
const batches=new Map();

const cube=new T.BoxGeometry(1,1,1);
const ball=new T.IcosahedronGeometry(1,1);
const trunk=new T.CylinderGeometry(.7,1,1,8);
const dummy=new T.Object3D();

function random(){
seed=(Math.imul(seed,1664525)+1013904223)>>>0;
return seed/4294967296;
}

function rand(a,b){
return a+(b-a)*random();
}

function pick(list){
return list[Math.floor(random()*list.length)];
}

const cache=new Map();

function mat(color,rough=.85,metal=0){

const key=color+"_"+rough+"_"+metal;

if(!cache.has(key)){
cache.set(key,E.material(color,rough,metal));
}

return cache.get(key);
}

function add(
geo,m,x,y,z,
sx,sy,sz,
rx=0,ry=0,rz=0,
level=0
){

const regionX=Math.floor(x/80);
const regionZ=Math.floor(z/80);

const key=[
geo.uuid,m.uuid,level,regionX,regionZ
].join("_");

if(!batches.has(key)){
batches.set(key,{
geo,m,level,
matrices:[]
});
}

dummy.position.set(x,y,z);
dummy.rotation.set(rx,ry,rz);
dummy.scale.set(sx,sy,sz);
dummy.updateMatrix();

batches.get(key).matrices.push(
dummy.matrix.clone()
);
}

function block(
x,y,z,w,h,d,m,
level=0,angle=0
){
add(cube,m,x,y,z,w,h,d,0,angle,0,level);
}

function finishBatches(){

for(const b of batches.values()){

const mesh=new T.InstancedMesh(
b.geo,b.m,b.matrices.length
);

b.matrices.forEach((matrix,i)=>{
mesh.setMatrixAt(i,matrix);
});

mesh.instanceMatrix.needsUpdate=true;
mesh.receiveShadow=true;
mesh.castShadow=true;

mesh.userData.minDetail=b.level;
mesh.visible=b.level<=U.graphics.detail;

mesh.computeBoundingSphere();

scene.add(mesh);
}

batches.clear();
}

function obstacle(x,z,w,d,h=5,type="solid"){

const o={x,z,w,d,h,type};

o.box=new T.Box3(
new T.Vector3(x-w/2,0,z-d/2),
new T.Vector3(x+w/2,h,z+d/2)
);

obstacles.push(o);

if(type==="building"){
buildings.push(o);
}

return o;
}

function ground(
w,d,x,y,z,m
){

const mesh=new T.Mesh(
new T.PlaneGeometry(w,d),m
);

mesh.rotation.x=-PI/2;
mesh.position.set(x,y,z);
mesh.receiveShadow=true;

scene.add(mesh);

return mesh;
}

// TEXTURAS

function asphaltTexture(){

return E.texture(1024,(c,s)=>{

c.fillStyle="#515357";
c.fillRect(0,0,s,s);

for(let i=0;i<115000;i++){

const v=Math.floor(rand(35,165));

c.fillStyle=
`rgba(${v},${v},${v},.22)`;

c.fillRect(
random()*s,
random()*s,
rand(.5,2.3),
rand(.5,2.3)
);
}

for(let i=0;i<95;i++){

let x=random()*s;
let y=random()*s;

c.strokeStyle="rgba(24,27,29,.32)";
c.lineWidth=rand(.5,1.8);

c.beginPath();
c.moveTo(x,y);

for(let j=0;j<9;j++){

x+=rand(-8,9);
y+=rand(-4,12);

c.lineTo(x,y);
}

c.stroke();
}

for(let axis=0;axis<2;axis++){

c.save();

c.translate(512,512);
c.rotate(axis*PI/2);
c.translate(-512,-512);

for(const lane of [425,470,554,599]){

c.fillStyle="rgba(20,24,27,.075)";
c.fillRect(lane,0,13,1024);
}

c.fillStyle="#d7b550";

for(const x of [506,516]){

c.fillRect(x,0,3,320);
c.fillRect(x,704,3,320);
}

c.fillStyle="#e0ded3";

for(const x of [354,668]){

c.fillRect(x,0,4,330);
c.fillRect(x,694,4,330);
}

for(const y of [305,705]){

for(let x=370;x<655;x+=29){

c.fillRect(x,y,15,34);
}
}

c.fillRect(362,293,135,5);
c.fillRect(527,746,135,5);

c.restore();
}

for(let i=0;i<9500;i++){

c.fillStyle="rgba(62,65,68,.18)";
c.fillRect(
random()*s,random()*s,
rand(1,3),rand(1,4)
);
}

});
}

function surface(base,count,colors,tiles=false){

return E.texture(512,(c,s)=>{

c.fillStyle=base;
c.fillRect(0,0,s,s);

for(let i=0;i<count;i++){

c.fillStyle=pick(colors);

c.fillRect(
random()*s,
random()*s,
rand(.5,3),
rand(.5,3)
);
}

if(tiles){

c.strokeStyle="#77787366";
c.lineWidth=2;

for(let i=0;i<=s;i+=64){

c.beginPath();
c.moveTo(i,0);
c.lineTo(i,s);
c.stroke();

c.beginPath();
c.moveTo(0,i);
c.lineTo(s,i);
c.stroke();
}
}

});
}

function facade(color,modern){

const map=E.texture(512,(c,s)=>{

c.fillStyle=color;
c.fillRect(0,0,s,s);

for(let i=0;i<18000;i++){

c.fillStyle=random()>.5?
"#ffffff09":"#00000009";

c.fillRect(
random()*s,
random()*s,2,2
);
}

for(let row=0;row<4;row++){

for(let col=0;col<5;col++){

const x=col*102.4+12;
const y=row*128+14;

const w=modern?84:70;
const h=modern?104:83;

c.fillStyle="#273039";
c.fillRect(x-4,y-4,w+8,h+8);

const g=c.createLinearGradient(
0,y,0,y+h
);

g.addColorStop(0,pick([
"#7294aa",
"#8fa9b8",
"#617e92"
]));

g.addColorStop(1,pick([
"#33444e",
"#465763",
"#253944"
]));

c.fillStyle=g;
c.fillRect(x,y,w,h);

c.fillStyle="#bfc5c5";
c.fillRect(x+w*.5,y,3,h);
c.fillRect(x,y+h*.4,w,2);

if(random()>.58){

c.fillStyle="#d6c8a986";

c.fillRect(
x+3,y+3,w-6,h*rand(.2,.65)
);
}

c.fillStyle="#ffffff20";
c.fillRect(x+4,y+2,7,h-4);

c.fillStyle="#ffffff70";
c.fillRect(x-6,y+h+4,w+12,5);
}
}

});

return new T.MeshStandardMaterial({
map,
roughness:modern?.48:.78,
metalness:modern?.12:.025
});
}

// VEGETAÇÃO

const leafGeometry=new T.BufferGeometry();

function makeLeaf(){

const vertices=[];
const indices=[];

for(let i=0;i<=8;i++){

const t=i/8;
const x=t*3.5;
const y=Math.sin(t*PI)*.85-t*.75;
const w=Math.sin(t*PI)*.34+.015;

vertices.push(
x,y,-w,
x,y+.08,0,
x,y,w
);

if(i<8){

const a=i*3;

indices.push(
a,a+1,a+3,
a+1,a+4,a+3,
a+1,a+2,a+4,
a+2,a+5,a+4
);
}
}

leafGeometry.setAttribute(
"position",
new T.Float32BufferAttribute(vertices,3)
);

leafGeometry.setIndex(indices);
leafGeometry.computeVertexNormals();
}

function palm(x,z,h){

const bark=mat(0x806044);

add(
trunk,bark,
x,h/2+.16,z,
.22,h,.22
);

const leaves=[
mat(0x416d36),
mat(0x537f40),
mat(0x638b43)
];

for(const m of leaves){
m.side=T.DoubleSide;
}

for(let i=0;i<11;i++){

const angle=i/11*TAU;
const size=rand(.75,1.12);

add(
leafGeometry,pick(leaves),
x,h+.15,z,
size,size,size,
0,angle,rand(-.12,.3),
i>7?1:0
);
}

for(let i=0;i<3;i++){

add(
ball,mat(0x76502b),
x+rand(-.22,.22),
h-.15,
z+rand(-.22,.22),
.17,.22,.17,
0,0,0,1
);
}

obstacle(x,z,.45,.45,h,"tree");
}

function tree(x,z,h){

add(
trunk,mat(0x6c5138),
x,h*.34,z,
.24,h*.68,.24
);

const colors=[
0x385e34,
0x507440,
0x426b37,
0x63854a
];

for(let i=0;i<6;i++){

const a=i*TAU/6;
const radius=i===0?0:rand(.45,1.1);

add(
ball,mat(pick(colors)),
x+Math.cos(a)*radius,
h*.77+rand(-.25,.7),
z+Math.sin(a)*radius,
rand(1.25,1.92),
rand(1.3,2.2),
rand(1.25,1.92),
0,rand(0,PI),0,
i>3?1:0
);
}

obstacle(x,z,.5,.5,h,"tree");
}

function bush(x,z){

add(
ball,mat(0x526f39),
x,.62,z,
rand(.6,1.05),
rand(.42,.72),
rand(.6,1.05),
0,random()*PI,0,1
);
}

// MOBILIÁRIO URBANO

function lamp(x,z,side){

const metal=mat(0x596067,.55,.55);

add(
trunk,metal,
x,3.18,z,
.085,6.1,.085
);

block(
x+side*.65,6.18,z,
1.4,.09,.09,metal
);

block(
x+side*1.3,6.08,z,
.78,.17,.34,
mat(0x33393c)
);

block(
x+side*1.3,5.99,z,
.64,.04,.25,
mat(0xe5e4d5),1
);

add(
trunk,metal,
x,.4,z,
.17,.6,.17
);
}

function bench(x,z){

const wood=mat(0x92673f);
const support=mat(0x353d40);

for(let i=0;i<4;i++){

block(
x,.62,z+i*.14,
2,.08,.105,wood,1
);
}

for(let i=0;i<3;i++){

block(
x,.83+i*.16,z+.45,
2,.1,.075,wood,1
);
}

for(const side of [-1,1]){

block(
x+side*.72,.37,z+.22,
.09,.54,.4,support,1
);
}
}

function sign(text,x,y,z,w){

const map=E.texture(256,(c,s)=>{

c.fillStyle="#23313b";
c.fillRect(0,0,s,s);

c.fillStyle="#edc678";
c.fillRect(0,12,s,8);
c.fillRect(0,236,s,8);

c.fillStyle="#ffffff";
c.textAlign="center";
c.textBaseline="middle";

c.save();
c.translate(128,128);
c.scale(1,2.7);
c.font="bold 30px Arial";
c.fillText(text,0,0,235);
c.restore();
});

const mesh=new T.Mesh(
new T.PlaneGeometry(w,1.15),
new T.MeshStandardMaterial({
map,
roughness:.7
})
);

mesh.position.set(x,y,z);
mesh.userData.minDetail=1;
mesh.visible=U.graphics.detail>=1;

scene.add(mesh);
}

// ARQUITETURA

let fronts=[];
let modernFronts=[];

function building(x,z,w,d,h,modern){

const concrete=mat(0xbebbb1);
const dark=mat(0x42484b);
const glass=mat(0x456373,.32,.2);

const front=pick(
modern?modernFronts:fronts
);

const floors=Math.max(
1,Math.round((h-3.5)/12)
);

const section=(h-3.5)/floors;

block(
x,1.86,z,
w,3.4,d,concrete
);

for(let f=0;f<floors;f++){

const y=3.56+section*(f+.5);

block(
x,y,z,
w,section,d,front
);

block(
x,3.56+(f+1)*section,z,
w+.24,.18,d+.24,
concrete,1
);
}

block(
x,h+.26,z,
w+.45,.35,d+.45,concrete
);

for(const side of [-1,1]){

block(
x+side*(w/2-.17),
h*.5,z,
.34,h,d+.12,
concrete,1
);

block(
x,1.75,z+side*(d/2+.04),
w*.8,2.75,.12,
glass
);

block(
x,3.35,z+side*(d/2+.6),
w*.88,.18,1.35,
dark
);

for(let i=-2;i<=2;i++){

block(
x+i*w*.16,1.76,
z+side*(d/2+.12),
.11,2.95,.11,
dark,1
);
}
}

// Entrada

block(
x,1.5,z+d/2+.17,
2.2,2.8,.16,
mat(0x26343e)
);

block(
x,1.5,z+d/2+.27,
.07,2.75,.06,
mat(0xc0c5c3),1
);

// Equipamentos do telhado

for(let i=0;i<3;i++){

block(
x+rand(-w*.3,w*.3),
h+.97,
z+rand(-d*.3,d*.3),
2.1,1.1,1.55,
mat(0x929b9d),1
);
}

// Varandas

if(!modern){

for(let y=6;y<h-1;y+=3.4){

for(const side of [-1,1]){

const bx=x+side*w*.26;

block(
bx,y,z+d/2+.62,
3.9,.18,1.35,
concrete,1
);

block(
bx,y+.82,z+d/2+1.25,
3.9,.08,.08,
dark,1
);

for(let k=-2;k<=2;k++){

block(
bx+k*.91,y+.42,z+d/2+1.25,
.055,.82,.055,
dark,2
);
}
}
}
}

if(random()>.35){

sign(pick([
"CAFÉ AURORA",
"MARÉ MERCADO",
"NORTE MOTORS",
"HOTEL OCEANO",
"COSTA CASA"
]),x,4.25,z+d/2+.22,6.5);
}

obstacle(x,z,w,d,h+.5,"building");
}

function house(x,z){

const wall=pick([
0xd8cdb7,
0xe3dbca,
0xd0c0ab,
0xc1c7c2
]);

const roof=pick([
0x98513b,
0x714941,
0x55575a
]);

const width=15;
const depth=13;

block(
x,2.05,z,
width,3.8,depth,
mat(wall)
);

for(const side of [-1,1]){

add(
cube,mat(roof),
x+side*3.85,5.02,z,
8.5,.32,14.5,
0,0,-side*.26
);

block(
x+side*4.5,2.15,z+6.54,
3.4,1.85,.15,
mat(0x577586,.38,.12)
);

block(
x+side*4.5,2.15,z+6.65,
.12,1.85,.09,
mat(0xe9e5d9),1
);

block(
x+side*4.5,2.15,z+6.65,
3.4,.12,.09,
mat(0xe9e5d9),1
);
}

// Fechamento sob o telhado

const shape=new T.Shape();

shape.moveTo(-7.5,0);
shape.lineTo(7.5,0);
shape.lineTo(0,2.1);
shape.closePath();

const gable=new T.ExtrudeGeometry(
shape,{
depth:13,
bevelEnabled:false
}
);

const top=new T.Mesh(gable,mat(wall));

top.position.set(x,3.9,z-6.5);
top.castShadow=true;
top.receiveShadow=true;

scene.add(top);

block(
x,1.5,z+6.59,
1.7,2.7,.2,
mat(0x68462e)
);

block(
x,3.18,z+7.1,
3.5,.2,1.7,
mat(0xe2dac7)
);

// Jardim

for(const side of [-1,1]){

block(
x+side*6.3,.19,z+9.5,
8,.09,5.3,
mat(0x66834b)
);

bush(x+side*4,z+10);
bush(x+side*7,z+10);
}

obstacle(x,z,width,depth,6,"building");
}

// OCEANO

function ocean(){

const geo=new T.PlaneGeometry(
220,350,55,75
);

geo.rotateX(-PI/2);

const material=new T.MeshStandardMaterial({
color:0x248eac,
roughness:.29,
metalness:.09
});

water=new T.Mesh(geo,material);

water.position.set(292,-.20,0);
water.receiveShadow=true;

scene.add(water);

const foam=new T.MeshStandardMaterial({
color:0xd4e9df,
roughness:.8,
transparent:true,
opacity:.68
});

ground(1.9,278,183,.015,0,foam);
}

function updateWater(dt,target){

if(!water)return;

if(target&&target.position.x<35)return;

waterTime+=dt;

const interval=
U.qualityIndex===0?.15:.075;

if(waterTime<interval)return;

waterTime=0;

const t=performance.now()*.001;

const pos=water.geometry.attributes.position;

for(let i=0;i<pos.count;i++){

const x=pos.getX(i);
const z=pos.getZ(i);

const wave=
Math.sin(x*.28+t*1.6)*.14+
Math.sin(z*.19+t*.84)*.07+
Math.sin((x+z)*.36+t)*.055;

pos.setY(i,wave);
}

pos.needsUpdate=true;
water.geometry.computeVertexNormals();
}

// MONTANHAS DISTANTES

function mountains(){

const geo=new T.ConeGeometry(1,1,9);

for(let i=0;i<32;i++){

const a=i/32*TAU;

const x=Math.cos(a)*rand(187,238);
const z=Math.sin(a)*rand(187,238);

if(x>145)continue;

const h=rand(30,78);

add(
geo,
mat(pick([
0x74857a,
0x708076,
0x829087
])),
x,h/2-8,z,
rand(35,65),
h,
rand(35,65),
0,random()*PI,0,1
);
}
}

// CONSTRUÇÃO DA CIDADE

function init(){

if(initialized)return;

E=U.engine;
scene=U.scene;

if(!scene){
throw new Error("Inicialize o motor antes do mundo");
}

initialized=true;

makeLeaf();

fronts=[
facade("#c7bba7",false),
facade("#ded9ce",false),
facade("#af9e8d",false),
facade("#b7c0bf",false)
];

modernFronts=[
facade("#52636c",true),
facade("#7b8b91",true),
facade("#8396a3",true)
];

const asphalt=asphaltTexture();

asphalt.repeat.set(7,7);

ground(
280,280,0,0,0,
new T.MeshStandardMaterial({
map:asphalt,
roughness:.94,
metalness:.015
})
);

const pavement=surface(
"#aaa9a2",
25000,
[
"#ffffff18",
"#393b421a",
"#82746520"
],
true
);

pavement.repeat.set(4,4);

const sidewalk=new T.MeshStandardMaterial({
map:pavement,
roughness:.91
});

const grass=surface(
"#6d874b",
37000,
[
"#293c2060",
"#a0a94a55",
"#52683170"
]
);

grass.repeat.set(4,4);

const lawn=new T.MeshStandardMaterial({
map:grass,
roughness:1
});

const curb=mat(0xc4c1b8);

for(let i=-3;i<3;i++){
for(let j=-3;j<3;j++){

const x=i*40+20;
const z=j*40+20;

// Calçada

block(
x,.075,z,
27,.15,27,
sidewalk
);

for(const side of [-1,1]){

block(
x+side*13.4,.105,z,
.2,.21,27,curb
);

block(
x,.105,z+side*13.4,
27,.21,.2,curb
);
}

const park=(i+j+8)%5===0;

const downtown=
Math.abs(x)<65&&
Math.abs(z)<65;

if(park){

block(
x,.19,z,
22,.08,22,lawn
);

block(
x,.25,z,
2.2,.06,22,
sidewalk
);

block(
x,.25,z,
22,.06,2.2,
sidewalk
);

for(let n=0;n<9;n++){

const px=x+rand(3,9)*(n%2?1:-1);
const pz=z+rand(3,9)*(n%3?1:-1);

tree(px,pz,rand(4,7));
}

bench(x+4,z+1.8);
bench(x-4,z-2.3);

}else if(x<-65){

house(x,z);

}else{

const w=rand(15,19);
const d=rand(15,19);

const h=downtown?
rand(26,53):
x>65?
rand(12,30):
rand(11,27);

building(x,z,w,d,h,downtown);
}

// Arborização das ruas

if(x>45){

palm(x+11.5,z-9,rand(6,9));
palm(x+11.5,z+8,rand(6,9));

}else{

tree(x-11.5,z-8,rand(4,6));
tree(x+11.5,z+8,rand(4,6));
}

lamp(x-12.4,z+10,-1);
lamp(x+12.4,z-10,1);

// Lixeiras

block(
x+10.8,.63,z-11.2,
.65,.94,.65,
mat(0x345349),1
);

block(
x+10.8,1.13,z-11.2,
.72,.1,.72,
mat(0x263d38),1
);
}
}

// Praia Dourada

const sand=surface(
"#d9bf92",
44000,
[
"#fff1ca44",
"#9e825737",
"#b89b6544"
]
);

sand.repeat.set(6,26);

ground(
46,280,163,.01,0,
new T.MeshStandardMaterial({
map:sand,
roughness:1
})
);

for(let i=0;i<20;i++){

const z=-125+i*13;

palm(
rand(142,148),
z,
rand(5.5,9)
);

if(i%3===0){
bench(150,z);
}
}

// Píer

const wood=mat(0x967349);

block(
181,.73,-60,
80,.55,9,wood
);

for(let i=0;i<20;i++){

for(const side of [-1,1]){

add(
trunk,mat(0x66503b),
143+i*4,-.45,-60+side*3.8,
.24,2.6,.24
);
}
}

obstacle(181,-60,80,9,1.1,"pier");

ocean();
mountains();
finishBatches();

U.obstacles=obstacles;
U.buildings=buildings;

console.log(
"Costa Aurora construída:",
obstacles.length,
"áreas de colisão"
);
}

function location(x,z){

if(x>140)return "Praia Dourada";

if(x>65)return "Marina Leste";

if(x<-65)return "Jardim Aurora";

if(Math.abs(x)<65&&Math.abs(z)<65){
return "Centro de Costa Aurora";
}

return "Costa Aurora";
}

function update(dt,target){

updateWater(dt,target);
}

U.world={
init,
update,
location,
obstacles,
buildings,
bounds:{
minX:-137,
maxX:178,
minZ:-137,
maxZ:137
},
roadSpacing:40,
beachStart:140
};

U.modules.world=true;

console.log(
"Urban Life 3D | World V7 carregado"
);

})(window.Urban);
