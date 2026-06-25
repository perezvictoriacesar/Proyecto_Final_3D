import { Obj3D } from './Obj3D.js';
import { CvWireframe } from './CvWireFrame.js';


interface DatVertex {
  id:number;
  x:number;
  y:number;
  z:number;
}


interface DatModel {
  vertices:DatVertex[];
  faces:string[];
}



// ===============================
// ELEMENTOS
// ===============================

const canvas =
document.getElementById('circlechart') as HTMLCanvasElement;


const graphics =
canvas.getContext('2d')!;


const fileInput =
document.getElementById('file-input') as HTMLInputElement;


const rotateButton =
document.getElementById('rotate-fan') as HTMLButtonElement;


const stopButton =
document.getElementById('stop-fan') as HTMLButtonElement;


const fileContent =
document.getElementById('contenido-archivo') as HTMLPreElement;


const statusText =
document.getElementById('status-text') as HTMLParagraphElement;



// ===============================
// ESTADO
// ===============================

let modelText = "";


let fanAngle = 0;


let fanRunning = false;


let animationId = 0;



let viewTheta = 0.30;
let viewPhi = 1.3;
let viewRhoFactor = 3;




// ===============================
// PARSER
// ===============================

function parseDat(content:string):DatModel{


const lines =
content.split(/\r?\n/)
.map(l=>l.trim())
.filter(Boolean);



const facesIndex =
lines.findIndex(
l=>l.toLowerCase()==="faces:"
);



const vertices =
lines.slice(0,facesIndex)
.map(l=>l.split(/\s+/))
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
// ROTAR ASPAS
// ===============================

function rotateBlades(
model:DatModel,
angle:number
):DatModel{


const rad =
angle*Math.PI/180;



return {


vertices:model.vertices.map(v=>{


// zona superior donde están las aspas
if(v.z > 2){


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


faces:[...model.faces]


};



}




// ===============================
// CONVERTIR VISTA
// ===============================

function convert(model:DatModel):DatModel{


return {


vertices:model.vertices.map(v=>({

...v,

y:v.z,

z:v.y


})),


faces:[...model.faces]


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
`Ventilador | Aspas: ${Math.round(fanAngle)}°`;

}




// ===============================
// ANIMACIÓN
// ===============================


function animateFan(){


if(!fanRunning)return;



fanAngle += 8;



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






// ===============================
// ARCHIVO MANUAL
// ===============================

fileInput.addEventListener(
'change',
e=>{


const file =
(fileInput.files as FileList)[0];


if(!file)return;



const reader =
new FileReader();



reader.onload=()=>{


modelText =
reader.result as string;


fileContent.textContent =
modelText;


renderScene();



};



reader.readAsText(file);



});






// ===============================
// CARGA INICIAL
// ===============================


fetch('./data/VENTILADOR_estructurado_limpio.txt')


.then(r=>r.text())


.then(t=>{


modelText=t;


fileContent.textContent=t;


renderScene();



});