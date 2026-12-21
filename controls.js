// URBAN LIFE 3D V7
// DYNAMIC HUD — COSTA AURORA
// MOBILE LANDSCAPE EDITION

(function(U){

"use strict";

let initialized=false;
let root;
let actions={};

let driving=false;
let paused=false;
let nearCar=false;
let noticeTimer=0;
let notificationId=0;

let map;
let ctx;
let mapTimer=0;
let hudTimer=0;

let joyPointer=null;
let joyX=0;
let joyY=0;

let controlScale=1;
let opacity=.84;
let vibration=true;

const held=new Map();
const keyboard=new Set();

const keys={
w:false,
a:false,
s:false,
d:false,
shift:false,
space:false
};

const input={
forward:0,
turn:0,
boost:false,
drift:false,
jump:false,
sprint:false
};

const $=id=>document.getElementById(id);

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// ÍCONES VETORIAIS

function icon(name){

const paths={

left:
'<path d="M15 5L8 12L15 19"/>',

right:
'<path d="M9 5L16 12L9 19"/>',

camera:
'<path d="M3 7H7L9 4H15L17 7H21V20H3Z"/>'+
'<circle cx="12" cy="13" r="4"/>',

settings:
'<circle cx="12" cy="12" r="4"/>'+
'<circle cx="12" cy="12" r="8"/>'+
'<path d="M12 2V5M12 19V22M2 12H5M19 12H22'+
'M5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5"/>',

horn:
'<path d="M3 10H8L17 5V19L8 14H3Z"/>'+
'<path d="M8 14L10 21H6L5 14M20 8Q24 12 20 16"/>',

car:
'<path d="M3 12L6 5H18L21 12V19H3Z"/>'+
'<path d="M3 12H21M5 19V21M19 19V21"/>'+
'<circle cx="7" cy="15" r="1"/>'+
'<circle cx="17" cy="15" r="1"/>',

exit:
'<path d="M10 3H4V21H10M13 6L20 12L13 18M8 12H20"/>',

jump:
'<path d="M12 20V4M5 11L12 4L19 11M5 21H19"/>',

run:
'<circle cx="15" cy="4" r="2"/>'+
'<path d="M12 8L9 14L15 16L17 22M9 14L5 21'+
'M12 8L17 12L21 11M12 8L7 7L3 11"/>',

nitro:
'<path d="M14 2L4 14H11L9 22L20 9H13Z"/>',

drift:
'<path d="M5 13L7 6H17L19 13V17H5Z"/>'+
'<path d="M5 13H19M7 20Q3 21 5 23'+
'M17 20Q13 21 15 23"/>',

pedal:
'<rect x="5" y="2" width="14" height="20" rx="3"/>'+
'<path d="M9 6V18M12 6V18M15 6V18"/>',

pause:
'<path d="M8 5V19M16 5V19"/>'

};

return (
'<svg viewBox="0 0 24 24" fill="none" '+
'stroke="currentColor" stroke-width="2" '+
'stroke-linecap="round" stroke-linejoin="round">'+
(paths[name]||"")+
'</svg>'
);
}

// CONFIGURAÇÕES LOCAIS

function loadPreferences(){

try{

const raw=localStorage.getItem("urbanHUD7");

if(!raw)return;

const data=JSON.parse(raw);

if(Number.isFinite(data.scale)){
controlScale=clamp(data.scale,.8,1.2);
}

if(Number.isFinite(data.opacity)){
opacity=clamp(data.opacity,.4,1);
}

vibration=data.vibration!==false;

}catch(e){}
}

function savePreferences(){

try{

localStorage.setItem(
"urbanHUD7",
JSON.stringify({
scale:controlScale,
opacity,
vibration
})
);

}catch(e){}
}

function applyPreferences(){

root.style.setProperty(
"--hudOpacity",String(opacity)
);

root.style.setProperty(
"--controlScale",String(controlScale)
);

savePreferences();
}

function vibrate(duration=15){

if(!vibration)return;

try{

if(navigator.vibrate){
navigator.vibrate(duration);
}

}catch(e){}
}

// ESTILO VISUAL

function installStyles(){

const style=document.createElement("style");

style.textContent=`

#hud{

--gold:#ffc66b;
--blue:#61d8ff;
--hudOpacity:.84;
--controlScale:1;

--unit:clamp(48px,15.5vh,78px);
--mapSize:clamp(76px,24vh,132px);

--left:max(13px,env(safe-area-inset-left));
--right:max(13px,env(safe-area-inset-right));
--bottom:max(12px,env(safe-area-inset-bottom));

font-family:Arial,sans-serif;

color:#fff;

z-index:30;

overflow:hidden;
}

#hud *{
box-sizing:border-box;
-webkit-user-select:none;
user-select:none;
-webkit-touch-callout:none;
}

#hud [hidden]{
display:none!important;
}

#hud button{

display:flex;
align-items:center;
justify-content:center;

padding:0;
margin:0;

color:white;

font-family:inherit;

background:
linear-gradient(145deg,
rgba(40,50,60,.78),
rgba(9,15,22,.75));

border:1px solid rgba(255,255,255,.29);

box-shadow:
0 4px 13px #0003,
inset 0 1px 0 #ffffff16;

touch-action:none;

transition:
background .08s,
border-color .08s,
box-shadow .08s;

pointer-events:auto;
}

#hud button svg{

width:48%;
height:48%;

pointer-events:none;

filter:drop-shadow(0 2px 2px #0005);
}

#hud button.pressed,
#hud button:active{

background:rgba(224,154,51,.78);

border-color:#ffe8bc;

box-shadow:
0 0 16px #ffbd5140,
inset 0 2px 8px #0004;
}

#hud .glass{

background:
linear-gradient(135deg,
#101b26dc,
#0c141c9c);

border:1px solid #ffffff22;

box-shadow:0 4px 16px #0002;

border-radius:15px;
}

#hud .round{
border-radius:50%;
}

#hud .controlGroup{

opacity:var(--hudOpacity);

transform:scale(var(--controlScale));

transform-origin:bottom right;
}

#hud .leftGroup{
transform-origin:bottom left;
}

#hud .tinyLabel{

font-size:9px;
font-weight:700;
letter-spacing:1.2px;

color:#ffffffb0;
}

//

// INFORMAÇÕES DO JOGADOR

#playerInfo{

position:absolute;

top:max(12px,env(safe-area-inset-top));
left:var(--left);

padding:9px 14px;

min-width:115px;
}

#money{

font-size:clamp(15px,3.6vh,23px);

font-weight:900;

letter-spacing:.4px;

color:#fff;

font-variant-numeric:tabular-nums;
}

#money::first-letter{
color:#8de7ae;
}

#coinRow{

display:flex;
align-items:center;

gap:6px;

margin-top:5px;
}

#coinSymbol{

width:13px;
height:13px;

border:2px solid #ffe5a4;

border-radius:50%;

background:#e8aa33;

box-shadow:0 0 7px #e6aa3540;
}

#coins{

font-size:12px;
font-weight:700;

color:#ffdb93;
}

#fps{

font-size:10px;

color:#b6d5e3;

margin-left:8px;
}

#locationBox{

position:absolute;

top:max(14px,env(safe-area-inset-top));
left:50%;

transform:translateX(-50%);

text-align:center;

max-width:42vw;
}

#location{

font-size:clamp(11px,2.8vh,17px);

font-weight:700;

letter-spacing:1.2px;

text-transform:uppercase;

text-shadow:0 2px 5px #000;
}

#vehicleName{

margin-top:4px;

font-size:11px;

font-weight:700;

letter-spacing:1px;

color:var(--gold);

text-shadow:0 2px 4px #000;
}

#race{

display:none;

margin-top:7px;

padding:6px 12px;

border-radius:20px;

font-size:12px;

font-weight:700;

color:#c2edff;

background:#102532bb;

border:1px solid #77d7ff66;
}

#tools{

position:absolute;

right:var(--right);

top:max(12px,env(safe-area-inset-top));

display:flex;

gap:8px;

opacity:var(--hudOpacity);
}

#hud #tools button{

width:clamp(36px,10vh,50px);
height:clamp(36px,10vh,50px);

border-radius:50%;
}

#hud #horn{
display:none;
}

#hud.driving #horn{
display:flex;
}

//

// MINIMAPA

#mapFrame{

position:absolute;

left:var(--left);

bottom:var(--bottom);

width:var(--mapSize);
height:var(--mapSize);

border:2px solid #ffffff91;

border-radius:50%;

overflow:hidden;

background:#26313a;

box-shadow:
0 5px 18px #0007,
0 0 0 4px #10182180;
}

#map{

width:100%;
height:100%;

display:block;
}

#north{

position:absolute;
top:4px;
left:50%;

transform:translateX(-50%);

font-size:10px;

font-weight:900;

color:white;

text-shadow:0 1px 4px #000;
}

//

// JOYSTICK

#joystick{

position:absolute;

left:calc(var(--left) + var(--mapSize) + 16px);

bottom:calc(var(--bottom) + 12px);

width:calc(var(--unit) * 1.85);
height:calc(var(--unit) * 1.85);

border-radius:50%;

pointer-events:auto;

touch-action:none;

background:
radial-gradient(circle,
#ffffff08 20%,
#111d2985 75%);

border:2px solid #ffffff48;

box-shadow:
inset 0 0 20px #0003,
0 4px 15px #0002;
}

#joystick::before{

content:"";

position:absolute;

inset:20%;

border:1px dashed #ffffff3b;

border-radius:50%;
}

#joyKnob{

position:absolute;

width:43%;
height:43%;

top:28.5%;
left:28.5%;

border:2px solid #ffffff9c;

border-radius:50%;

background:
linear-gradient(
145deg,
#ffffff70,
#8e9eac85
);

box-shadow:0 3px 14px #0005;

pointer-events:none;
}

#joystick.active{

border-color:#ffcb76aa;

background:#172b3c88;
}

#joystick.active #joyKnob{

background:#e8ac55aa;

border-color:#ffe3ac;
}

#joyMark{

position:absolute;

top:5px;
left:50%;

transform:translateX(-50%);

color:#ffffff94;

font-size:12px;
}

//

// DIREÇÃO DO CARRO

#steer{

position:absolute;

display:none;

left:calc(var(--left) + var(--mapSize) + 14px);

bottom:calc(var(--bottom) + 14px);

gap:9px;
}

#hud #steer button{

width:var(--unit);
height:var(--unit);

border-radius:22px;
}

#hud #steer svg{

width:59%;
height:59%;
}

#hud.driving #steer{
display:flex;
}

#hud.driving #joystick{
display:none;
}

//

// AÇÕES A PÉ

#footActions{

position:absolute;

right:var(--right);
bottom:var(--bottom);

display:flex;

align-items:flex-end;

gap:12px;
}

#hud #footActions button{

width:var(--unit);
height:var(--unit);

border-radius:50%;

flex-direction:column;

gap:3px;
}

#hud #sprint{

width:calc(var(--unit) * 1.23);
height:calc(var(--unit) * 1.23);

border-color:#ffcc7780;
}

#hud #footActions small,
#hud #carActions small{

font-size:clamp(8px,2.1vh,11px);

letter-spacing:.3px;

pointer-events:none;
}

#hud.driving #footActions{
display:none;
}

//

// PEDAL E FREIO

#carActions{

position:absolute;

display:none;

right:var(--right);
bottom:var(--bottom);

grid-template-columns:
var(--unit)
var(--unit);

grid-template-rows:
calc(var(--unit) * .84)
calc(var(--unit) * 1.34);

gap:10px;
}

#hud.driving #carActions{
display:grid;
}

#hud #carActions button{

flex-direction:column;

gap:3px;

border-radius:18px;
}

#hud #carActions #drift,
#hud #carActions #nitro{

width:calc(var(--unit) * .84);
height:calc(var(--unit) * .84);

justify-self:center;

border-radius:50%;
}

#hud #nitro{

color:#8ce4ff;

border-color:#62c9f099;

background:#103049a8;
}

#hud #nitro.pressed{

background:#168abbbd;

box-shadow:0 0 20px #40cfff50;
}

#hud #drift{
color:#ffda94;
}

#hud #gas{

border-color:#ffffff70;

background:
linear-gradient(
160deg,
#526273aa,
#19242fca
);
}

#hud #gas.pressed{

background:#388c65bd;

border-color:#87efb8;
}

#hud #brake{

color:#ffd8d8;

border-color:#ffaaa64f;
}

#hud #brake.pressed{

background:#ae3a3abf;

border-color:#ff9d9d;
}

#hud #gas svg,
#hud #brake svg{

width:54%;
height:57%;
}

//

// ENTRAR E SAIR

#hud #enter{

position:absolute;

right:var(--right);

bottom:calc(
var(--bottom) +
var(--unit) * 1.5
);

height:43px;

padding:0 15px;

gap:8px;

font-size:12px;

font-weight:800;

letter-spacing:.5px;

border-radius:22px;

color:#ffe4ae;

background:#211d15d0;

border-color:#ffbe5e99;

opacity:var(--hudOpacity);
}

#hud #enter svg{

width:23px;
height:23px;
}

#hud.driving #enter{

bottom:calc(
var(--bottom) +
var(--unit) * 2.5 *
var(--controlScale) + 7px
);
}

//

// VELOCÍMETRO DIGITAL

#speedBox{

position:absolute;

bottom:calc(var(--bottom) + 2px);

left:50%;

transform:translateX(-50%);

display:none;

min-width:126px;

padding:9px 17px 12px;

text-align:center;

background:
linear-gradient(
0deg,
#08131ee0,
#0f1b2590
);

border:1px solid #ffffff23;

border-radius:18px;
}

#hud.driving #speedBox{
display:block;
}

#speedLine{

display:flex;

align-items:baseline;

justify-content:center;

gap:7px;
}

#speed{

font-size:clamp(27px,8.2vh,52px);

font-weight:900;

font-style:italic;

line-height:1;

font-variant-numeric:tabular-nums;
}

#gear{

display:inline-flex;

align-items:center;

justify-content:center;

min-width:25px;

padding:3px 5px;

font-weight:900;

font-size:12px;

background:#ffffff17;

border-radius:6px;

color:#ffd489;
}

#speedUnit{

font-size:9px;

letter-spacing:2px;

color:#c0cdd7;

margin-top:4px;
}

#energy{

height:5px;

width:100%;

margin-top:8px;

background:#ffffff1e;

border-radius:5px;

overflow:hidden;
}

#fill{

width:100%;
height:100%;

background:
linear-gradient(
90deg,
#2e93cc,
#82e5ff
);

border-radius:5px;
}

#nitroLabel{

margin-top:4px;

font-size:9px;

letter-spacing:2px;

color:#8fdcff;
}

//

// NOTIFICAÇÕES

#notice{

position:absolute;

top:28%;
left:50%;

transform:translate(-50%,-5px);

max-width:55vw;

padding:10px 19px;

font-size:13px;

font-weight:700;

text-align:center;

color:white;

background:#101b27dd;

border:1px solid #ffffff29;

border-radius:25px;

opacity:0;

transition:
opacity .2s,
transform .2s;

pointer-events:none;
}

#notice.show{

transform:translate(-50%,0);

opacity:1;
}

//

// CONFIGURAÇÕES

#menu{

position:absolute;

inset:0;

display:flex;

align-items:center;

justify-content:center;

background:#020811bd;

pointer-events:auto;

z-index:100;
}

#menuPanel{

width:min(530px,92vw);

max-height:92dvh;

overflow:auto;

overscroll-behavior:contain;

touch-action:pan-y;

padding:18px;

border-radius:20px;

background:#101d2bf7;

border:1px solid #ffffff2e;

box-shadow:0 12px 40px #0006;
}

#menuPanel h2{

font-size:20px;

margin:0 0 5px;

color:#ffcd7b;
}

#menuPanel p{

font-size:12px;

color:#adbdca;

margin:5px 0 12px;
}

#menuPanel label{

display:flex;

align-items:center;

justify-content:space-between;

gap:14px;

padding:9px 0;

font-size:13px;

font-weight:600;

border-bottom:1px solid #ffffff12;
}

#menuPanel input,
#menuPanel select{

pointer-events:auto;

accent-color:#e9ac4f;

touch-action:auto;
}

#menuPanel input[type=range]{

width:43%;
}

#quality{

padding:8px 15px;

border:1px solid #ffffff30;

border-radius:8px;

background:#26384a;

color:white;
}

#menuButtons{

display:grid;

grid-template-columns:1fr 1fr;

gap:9px;

margin-top:12px;
}

#hud #menuButtons button{

min-height:40px;

padding:9px;

font-size:12px;
}

#hud #resume{

grid-column:1/-1;

background:linear-gradient(
110deg,
#d99031,
#b66b25
);
}

#graphicsInfo{

font-size:11px;

color:#b5d6e7;

line-height:1.6;

margin-top:10px;
}

//

// TELAS COM POUCA ALTURA

@media(max-height:390px){

#hud{

--unit:clamp(44px,14.8vh,57px);

--mapSize:clamp(67px,22vh,86px);

--bottom:8px;
}

#playerInfo{

padding:7px 10px;

min-width:100px;

top:8px;
}

#locationBox{
top:9px;
}

#tools{
top:8px;
}

#hud #enter{

height:35px;

font-size:10px;
}

#speedBox{

padding:7px 12px;

min-width:107px;
}

#speedUnit{
margin-top:2px;
}

#nitroLabel{
display:none;
}

#hud #carActions{
gap:7px;
}

#menuPanel{
padding:13px;
}

#menuPanel label{
padding:7px 0;
}
}

@media(max-width:690px){

#hud{

--left:9px;
--right:9px;
}

#steer{

left:calc(
var(--left) + var(--mapSize) + 8px
);

gap:6px;
}

#joystick{

left:calc(
var(--left) + var(--mapSize) + 10px
);
}

#hud #tools button{

width:35px;
height:35px;
}

#tools{
gap:5px;
}

#location{

font-size:10px;

letter-spacing:.5px;
}

#fps{
display:none;
}

#speedBox{
min-width:94px;
}

#locationBox{
max-width:36vw;
}
}

`.replace(/^\s*\/\/.*$/gm,"");

document.head.appendChild(style);
}

// CONSTRUÇÃO DO HUD

function buildHUD(){

root.innerHTML=`

<div id="playerInfo" class="glass">

<div id="money">$ 0</div>

<div id="coinRow">

<span id="coinSymbol"></span>

<span id="coins">0/20</span>

<span id="fps">-- FPS</span>

</div>
</div>

<div id="locationBox">

<div id="location">
Costa Aurora
</div>

<div id="vehicleName"></div>

<div id="race"></div>

</div>

<div id="tools">

<button id="horn"
aria-label="Buzina">
${icon("horn")}
</button>

<button id="camera"
aria-label="Alternar câmera">
${icon("camera")}
</button>

<button id="settings"
aria-label="Configurações">
${icon("settings")}
</button>

</div>

<div id="mapFrame">

<canvas id="map"
width="256"
height="256"></canvas>

<div id="north">N</div>

</div>

<div id="joystick"
class="controlGroup leftGroup">

<div id="joyMark">▲</div>

<div id="joyKnob"></div>

</div>

<div id="steer"
class="controlGroup leftGroup">

<button data-key="a"
aria-label="Virar à esquerda">
${icon("left")}
</button>

<button data-key="d"
aria-label="Virar à direita">
${icon("right")}
</button>

</div>

<div id="footActions"
class="controlGroup">

<button id="jump"
data-key="space">
${icon("jump")}
<small>PULAR</small>
</button>

<button id="sprint"
data-key="shift">
${icon("run")}
<small>CORRER</small>
</button>

</div>

<div id="carActions"
class="controlGroup">

<button id="drift"
data-key="space">
${icon("drift")}
<small>DRIFT</small>
</button>

<button id="nitro"
data-key="shift">
${icon("nitro")}
<small>NITRO</small>
</button>

<button id="brake"
data-key="s">
${icon("pedal")}
<small>FREIO</small>
</button>

<button id="gas"
data-key="w">
${icon("pedal")}
<small>ACEL.</small>
</button>

</div>

<button id="enter" hidden>
${icon("car")}
<span>ENTRAR</span>
</button>

<div id="speedBox">

<div id="speedLine">

<span id="speed">000</span>

<span id="gear">N</span>

</div>

<div id="speedUnit">
KM/H
</div>

<div id="energy">
<div id="fill"></div>
</div>

<div id="nitroLabel">NITRO</div>

</div>

<div id="notice"></div>

<div id="menu" hidden>

<div id="menuPanel">

<h2>URBAN LIFE 3D</h2>

<p>COSTA AURORA • CONFIGURAÇÕES</p>

<label>
Qualidade gráfica
<select id="quality">

<option value="0">Baixo</option>
<option value="1">Médio</option>
<option value="2">Alto</option>
<option value="3">Extremo</option>

</select>
</label>

<label>
Tamanho dos controles

<input
id="sizeSlider"
type="range"
min="80"
max="120"
step="5"
value="100">

</label>

<label>
Visibilidade dos controles

<input
id="opacitySlider"
type="range"
min="40"
max="100"
step="5"
value="84">

</label>

<label>
Vibração

<input
id="vibration"
type="checkbox"
checked>

</label>

<label>
Mostrar FPS

<input
id="showFPS"
type="checkbox"
checked>

</label>

<div id="graphicsInfo"></div>

<div id="menuButtons">

<button id="reset">
REINICIAR POSIÇÃO
</button>

<button id="fullscreen">
TELA CHEIA
</button>

<button id="resume">
▶ CONTINUAR
</button>

</div>

</div>
</div>

`;

map=$("map");

ctx=map.getContext("2d");

$("quality").value=String(
U.qualityIndex??1
);

$("sizeSlider").value=
String(controlScale*100);

$("opacitySlider").value=
String(opacity*100);

$("vibration").checked=vibration;

try{

$("showFPS").checked=
localStorage.getItem("urbanFPS7")!=="false";

}catch(e){}

$("fps").hidden=!$("showFPS").checked;
}

// SISTEMA DE NOTIFICAÇÃO

function notify(text,duration=2200){

if(!initialized)return;

const el=$("notice");

notificationId++;

const id=notificationId;

clearTimeout(noticeTimer);

el.textContent=text;

el.classList.add("show");

noticeTimer=setTimeout(()=>{

if(id===notificationId){
el.classList.remove("show");
}

},duration);
}

// ESTADO DOS CONTROLES

function refreshKeys(){

for(const name of Object.keys(keys)){

keys[name]=keyboard.has(name);
}

for(const data of held.values()){

keys[data.key]=true;
}

const forward=
Number(keys.w)-Number(keys.s);

const turn=
Number(keys.a)-Number(keys.d);

input.forward=clamp(

forward+(driving?0:-joyY),

-1,1
);

input.turn=clamp(

turn+(driving?0:-joyX),

-1,1
);

input.boost=driving&&keys.shift;

input.drift=driving&&keys.space;

input.jump=!driving&&keys.space;

input.sprint=!driving&&keys.shift;

if(paused){

input.forward=0;
input.turn=0;
input.boost=false;
input.drift=false;
input.jump=false;
input.sprint=false;
}
}

// JOYSTICK ANALÓGICO

function moveJoystick(event){

if(joyPointer!==event.pointerId)return;

const base=$("joystick");

const rect=base.getBoundingClientRect();

const cx=rect.left+rect.width*.5;
const cy=rect.top+rect.height*.5;

let dx=event.clientX-cx;
let dy=event.clientY-cy;

const max=rect.width*.34;

const distance=Math.hypot(dx,dy);

if(distance>max){

dx=dx/distance*max;
dy=dy/distance*max;
}

const value=Math.min(
1,distance/max
);

const deadZone=.12;

if(value<deadZone){

joyX=0;
joyY=0;

}else{

const strength=
(value-deadZone)/(1-deadZone);

const length=Math.hypot(dx,dy)||1;

joyX=dx/length*strength;
joyY=dy/length*strength;
}

$("joyKnob").style.transform=
"translate("+
(dx/controlScale)+"px,"+
(dy/controlScale)+"px)";

refreshKeys();
}

function releaseJoystick(){

joyPointer=null;

joyX=0;
joyY=0;

const knob=$("joyKnob");

if(knob){

knob.style.transform="translate(0,0)";

$("joystick").classList.remove("active");
}

refreshKeys();
}

function bindJoystick(){

const base=$("joystick");

base.addEventListener(
"pointerdown",event=>{

if(paused||driving||!U.started)return;

if(joyPointer!==null)return;

event.preventDefault();

joyPointer=event.pointerId;

try{

base.setPointerCapture(
event.pointerId
);

}catch(e){}

base.classList.add("active");

moveJoystick(event);

});

base.addEventListener(
"pointermove",event=>{

if(event.pointerId===joyPointer){

event.preventDefault();

moveJoystick(event);
}
});

function release(event){

if(even
