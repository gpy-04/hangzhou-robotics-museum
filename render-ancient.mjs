// Inspect actual scene geometry without browser access. SVG rendering does not
// reproduce WebGL materials, shadow maps, the wood texture or antialiasing.
import fs from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {Resvg} from '@resvg/resvg-js';
import * as THREE from 'three';
import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';
import {createAncientExhibits} from './ancient-models.js';

const {document}=parseHTML('<html><body></body></html>');
globalThis.document=document;
const models=createAncientExhibits(),tileWidth=1000,tileHeight=650;
const cases=[['craft',.62,'龙骨水车 · 整机'],['motion',1.23,'水车 · 打开槽壁'],
  ['mozi',Math.PI*1.5,'桔槔 · 水桶入井'],['mozi',Math.PI*.5,'桔槔 · 提水升起']];
const parts=[];
for(const [index,[id,angle,label]] of cases.entries()){
  models.update(id,angle);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#241f18');
  scene.add(new THREE.AmbientLight('#fff1d9',.7));
  const key=new THREE.DirectionalLight('#fff0d4',1.8);key.position.set(-2,5,4);scene.add(key);
  const fill=new THREE.DirectionalLight('#d2d8d2',.6);fill.position.set(4,2,-2);scene.add(fill);
  const world=new THREE.Matrix4(),instance=new THREE.Matrix4();
  models.root.traverseVisible(object=>{
    if(!object.isMesh)return;
    const add=matrix=>{
      const mesh=new THREE.Mesh(object.geometry,object.material);
      mesh.matrixAutoUpdate=false;mesh.matrix.copy(matrix);scene.add(mesh);
    };
    if(object.isInstancedMesh){
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,instance);world.multiplyMatrices(object.matrixWorld,instance);add(world);
      }
    }else add(object.matrixWorld);
  });
  const camera=new THREE.PerspectiveCamera(34,tileWidth/(tileHeight-60),.02,30);
  camera.position.set(...(id==='mozi'?[3.6,2.6,4.7]:[3.6,2.8,4.4]));
  camera.lookAt(id==='mozi'?.05:0,id==='mozi'?.86:.55,0);
  camera.updateMatrixWorld();
  const renderer=new SVGRenderer();renderer.setQuality('high');renderer.setPrecision(3);
  renderer.setSize(tileWidth,tileHeight-60);renderer.render(scene,camera);
  const x=index%2*tileWidth,y=Math.floor(index/2)*tileHeight+60;
  const svg=renderer.domElement.outerHTML.replace('<svg ',`<svg x="${x}" y="${y}" `);
  parts.push(`<text x="${x+36}" y="${y-22}" fill="#e5cca0" font-size="25">${label}</text>${svg}`);
}
models.dispose();
const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1364" font-family="Microsoft YaHei"><rect width="2000" height="1364" fill="#241f18"/>${parts.join('')}<text x="36" y="1340" font-size="20" fill="#b8ab96">实际几何离线投影 · 非浏览器 WebGL 截图；材质、木纹和阴影以网页为准</text></svg>`;
const dir=new URL('./dist/',import.meta.url);await fs.mkdir(dir,{recursive:true});
const output=new URL('ancient-models-proof.png',dir);
const resvg=new Resvg(sheet,{font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/msyh.ttc'],defaultFontFamily:'Microsoft YaHei'}});
await fs.writeFile(output,resvg.render().asPng());
console.log(JSON.stringify({geometryProjection:output.pathname,views:cases.length,browserUsed:false}));
