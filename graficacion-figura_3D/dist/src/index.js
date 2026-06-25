import { Obj3D } from './Obj3D.js';
import { CvWireframe } from './CvWireFrame.js';


const canvas = document.getElementById('circlechart');
const graphics = canvas.getContext('2d');


const fileInput = document.getElementById('file-input');

const rotateButton = document.getElementById('rotate-fan');
const stopButton = document.getElementById('stop-fan');

const resetButton = document.getElementById('reset-view');


const eyeDown = document.getElementById('eyeDown');
const eyeUp = document.getElementById('eyeUp');
const eyeLeft = document.getElementById('eyeLeft');
const eyeRight = document.getElementById('eyeRight');


const incrDist = document.getElementById('incrDist');
const decrDist = document.getElementById('decrDist');


const fileContent = document.getElementById('contenido-archivo');
const statusText = document.getElementById('status-text');



let modelText = '';

let fanAngle = 0;

let fanRunning = false;

let animationId = 0;


let viewTheta = 0.30;

let viewPhi = 1.3;

let viewRhoFactor = 3;






// ===============================
// PARSER
// ===============================

function parseDat(content){


const lines =
content
.split(/\r?\n/)
.map(x=>x.trim())
.filter(Boolean);



const facesIndex =
lines.findIndex(
x=>x.toLowerCase()==='faces:'
);



const vertices =
lines.slice(0,facesIndex)
.map(line=>line.split(/\s+/))
.filter(p=>p.length>=4)
.map(p=>({

id:Number(p[0]),

x:Number(p[1]),

y:Number(p[2]),

z:Number(p[3])

}));



const faces =
lines.slice(facesIndex+1);



return {

vertices,

faces

};


}







// ===============================
// DETECTAR ASPAS POR POSICION
// ===============================

function getBladeIds(model){


const ids = new Set();



const maxZ =
Math.max(
...model.vertices.map(v=>v.z)
);



const minZ =
Math.min(
...model.vertices.map(v=>v.z)
);




model.vertices.forEach(v=>{


// zona delantera donde están las aspas

if(


v.z >
minZ + (maxZ-minZ)*0.55


&&


Math.abs(v.x) < 4


&&


Math.abs(v.y) < 4



){


ids.add(v.id);


}



});



console.log(
"Vertices de aspas encontrados:",
ids.size
);



return ids;


}









// ===============================
// GIRAR SOLO ASPAS
// ===============================

function rotateBlades(model,angle){



const bladeIds =
getBladeIds(model);



const rad =
angle*Math.PI/180;



return {


vertices:model.vertices.map(v=>{


if(
bladeIds.has(v.id)
){



return {


...v,



x:
v.x*Math.cos(rad)
-
v.y*Math.sin(rad),



y:
v.x*Math.sin(rad)
+
v.y*Math.cos(rad)



};



}



return v;



}),



faces:[
...model.faces
]



};



}








// ===============================
// CONVERTIR MODELO
// ===============================

function convert(model){


return {


vertices:model.vertices.map(v=>({


...v,


y:v.z,


z:v.y



})),


faces:[
...model.faces
]



};


}








// ===============================
// RENDER
// ===============================

function renderScene(){



if(!modelText)return;




let model =
parseDat(modelText);



model =
rotateBlades(
model,
fanAngle
);




const viewer =
convert(model);




const obj =
new Obj3D();



obj.read(



viewer.vertices

.map(v=>

`${v.id} ${v.x} ${v.y} ${v.z}`

)

.join('\n')

+

'\nFaces:\n'

+

viewer.faces.join('\n')



);



obj.theta=viewTheta;


obj.phi=viewPhi;



obj.rho =
Math.min(

obj.rhoMax,

Math.max(

obj.rhoMin,

obj.rhoMin*viewRhoFactor

)

);




const view =
new CvWireframe(
graphics,
canvas
);



view.setObj(obj);


view.paint();




statusText.textContent =

`Ventilador | Giro aspas ${Math.round(fanAngle)}°`;



}








// ===============================
// ANIMACION
// ===============================

function animateFan(){



if(!fanRunning)return;



fanAngle += 10;



renderScene();



animationId =
requestAnimationFrame(animateFan);



}







// ===============================
// BOTONES
// ===============================


rotateButton.addEventListener(
'click',
()=>{


fanRunning=true;


animateFan();



});






stopButton.addEventListener(
'click',
()=>{


fanRunning=false;


cancelAnimationFrame(animationId);



});







resetButton.addEventListener(
'click',
()=>{


fanRunning=false;


fanAngle=0;



viewTheta=0.30;


viewPhi=1.3;


viewRhoFactor=3;



renderScene();



});








// ===============================
// CAMARA
// ===============================


function updateView(a,b,c){


viewTheta+=a;


viewPhi+=b;


viewRhoFactor*=c;



renderScene();



}



eyeDown.onclick =
()=>updateView(0,0.1,1);


eyeUp.onclick =
()=>updateView(0,-0.1,1);


eyeLeft.onclick =
()=>updateView(-0.1,0,1);


eyeRight.onclick =
()=>updateView(0.1,0,1);



incrDist.onclick =
()=>updateView(0,0,1.2);



decrDist.onclick =
()=>updateView(0,0,0.85);









// ===============================
// CARGAR ARCHIVO
// ===============================


fileInput.addEventListener(
'change',
()=>{


const file =
fileInput.files[0];



if(!file)return;



const reader =
new FileReader();




reader.onload=()=>{


modelText =
reader.result;



fileContent.textContent =
modelText;



renderScene();



};



reader.readAsText(file);



});









// ===============================
// MODELO INICIAL
// ===============================


fetch('./data/VENTILADOR_estructurado_limpio.txt')


.then(r=>r.text())


.then(t=>{


modelText=t;



fileContent.textContent=t;



renderScene();



});