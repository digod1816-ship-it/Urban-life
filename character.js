// URBAN LIFE 3D V7
// COSTA AURORA — CHARACTER SYSTEM

(function(U){

"use strict";

const T=THREE;
const PI=Math.PI;
const TAU=PI*2;

let scene;
let player;
let body;
let torso;
let head;
let hips;
let shadow;

let initialized=false;

const arms=[];
const legs=[];

const M={};

const sphere=new T.SphereGeometry(
1,16,12
);

const cube=new T.BoxGeometry(1,1,1);

const cylinder=new T.CylinderGeometry(
1,1,1,16
);

const tapered=new T.CylinderGeometry(
.82,1,1,16
);

const inverseTaper=new T.CylinderGeometry(
1,.82,1,16
);

const details=[];

const state={

phase:0,
time:0,

move:0,
run:0,
air:0,
turn:0,

landing:0,
wasAirborne:false,

inVehicle:false,

speed:0,
vertical:0

};

const settings={

radius:.4,

walkSpeed:4.6,
runSpeed:10,

jumpForce:6.5,
gravity:17,

turnSpeed:2.8,

startX:3,
startY:.08,
startZ:8

};

// MATERIAIS

function material(color,roughness=.8,metalness=0){

return new T.MeshStandardMaterial({

color,
roughness,
metalness

});
}

function setupMaterials(){

M.skin=material(
0xb87956,.84
);

M.skinDark=material(
0x92563e,.88
);

M.hair=material(
0x211b19,.94
);

M.hairLight=material(
0x342824,.92
);

M.shirt=material(
0x247674,.87
);

M.shirtDark=material(
0x174f50,.9
);

M.shirtLight=material(
0x388988,.86
);

M.jeans=material(
0x283e57,.93
);

M.jeansLight=material(
0x37516b,.91
);

M.jeansDark=material(
0x1b2c40,.94
);

M.belt=material(
0x302925,.8
);

M.shoe=material(
0xe2e1d9,.8
);

M.shoeDark=material(
0x252c35,.9
);

M.sole=material(
0xbfc2bd,.88
);

M.white=material(
0xe9e7dd,.75
);

M.eye=material(
0x251d18,.35
);

M.metal=material(
0x9da5aa,.35,.65
);

M.watch=material(
0x151e26,.42,.32
);

M.mouth=material(
0x713f35,.86
);

M.logo=material(
0xe7dfbe,.84
);

}

// UTILITÁRIOS DE MODELAGEM

function group(parent,x=0,y=0,z=0){

const g=new T.Group();

g.position.set(x,y,z);

parent.add(g);

return g;
}

function mesh(
parent,geometry,mat,
x,y,z,
sx,sy,sz
){

const obj=new T.Mesh(
geometry,mat
);

obj.position.set(x,y,z);

obj.scale.set(sx,sy,sz);

obj.castShadow=true;
obj.receiveShadow=true;

parent.add(obj);

return obj;
}

function oval(
parent,mat,
x,y,z,
sx,sy,sz
){

return mesh(
parent,sphere,mat,
x,y,z,sx,sy,sz
);
}

function box(
parent,mat,
x,y,z,
sx,sy,sz
){

return mesh(
parent,cube,mat,
x,y,z,sx,sy,sz
);
}

function tube(
parent,mat,
x,y,z,
sx,sy,sz
){

return mesh(
parent,cylinder,mat,
x,y,z,sx,sy,sz
);
}

function taper(
parent,mat,
x,y,z,
sx,sy,sz,
reversed=false
){

return mesh(
parent,
reversed?inverseTaper:tapered,
mat,
x,y,z,sx,sy,sz
);
}

function detail(obj,level=1){

obj.userData.minDetail=level;

obj.visible=U.graphics.detail>=level;

details.push(obj);

return obj;
}

// CABEÇA

function makeHead(){

head=group(torso,0,.605,0);

head.name="Head";

// Pescoço

tube(
torso,M.skin,
0,.525,.005,
.078,.15,.076
);

// Base do crânio

oval(
head,M.skin,
0,.115,.002,
.124,.157,.126
);

// Mandíbula

oval(
head,M.skin,
0,.046,-.022,
.107,.092,.102
);

// Queixo

oval(
head,M.skin,
0,.012,-.069,
.071,.047,.061
);

// Cabelo principal

oval(
head,M.hair,
0,.199,.012,
.133,.09,.133
);

// Parte traseira do cabelo

oval(
head,M.hair,
0,.126,.071,
.122,.113,.079
);

// Camadas superiores

for(let i=-2;i<=2;i++){

const hair=oval(
head,
i%2===0?M.hair:M.hairLight,
i*.041,
.244-Math.abs(i)*.008,
-.014,
.052,.053,.109
);

hair.rotation.z=-i*.08;

hair.rotation.x=-.13;
}

// Rosto

for(const side of [-1,1]){

// Orelhas

oval(
head,M.skin,
side*.122,.095,.005,
.025,.044,.025
);

detail(
oval(
head,M.skinDark,
side*.133,.096,-.004,
.009,.025,.015
),1
);

// Laterais do cabelo

oval(
head,M.hair,
side*.112,.162,.016,
.019,.074,.078
);

// Olhos

oval(
head,M.white,
side*.044,.12,-.112,
.025,.011,.012
);

oval(
head,M.eye,
side*.044,.12,-.121,
.009,.009,.006
);

// Sobrancelhas

const brow=detail(
box(
head,M.hair,
side*.045,.144,-.111,
.052,.008,.012
),1
);

brow.rotation.z=side*.075;

// Costeletas

detail(
box(
head,M.hair,
side*.115,.126,-.038,
.013,.045,.027
),1
);
}

// Nariz

oval(
head,M.skin,
0,.09,-.126,
.021,.034,.029
);

// Boca

detail(
oval(
head,M.mouth,
0,.046,-.122,
.038,.006,.007
),1
);

// Barba curta estilizada

detail(
oval(
head,M.hairLight,
0,-.007,-.068,
.066,.025,.049
),2
);

}

// TRONCO E CAMISETA

function makeTorso(){

torso=group(body,0,.925,0);

torso.name="Torso";

// Corpo da camiseta

taper(
torso,M.shirt,
0,.265,0,
.218,.49,.139,
true
);

// Região do peito

oval(
torso,M.shirt,
0,.39,-.004,
.229,.16,.147
);

// Parte inferior da camiseta

oval(
torso,M.shirt,
0,.058,.002,
.185,.065,.134
);

// Barra da camiseta

tube(
torso,M.shirtDark,
0,.039,0,
.186,.032,.137
);

// Gola

tube(
torso,M.shirtDark,
0,.518,-.005,
.109,.036,.104
);

tube(
torso,M.skin,
0,.541,-.005,
.081,.038,.079
);

// Ombros

for(const side of [-1,1]){

oval(
torso,M.shirt,
side*.198,.44,.002,
.094,.096,.116
);

// Costura lateral

detail(
box(
torso,M.shirtDark,
side*.186,.211,.002,
.008,.305,.018
),2
);
}

// Pequena estampa original

detail(
box(
torso,M.logo,
-.093,.363,-.143,
.073,.018,.006
),1
);

detail(
box(
torso,M.logo,
-.111,.341,-.143,
.037,.009,.006
),2
);

// Detalhes traseiros da camiseta

for(let i=0;i<3;i++){

const crease=detail(
oval(
torso,M.shirtLight,
0,.112+i*.034,.126,
.125-i*.012,.008,.007
),2
);

crease.rotation.z=
i%2===0?.035:-.035;
}

makeHead();
}

// QUADRIL E CALÇA

function makeHips(){

hips=group(body,0,.91,0);

hips.name="Pelvis";

oval(
hips,M.jeans,
0,-.012,.005,
.183,.115,.133
);

taper(
hips,M.jeans,
0,-.012,.003,
.178,.14,.128
);

// Cinto

tube(
hips,M.belt,
0,.061,0,
.178,.047,.131
);

// Fivela

detail(
box(
hips,M.metal,
0,.061,-.132,
.064,.036,.01
),1
);

// Bolsos traseiros

for(const side of [-1,1]){

const pocket=detail(
box(
hips,M.jeansLight,
side*.085,-.027,.12,
.093,.089,.012
),1
);

pocket.rotation.z=-side*.055;

detail(
box(
hips,M.jeansDark,
side*.085,.009,.128,
.092,.009,.008
),2
);
}
}

// BRAÇOS ARTICULADOS

function makeArm(side){

const shoulder=group(
torso,
side*.236,.439,0
);

shoulder.name=
side===1?"RightShoulder":"LeftShoulder";

// Manga

taper(
shoulder,M.shirt,
0,-.094,.002,
.084,.191,.09,
true
);

oval(
shoulder,M.shirt,
0,-.015,0,
.086,.084,.091
);

// Barra da manga

tube(
shoulder,M.shirtDark,
0,-.18,.002,
.075,.026,.081
);

// Braço

taper(
shoulder,M.skin,
0,-.241,.002,
.061,.153,.066,
true
);

// Cotovelo

const elbow=group(
shoulder,0,-.314,.003
);

elbow.name=
side===1?"RightElbow":"LeftElbow";

oval(
elbow,M.skin,
0,0,0,
.058,.062,.06
);

// Antebraço

taper(
elbow,M.skin,
0,-.135,-.004,
.056,.269,.058,
true
);

// Pulso

tube(
elbow,M.skin,
0,-.268,-.004,
.043,.067,.045
);

// Mão

const hand=group(
elbow,0,-.31,-.01
);

hand.name=
side===1?"RightHand":"LeftHand";

oval(
hand,M.skin,
0,-.038,0,
.046,.076,.052
);

// Polegar

const thumb=oval(
hand,M.skin,
-side*.034,-.029,-.025,
.021,.046,.022
);

thumb.rotation.z=side*.32;

// Sugestão dos dedos

for(let i=0;i<3;i++){

detail(
oval(
hand,M.skin,
0,-.087,
-.025+i*.025,
.032,.032,.018
),2
);
}

// Relógio

if(side===-1){

tube(
elbow,M.watch,
0,-.244,0,
.055,.052,.055
);

detail(
box(
elbow,M.metal,
-.052,-.244,0,
.018,.058,.063
),1
);

detail(
box(
elbow,M.watch,
-.063,-.244,0,
.009,.044,.047
),1
);
}

shoulder.rotation.z=side*.105;

elbow.rotation.x=.15;

arms.push({

side,
shoulder,
elbow,
hand

});
}

// PERNAS ARTICULADAS

function makeLeg(side){

const hip=group(
hips,side*.101,-.018,0
);

hip.name=
side===1?"RightHip":"LeftHip";

// Coxa

taper(
hip,M.jeans,
0,-.203,.001,
.099,.405,.111,
true
);

oval(
hip,M.jeans,
0,-.054,.003,
.102,.114,.112
);

// Costura lateral da calça

detail(
box(
hip,M.jeansLight,
side*.088,-.218,.006,
.009,.31,.018
),2
);

// Joelho

const knee=group(
hip,0,-.411,0
);

knee.name=
side===1?"RightKnee":"LeftKnee";

oval(
knee,M.jeans,
0,0,-.003,
.085,.09,.093
);

// Canela

taper(
knee,M.jeans,
0,-.191,.004,
.081,.385,.09,
true
);

// Dobras próximas do joelho

for(let i=0;i<3;i++){

detail(
oval(
knee,M.jeansLight,
0,-.036-i*.026,-.073,
.062,.008,.009
),2
);
}

// Barra da calça

tube(
knee,M.jeansDark,
0,-.368,.003,
.075,.044,.081
);

// Tornozelo

const ankle=group(
knee,0,-.401,0
);

ankle.name=
side===1?"RightAnkle":"LeftAnkle";

// Tênis

oval(
ankle,M.shoe,
0,-.059,-.045,
.089,.078,.157
);

oval(
ankle,M.shoeDark,
0,-.035,.035,
.084,.076,.085
);

// Solado

oval(
ankle,M.sole,
0,-.119,-.048,
.091,.033,.165
);

// Biqueira

oval(
ankle,M.shoe,
0,-.078,-.148,
.082,.051,.066
);

// Cadarços

for(let i=0;i<4;i++){

detail(
box(
ankle,M.white,
0,-.002-i*.008,
-.038-i*.022,
.099,.011,.013
),1
);
}

// Detalhe lateral do tênis

detail(
box(
ankle,M.shoeDark,
side*.082,-.064,-.068,
.012,.026,.109
),1
);

legs.push({

side,
hip,
knee,
ankle

});
}

// SOMBRA DE CONTATO

function makeShadow(){

const texture=U.engine.texture(
128,(c,s)=>{

const gradient=c.createRadialGradient(
64,64,3,
64,64,64
);

gradient.addColorStop(
0,"rgba(0,0,0,.72)"
);

gradient.addColorStop(
.45,"rgba(0,0,0,.48)"
);

gradient.addColorStop(
.8,"rgba(0,0,0,.19)"
);

gradient.addColorStop(
1,"rgba(0,0,0,0)"
);

c.fillStyle=gradient;
c.fillRect(0,0,s,s);

});

const material=new T.MeshBasicMaterial({

map:texture,
transparent:true,
opacity:.7,
depthWrite:false,

polygonOffset:true,
polygonOffsetFactor:-1

});

shadow=new T.Mesh(

new T.PlaneGeometry(1.15,1.38),

material

);

shadow.rotation.x=-PI/2;

shadow.position.set(
settings.startX,
.024,
settings.startZ
);

shadow.name="CharacterContactShadow";

scene.add(shadow);
}

// INTERPOLAÇÃO SUAVE

function smooth(a,b,rate,dt){

return a+(b-a)*(1-Math.exp(-rate*dt));
}

// ANIMAÇÕES PROCEDURAIS

function animate(dt,options={}){

if(!initialized)return;

if(state.inVehicle||!player.visible)return;

dt=Math.min(Math.max(dt,0),.05);

const speed=Number(options.speed)||0;

const turn=T.MathUtils.clamp(
Number(options.turn)||0,-1,1
);

const airborne=!!options.airborne;

const vertical=Number(options.vertical)||0;

const jumpHeight=Math.max(
0,Number(options.jumpHeight)||0
);

const groundY=Number(options.groundY)||0;

const absSpeed=Math.abs(speed);

const direction=speed<0?-1:1;

const moveTarget=T.MathUtils.clamp(
absSpeed/2.8,0,1
);

const runTarget=T.MathUtils.clamp(
(absSpeed-4.6)/5.4,0,1
);

state.time+=dt;

state.speed=speed;
state.vertical=vertical;

state.move=smooth(
state.move,moveTarget,11,dt
);

state.run=smooth(
state.run,runTarget,8,dt
);

state.air=smooth(
state.air,airborne?1:0,16,dt
);

state.turn=smooth(
state.turn,turn,9,dt
);

// Aterrissagem

if(state.wasAirborne&&!airborne){

state.landing=1;
}

state.wasAirborne=airborne;

state.landing=smooth(
state.landing,0,11,dt
);

const move=state.move;
const run=state.run;
const air=state.air;

const walk=move*(1-air);

const t=state.time;

// Frequência das passadas

const frequency=
7.8+run*4.9;

state.phase+=
dt*frequency*move*direction;

if(Math.abs(state.phase)>TAU*100){

state.phase%=TAU;
}

const phase=state.phase;

const wave=Math.sin(phase);

const bounce=Math.abs(
Math.sin(phase)
);

const breathing=
Math.sin(t*2.2)*.008;

const idle=
Math.sin(t*1.15)*.015;

const landing=state.landing;

// Movimento vertical do corpo

body.position.y=

breathing*(1-move)+

bounce*(.032+run*.032)*walk-

landing*.089;

// Inclinação do corpo

body.rotation.z=smooth(

body.rotation.z,

-state.turn*(.035+run*.085)*move,

8,dt
);

// Tronco

torso.rotation.x=

-.025-

run*.19*walk-

air*.105-

landing*.16+

breathing*.7;

torso.rotation.y=

wave*(.075+run*.055)*walk+

idle*(1-move);

torso.rotation.z=

Math.cos(phase)*.028*walk;

// Quadril

hips.rotation.y=

-wave*.076*walk;

hips.rotation.z=

Math.cos(phase)*.021*walk;

// Cabeça estabilizada

head.rotation.x=

.018+

run*.08*walk+

air*.045+

Math.sin(t*1.7)*.014;

head.rotation.y=

-state.turn*.14-

torso.rotation.y*.49+

Math.sin(t*.83)*.046*(1-move);

head.rotation.z=

-torso.rotation.z*.54;

// Animação das pernas

for(const leg of legs){

const side=leg.side;

const offset=side===1?0:PI;

const swing=Math.sin(
phase+offset
);

const lift=Math.max(
0,Math.cos(phase+offset)*direction
);

const stride=.56+run*.34;

let hipAngle=swing*stride*walk;

let kneeAngle=
-.065-
lift*(.62+run*.51)*walk;

let ankleAngle=
-swing*.16*walk+
lift*.12*walk;

// Pose de salto

const jumpHip=
side===1?.69:.27;

const jumpKnee=
side===1?-.91:-.58;

if(air>.001){

const falling=vertical<0;

hipAngle=T.MathUtils.lerp(

hipAngle,

falling?.24:jumpHip,

air
);

kneeAngle=T.MathUtils.lerp(

kneeAngle,

falling?-.37:jumpKnee,

air
);

ankleAngle=T.MathUtils.lerp(

ankleAngle,

-.13,

air
);
}

// Absorção da aterrissagem

hipAngle+=landing*.32;

kneeAngle-=landing*.6;

ankleAngle+=landing*.25;

leg.hip.rotation.x=hipAngle;

leg.hip.rotation.z=side*.025;

leg.knee.rotation.x=kneeAngle;

leg.ankle.rotation.x=ankleAngle;
}

// Animação dos braços

for(const arm of arms){

const side=arm.side;

const offset=side===1?0:PI;

const swing=Math.sin(
phase+offset
);

let shoulderAngle=

-swing*(.53+run*.34)*walk+

Math.sin(t*1.6+offset)*.018*(1-move);

let elbowAngle=

.14+

move*.21+

run*.69+

Math.max(0,swing)*.16*walk;

let outward=

side*(.105+run*.07*walk);

// Pose aérea

shoulderAngle=T.MathUtils.lerp(

shoulderAngle,

side===1?.55:-.38,

air
);

elbowAngle=T.MathUtils.lerp(

elbowAngle,

.64,

air
);

outward=T.MathUtils.lerp(

outward,

side*.62,

air
);

arm.shoulder.rotation.x=shoulderAngle;

arm.shoulder.rotation.z=outward;

arm.elbow.rotation.x=elbowAngle;

arm.hand.rotation.x=

-.09+

Math.sin(phase+offset)*.085*walk;

arm.hand.rotation.z=

side*.065;
}

// Sombra acompanha o solo

shadow.position.set(

player.position.x,

groundY+.024,

player.position.z
);

const scale=1+Math.min(
jumpHeight*.22,.45
);

shadow.scale.set(scale,scale,1);

shadow.material.opacity=Math.max(

.14,

.7-jumpHeight*.31
);
}

// INTEGRAÇÃO COM VEÍCULOS

function enterVehicle(){

if(!initialized)return false;

state.inVehicle=true;

player.visible=false;
shadow.visible=false;

return true;
}

function exitVehicle(
position,
rotation=0,
groundY=0
){

if(!initialized||!position)return false;

player.position.set(

position.x,

groundY+settings.startY,

position.z
);

player.rotation.set(
0,rotation,0
);

state.inVehicle=false;

player.visible=true;
shadow.visible=true;

state.move=0;
state.run=0;
state.air=0;
state.turn=0;

state.speed=0;
state.vertical=0;

state.wasAirborne=false;
state.landing=0;

shadow.position.set(

position.x,

groundY+.024,

position.z
);

animate(0,{groundY});

return true;
}

// POSICIONAMENTO

function setPosition(
x,z,
groundY=0,
jumpHeight=0
){

if(!player)return;

player.position.set(

x,

groundY+
settings.startY+
jumpHeight,

z
);
}

function setRotation(angle){

if(!player)return;

player.rotation.y=angle;
}

// AJUSTES GRÁFICOS

function applyQuality(){

if(!initialized)return;

const level=U.graphics.detail;

for(const obj of details){

obj.visible=
obj.userData.minDetail<=level;
}

player.traverse(obj=>{

if(!obj.isMesh)return;

obj.castShadow=
U.graphics.shadow>0&&
obj.userData.minDetail===undefined;
});
}

// REINICIAR PERSONAGEM

function reset(){

if(!initialized)return;

state.phase=0;
state.time=0;

state.move=0;
state.run=0;
state.air=0;
state.turn=0;

state.speed=0;
state.vertical=0;

state.landing=0;
state.wasAirborne=false;
state.inVehicle=false;

player.position.set(

settings.startX,
settings.startY,
settings.startZ
);

player.rotation.set(0,0,0);

body.position.set(0,0,0);
body.rotation.set(0,0,0);

player.visible=true;
shadow.visible=true;

shadow.position.set(

settings.startX,
.024,
settings.startZ
);

animate(0,{});
}

// INICIALIZAÇÃO

function init(){

if(initialized)return;

if(!U.scene){

throw new Error(
"Inicialize o motor antes do personagem"
);
}

scene=U.scene;

setupMaterials();

player=new T.Group();

player.name="CostaAuroraPlayer";

player.position.set(

settings.startX,
settings.startY,
settings.startZ
);

scene.add(player);

body=group(player);

body.name="CharacterBody";

makeTorso();
makeHips();

for(const side of [-1,1]){

makeArm(side);
makeLeg(side);
}

makeShadow();

player.userData={

type:"player",

collisionRadius:settings.radius,

walkSpeed:settings.walkSpeed,

runSpeed:settings.runSpeed,

jumpForce:settings.jumpForce,

gravity:settings.gravity,

turnSpeed:settings.turnSpeed

};

U.player=player;

U.character.player=player;

initialized=true;

const previousQuality=U.onQualityChange;

U.onQualityChange=function(profile){

if(typeof previousQuality==="function"){

previousQuality(profile);
}

applyQuality();

};

applyQuality();

reset();

console.log(
"Urban Life 3D | Personagem inicializado"
);
}

// API DO PERSONAGEM

U.character={

init,

update:animate,

reset,

enterVehicle,
exitVehicle,

setPosition,
setRotation,

applyQuality,

settings,
state,

arms,
legs,

player:null

};

U.modules.character=true;

console.log(
"Urban Life 3D | Character V7 carregado"
);

})(window.Urban);
