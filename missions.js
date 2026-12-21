// URBAN LIFE 3D V7
// MISSIONS, RACING AND ECONOMY
// COSTA AURORA

(function(U){

"use strict";

const T=THREE;
const PI=Math.PI;
const TAU=PI*2;

let scene;
let initialized=false;

let marker;
let ring;
let innerRing;
let beacon;
let groundRing;

let audio=null;

let time=0;
let promptCooldown=0;
let saveWarning=false;

const SAVE_KEY="urbanLifeProgressV7";

const collectibles=[];
const effects=[];

const settings={

coinCount:20,

coinReward:500,

coinRadius:2.8,

raceReward:2500,

raceDuration:75,

checkpointRadius:5

};

// ROTA OFICIAL

const route=[

{x:0,z:-25},

{x:0,z:-80},

{x:80,z:-80},

{x:120,z:-80},

{x:120,z:0},

{x:160,z:0},

{x:160,z:80},

{x:80,z:80},

{x:0,z:80},

{x:0,z:5}

];

// POSIÇÕES FIXAS DAS MOEDAS

const coinPositions=[

[0,-12],

[0,-55],

[40,-80],

[80,-40],

[120,-18],

[120,35],

[80,80],

[40,80],

[0,47],

[-40,40],

[-80,40],

[-120,80],

[-120,5],

[-80,-40],

[-40,-80],

[0,-120],

[80,-120],

[160,24],

[160,104],

[40,120]

];

// ESTADO DO PROGRESSO

const state={

money:0,

collected:0,

collectedIds:new Set(),

wins:0,

bestTime:null,

racing:false,

raceTime:0,

checkpointIndex:0,

cooldown:0,

finishTime:0

};

const materials={};

let coinGeometry;
let coinDiscGeometry;
let coinEdgeGeometry;

let effectGeometry;
let effectMaterial;

// NOTIFICAÇÕES

function notify(text,duration=2200){

if(U.controls&&U.controls.notify){

U.controls.notify(text,duration);
}
}

function vibrate(duration=20){

if(U.controls&&U.controls.vibrate){

U.controls.vibrate(duration);
}
}

// SALVAMENTO

function save(){

try{

const data={

version:7,

money:state.money,

collectedIds:[
...state.collectedIds
],

wins:state.wins,

bestTime:state.bestTime

};

localStorage.setItem(
SAVE_KEY,
JSON.stringify(data)
);

return true;

}catch(error){

if(!saveWarning){

saveWarning=true;

notify(
"Salvamento local indisponível.",
3500
);
}

return false;
}
}

function load(){

try{

const raw=localStorage.getItem(
SAVE_KEY
);

if(!raw)return;

const data=JSON.parse(raw);

if(!data||data.version!==7)return;

state.money=

Number.isFinite(data.money)?

Math.max(
0,Math.floor(data.money)
):0;

state.wins=

Number.isFinite(data.wins)?

Math.max(
0,Math.floor(data.wins)
):0;

if(
Number.isFinite(data.bestTime)&&
data.bestTime>0&&
data.bestTime<=settings.raceDuration
){

state.bestTime=data.bestTime;
}

if(Array.isArray(data.collectedIds)){

for(const id of data.collectedIds){

if(
Number.isInteger(id)&&
id>=0&&
id<settings.coinCount
){

state.collectedIds.add(id);
}
}
}

state.collected=
state.collectedIds.size;

}catch(error){

console.warn(
"Não foi possível recuperar o progresso.",
error
);
}
}

// ECONOMIA

function addMoney(amount){

if(
!Number.isFinite(amount)||
amount<=0
)return false;

state.money+=Math.floor(amount);

save();

return true;
}

function spendMoney(amount){

if(
!Number.isInteger(amount)||
amount<=0
)return false;

if(state.money<amount){

notify("Dinheiro insuficiente.");

return false;
}

state.money-=amount;

save();

return true;
}

// ÁUDIO PROCEDURAL

function unlockAudio(){

try{

const AudioClass=

window.AudioContext||
window.webkitAudioContext;

if(!AudioClass)return;

if(!audio){

audio=new AudioClass();
}

if(audio.state==="suspended"){

audio.resume().catch(()=>{});
}

}catch(error){}
}

function tone(
frequency,
duration=.1,
volume=.055,
delay=0,
type="sine"
){

if(!audio||audio.state!=="running"){
return;
}

try{

const oscillator=audio.createOscillator();

const gain=audio.createGain();

const start=audio.currentTime+delay;

oscillator.type=type;

oscillator.frequency.setValueAtTime(
frequency,start
);

gain.gain.setValueAtTime(
.0001,start
);

gain.gain.exponentialRampToValueAtTime(
volume,start+.012
);

gain.gain.exponentialRampToValueAtTime(
.0001,start+duration
);

oscillator.connect(gain);
gain.connect(audio.destination);

oscillator.start(start);

oscillator.stop(
start+duration+.025
);

oscillator.onended=()=>{

oscillator.disconnect();

gain.disconnect();
};

}catch(error){}
}

function playSound(name){

switch(name){

case "coin":

tone(880,.13,.055);
tone(1320,.19,.045,.08);

break;

case "checkpoint":

tone(580,.11,.045);
tone(830,.16,.045,.07);

break;

case "start":

tone(440,.15,.05);
tone(660,.18,.05,.13);
tone(880,.27,.06,.26);

break;

case "victory":

tone(523,.2,.055);
tone(659,.2,.055,.13);
tone(784,.2,.055,.26);
tone(1046,.4,.055,.39);

break;

case "failed":

tone(
350,.21,.045,0,"triangle"
);

tone(
220,.32,.045,.16,"triangle"
);

break;
}
}

// MATERIAIS

function setupMaterials(){

materials.gold=
new T.MeshStandardMaterial({

color:0xe8a928,

roughness:.28,

metalness:.69,

emissive:0x805008,

emissiveIntensity:.26

});

materials.goldLight=
new T.MeshStandardMaterial({

color:0xffda6a,

roughness:.26,

metalness:.61,

emissive:0xa27010,

emissiveIntensity:.34

});

materials.goldDark=
new T.MeshStandardMaterial({

color:0x9d650f,

roughness:.38,

metalness:.67

});

materials.marker=
new T.MeshStandardMaterial({

color:0x45ceef,

emissive:0x159fc4,

emissiveIntensity:.87,

roughness:.34,

metalness:.21

});

materials.markerInside=
new T.MeshBasicMaterial({

color:0xc0f1ff,

transparent:true,

opacity:.74,

depthWrite:false

});

materials.beacon=
new T.MeshBasicMaterial({

color:0x5edbff,

transparent:true,

opacity:.085,

depthWrite:false,

side:T.DoubleSide

});

materials.ground=
new T.MeshBasicMaterial({

color:0x73dcff,

transparent:true,

opacity:.62,

depthWrite:false,

side:T.DoubleSide,

polygonOffset:true,

polygonOffsetFactor:-2

});
}

// TEXTURA DAS MOEDAS

function createCoinTexture(){

return U.engine.texture(
256,(c,s)=>{

const center=s/2;

const gradient=c.createRadialGradient(
92,75,8,
128,128,136
);

gradient.addColorStop(
0,"#ffe8a2"
);

gradient.addColorStop(
.55,"#efb842"
);

gradient.addColorStop(
1,"#b07817"
);

c.fillStyle=gradient;

c.fillRect(0,0,s,s);

c.strokeStyle="#ffdd7b";

c.lineWidth=9;

c.beginPath();

c.arc(
center,center,112,
0,TAU
);

c.stroke();

c.strokeStyle="#ae701c";

c.lineWidth=4;

c.beginPath();

c.arc(
center,center,100,
0,TAU
);

c.stroke();

// Emblema de Costa Aurora

c.textAlign="center";

c.textBaseline="middle";

c.font="900 112px Arial";

c.fillStyle="#986011";

c.fillText(
"CA",130,133,180
);

c.fillStyle="#fff0aa";

c.fillText(
"CA",126,126,180
);

c.font="bold 16px Arial";

c.fillStyle="#86560e";

c.fillText(
"COSTA AURORA",
128,202,167
);

// Marcas de cunhagem

for(let i=0;i<32;i++){

const a=i/32*TAU;

c.fillStyle="#ffe190";

c.beginPath();

c.arc(

center+Math.cos(a)*118,

center+Math.sin(a)*118,

2.1,0,TAU

);

c.fill();
}

});
}

// MODELAGEM DAS MOEDAS

function setupCoinGeometry(){

coinGeometry=
new T.CylinderGeometry(
.69,.69,.145,32
);

coinDiscGeometry=
new T.CircleGeometry(
.62,32
);

coinEdgeGeometry=
new T.TorusGeometry(
.653,.045,8,32
);

materials.coinFace=
new T.MeshStandardMaterial({

map:createCoinTexture(),

roughness:.39,

metalness:.47,

emissive:0x734704,

emissiveIntensity:.18,

side:T.DoubleSide

});
}

function createCoin(id,x,z){

const coin=new T.Group();

coin.name="AuroraCoin_"+id;

// Corpo metálico

const metal=new T.Mesh(
coinGeometry,
materials.gold
);

metal.rotation.x=PI/2;

coin.add(metal);

// Faces

for(const side of [-1,1]){

const face=new T.Mesh(
coinDiscGeometry,
materials.coinFace
);

face.position.z=side*.076;

if(side===-1){

face.rotation.y=PI;
}

coin.add(face);

// Borda dourada

const edge=new T.Mesh(
coinEdgeGeometry,
materials.goldLight
);

edge.position.z=side*.064;

edge.userData.minDetail=1;

edge.visible=U.graphics.detail>=1;

coin.add(edge);
}

coin.position.set(
x,1.45,z
);

coin.userData={

id,

type:"coin",

baseY:1.45,

phase:id*.79,

collected:
state.collectedIds.has(id)

};

coin.visible=!coin.userData.collected;

scene.add(coin);

collectibles.push(coin);

return coin;
}

// EFEITO DE COLETA REUTILIZÁVEL

function setupEffects(){

effectGeometry=
new T.TorusGeometry(
.72,.048,6,24
);

effectMaterial=
new T.MeshBasicMaterial({

color:0xffdb72,

transparent:true,

opacity:.85,

depthWrite:false

});

for(let i=0;i<4;i++){

const mesh=new T.Mesh(

effectGeometry,

effectMaterial.clone()

);

mesh.visible=false;

scene.add(mesh);

effects.push({

mesh,

life:0,

duration:.42

});
}
}

function spawnEffect(coin){

let item=effects.find(
e=>e.life<=0
);

if(!item){
item=effects[0];
}

item.life=item.duration;

item.mesh.position.copy(
coin.position
);

item.mesh.rotation.copy(
coin.rotation
);

item.mesh.scale.setScalar(1);

item.mesh.material.opacity=.85;

item.mesh.visible=true;
}

function updateEffects(dt){

for(const effect of effects){

if(effect.life<=0)continue;

effect.life=Math.max(
0,effect.life-dt
);

const progress=

1-effect.life/effect.duration;

effect.mesh.position.y+=dt*1.4;

effect.mesh.scale.setScalar(

1+progress*.78

);

effect.mesh.material.opacity=

.85*(1-progress);

effect.mesh.rotation.y+=dt*3.2;

if(effect.life<=0){

effect.mesh.visible=false;
}
}
}

// COLETA

function collect(coin){

if(
!coin||
coin.userData.collected
)return false;

const id=coin.userData.id;

if(state.collectedIds.has(id)){
return false;
}

spawnEffect(coin);

coin.userData.collected=true;

coin.visible=false;

state.collectedIds.add(id);

state.collected=
state.collectedIds.size;

state.money+=settings.coinReward;

save();

playSound("coin");

vibrate(22);

if(state.collected===settings.coinCount){

notify(

"Todas as moedas coletadas! • +$500",

3800

);

}else{

notify(

"+$500 • Moeda "+

state.collected+

"/"+settings.coinCount,

1650

);
}

return true;
}

function updateCoins(dt,target){

if(!target)return;

const p=target.position||target;

const radius2=
settings.coinRadius*
settings.coinRadius;

for(const coin of collectibles){

if(
coin.userData.collected||
!coin.visible
)continue;

const dx=p.x-coin.position.x;
const dz=p.z-coin.position.z;

const distance2=dx*dx+dz*dz;

if(distance2<radius2){

collect(coin);

continue;
}

// Animação somente na região próxima

if(distance2>110*110)continue;

coin.rotation.y=

time*1.62+
coin.userData.phase;

coin.rotation.z=

Math.sin(
time*1.2+
coin.userData.phase
)*.065;

coin.position.y=

coin.userData.baseY+

Math.sin(
time*3+
coin.userData.phase
)*.18;
}
}

// CHECKPOINT TRIDIMENSIONAL

function createMarker(){

marker=new T.Group();

marker.name="RaceCheckpoint";

// Anel principal

ring=new T.Mesh(

new T.TorusGeometry(
3.5,.115,10,56
),

materials.marker
);

ring.position.y=2.15;

marker.add(ring);

// Anel secundário

innerRing=new T.Mesh(

new T.TorusGeometry(
3.29,.034,6,48
),

materials.markerInside
);

innerRing.position.y=2.15;

marker.add(innerRing);

// Indicação vertical

beacon=new T.Mesh(

new T.CylinderGeometry(
2.8,3.25,11,28,1,true
),

materials.beacon

);

beacon.position.y=5.55;

marker.add(beacon);

// Círculo no chão

groundRing=new T.Mesh(

new T.RingGeometry(
3.1,3.38,48
),

materials.ground

);

groundRing.rotation.x=-PI/2;

groundRing.position.y=.045;

marker.add(groundRing);

scene.add(marker);

moveMarker();
}

function moveMarker(){

if(!marker)return;

const index=state.checkpointIndex;

const target=route[index];

if(!target){

marker.visible=false;

return;
}

const previous=

index===0?

{x:0,z:5}:

route[index-1];

const dx=target.x-previous.x;
const dz=target.z-previous.z;

marker.position.set(

target.x,

0,

target.z

);

marker.rotation.y=
Math.atan2(dx,dz);

marker.visible=state.cooldown<=0;
}

// ANIMAÇÃO DO CHECKPOINT

function animateMarker(){

if(!marker||!marker.visible)return;

const pulse=
Math.sin(time*2.65);

materials.marker.emissiveIntensity=

.85+pulse*.13;

materials.markerInside.opacity=

.64+pulse*.11;

materials.beacon.opacity=

.075+pulse*.018;

materials.ground.opacity=

.59+pulse*.08;

innerRing.scale.setScalar(

1+pulse*.016

);

groundRing.scale.setScalar(

1+pulse*.021

);
}

// INÍCIO DA CORRIDA

function startRace(){

if(
state.racing||
state.cooldown>0
)return false;

state.racing=true;

state.raceTime=
settings.raceDuration;

state.checkpointIndex=1;

state.finishTime=0;

moveMarker();

playSound("start");

vibrate(38);

notify(

"Circuito Costa Aurora • 75 segundos!",

2600

);

return true;
}

// PASSAGEM PELO CHECKPOINT

function checkpointReached(){

if(!state.racing)return;

if(
state.checkpointIndex>=route.length-1
){

finishRace();

return;
}

state.checkpointIndex++;

moveMarker();

playSound("checkpoint");

vibrate(18);

const remaining=

route.length-state.checkpointIndex;

if(remaining===1){

notify(

"Último checkpoint!",

1800

);

}else{

notify(

"Checkpoint • Faltam "+remaining,

1200

);
}
}

// VITÓRIA

function finishRace(){

if(!state.racing)return;

state.finishTime=

settings.raceDuration-
state.raceTime;

const record=

state.bestTime===null||

state.finishTime<state.bestTime;

if(record){

state.bestTime=state.finishTime;
}

state.racing=false;

state.wins++;

state.money+=settings.raceReward;

state.raceTime=0;

state.checkpointIndex=0;

state.cooldown=4;

save();

moveMarker();

playSound("victory");

vibrate(65);

const result=

state.finishTime.toFixed(2)+
"s • +$2.500";

notify(

record?

"NOVO RECORDE! "+result:

"CORRIDA CONCLUÍDA! "+result,

4200

);
}

// DERROTA

function failRace(){

if(!state.racing)return;

state.racing=false;

state.raceTime=0;

state.checkpointIndex=0;

state.cooldown=3;

moveMarker();

playSound("failed");

vibrate(40);

notify(

"Tempo esgotado! Tente novamente.",

3200

);
}

// REINICIAR EVENTO

function resetRace(){

state.racing=false;

state.raceTime=0;

state.checkpointIndex=0;

state.cooldown=0;

state.finishTime=0;

promptCooldown=0;

moveMarker();
}

// ATUALIZAÇÃO DA CORRIDA

function updateRace(
dt,target,activeCar
){

if(!target)return;

if(promptCooldown>0){

promptCooldown=Math.max(
0,promptCooldown-dt
);
}

if(state.cooldown>0){

state.cooldown=Math.max(
0,state.cooldown-dt
);

if(state.cooldown===0){

moveMarker();
}

return;
}

if(state.racing){

state.raceTime=Math.max(

0,

state.raceTime-dt

);

if(state.raceTime<=0){

failRace();

return;
}
}

const goal=
route[state.checkpointIndex];

if(!goal)return;

const p=target.position||target;

const dx=p.x-goal.x;
const dz=p.z-goal.z;

const distance2=dx*dx+dz*dz;

const radius=settings.checkpointRadius;

// Orientação para o jogador a pé

if(!activeCar){

if(
!state.racing&&
distance2<9*9&&
promptCooldown<=0
){

notify(

"Entre em um carro para iniciar a corrida.",

2400

);

promptCooldown=6;
}

return;
}

if(distance2>=radius*radius)return;

if(!state.racing){

startRace();

}else{

checkpointReached();
}
}

// INFORMAÇÕES PARA O HUD

function getCheckpoint(){

if(state.cooldown>0)return null;

return route[state.checkpointIndex]||null;
}

function getHUDData(){

return {

money:state.money,

collected:state.collected,

totalCoins:settings.coinCount,

collectibles,

checkpoint:getCheckpoint(),

racing:state.racing,

raceTime:state.raceTime,

checkpointIndex:
state.checkpointIndex+1,

routeLength:route.length,

wins:state.wins,

bestTime:state.bestTime

};
}

function getProgress(){

return {

money:state.money,

coins:state.collected,

totalCoins:settings.coinCount,

wins:state.wins,

bestTime:state.bestTime

};
}

// QUALIDADE GRÁFICA

function applyQuality(){

if(!initialized)return;

const low=U.qualityIndex===0;

materials.gold.metalness=

low?.36:.69;

materials.goldLight.metalness=

low?.32:.61;

materials.coinFace.metalness=

low?.24:.47;

materials.gold.needsUpdate=true;

materials.goldLight.needsUpdate=true;

materials.coinFace.needsUpdate=true;

for(const coin of collectibles){

for(const child of coin.children){

if(child.userData.minDetail!==undefined){

child.visible=

child.userData.minDetail<=
U.graphics.detail;
}
}
}

if(beacon){

beacon.visible=!low;
}

if(innerRing){

innerRing.visible=!low;
}
}

// REINICIAR EVENTOS
// Preserva dinheiro e progresso

function reset(){

resetRace();

for(const effect of effects){

effect.life=0;

effect.mesh.visible=false;
}
}

// ATUALIZAÇÃO PRINCIPAL

function update(
dt,target,activeCar=null
){

if(!initialized||!target)return;

if(!Number.isFinite(dt)||dt<=0){
return;
}

time+=dt;

updateCoins(dt,target);

updateEffects(dt);

updateRace(
dt,target,activeCar
);

animateMarker();
}

// INICIALIZAÇÃO

function init(){

if(initialized)return;

if(!U.scene){

throw new Error(

"Inicialize o motor antes das missões"

);
}

scene=U.scene;

load();

setupMaterials();

setupCoinGeometry();

setupEffects();

for(let i=0;i<coinPositions.length;i++){

const point=coinPositions[i];

createCoin(

i,

point[0],

point[1]

);
}

createMarker();

initialized=true;

const previousQuality=
U.onQualityChange;

U.onQualityChange=function(profile){

if(typeof previousQuality==="function"){

previousQuality(profile);
}

applyQuality();

};

applyQuality();

// Liberação de áudio por gesto do usuário

window.addEventListener(

"pointerdown",

unlockAudio,

{passive:true}

);

window.addEventListener(

"keydown",

unlockAudio

);

console.log(

"Urban Life 3D | Missões inicializadas:",

collectibles.length,

"moedas e",

route.length,

"pontos de corrida"

);
}

// API PÚBLICA

U.missions={

init,

update,

reset,

resetRace,

save,

getHUDData,

getProgress,

getCheckpoint,

addMoney,

spendMoney,

unlockAudio,

applyQuality,

state,

settings,

route,

collectibles,

get marker(){

return marker;
}

};

U.modules.missions=true;

console.log(

"Urban Life 3D | Missions V7 carregado"

);

})(window.Urban);
