import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Teaching proportions, in metres. These are mechanism illustrations, not a
// scan or dimensional reconstruction of one surviving historical artefact.
// References: 《庄子·天地》 describes the rear-weighted well sweep; the Pei
// commentary to 《三国志》卷29 records Ma Jun's circulating chain pump. The
// precise form and dimensions here are a modern instructional interpretation.
export const ANCIENT_REFERENCES = [
  {name:'《庄子·天地》：桔槔提水的记载',url:'https://zh.wikisource.org/wiki/莊子/天地'},
  {name:'《三国志》卷29裴注：马钧翻车的记载',url:'https://zh.wikisource.org/wiki/三國志/卷29'},
];

const TAU=Math.PI*2;
const PUMP_RADIUS=.24;
const PUMP_TEETH=12;
const CHAIN_PITCH=TAU*PUMP_RADIUS/PUMP_TEETH;
const PUMP_LENGTH=20*CHAIN_PITCH;
const CHAIN_COUNT=52;
const CHAIN_LENGTH=CHAIN_COUNT*CHAIN_PITCH;
const PUMP_SLOPE=.30;
const PUMP_HEIGHT=.92;
const LEVER={pivot:[-.18,1.60,0],longArm:1.45,shortArm:.72,ropeLength:.475,bailHeight:.285,bucketHalfHeight:.15};
const mod=(n,d)=>(n%d+d)%d;

// A closed capsule path: the lower run lifts water uphill; the empty return
// travels above it. Its arc length and the 12-tooth wheels share one pitch.
export function chainPumpPath(distance){
  let s=mod(distance,CHAIN_LENGTH),x,y,tx,ty;
  if(s<PUMP_LENGTH){x=-PUMP_LENGTH/2+s;y=-PUMP_RADIUS;tx=1;ty=0;}
  else if((s-=PUMP_LENGTH)<Math.PI*PUMP_RADIUS){
    const a=-Math.PI/2+s/PUMP_RADIUS;
    x=PUMP_LENGTH/2+PUMP_RADIUS*Math.cos(a);y=PUMP_RADIUS*Math.sin(a);tx=-Math.sin(a);ty=Math.cos(a);
  }else if((s-=Math.PI*PUMP_RADIUS)<PUMP_LENGTH){x=PUMP_LENGTH/2-s;y=PUMP_RADIUS;tx=-1;ty=0;}
  else{
    s-=PUMP_LENGTH;const a=Math.PI/2+s/PUMP_RADIUS;
    x=-PUMP_LENGTH/2+PUMP_RADIUS*Math.cos(a);y=PUMP_RADIUS*Math.sin(a);tx=-Math.sin(a);ty=Math.cos(a);
  }
  return {x,y,tx,ty,normalX:ty,normalY:-tx,rotation:Math.atan2(ty,tx)};
}

export function ancientMachineState(id,angle=0){
  const a=Number.isFinite(angle)?angle:0;
  if(id==='mozi'){
    const leverAngle=.28*Math.sin(a)-.12,c=Math.cos(leverAngle),s=Math.sin(leverAngle);
    const [px,py,pz]=LEVER.pivot;
    const longEnd={x:px+LEVER.longArm*c,y:py+LEVER.longArm*s,z:pz};
    const shortEnd={x:px-LEVER.shortArm*c,y:py-LEVER.shortArm*s,z:pz};
    const bucketHeight=longEnd.y-LEVER.ropeLength-LEVER.bailHeight;
    const bucketForce=120,counterweightForce=bucketForce*LEVER.longArm/LEVER.shortArm;
    return {id,angle:a,kind:'lever',leverAngle,longEnd,shortEnd,
      bucket:{x:longEnd.x,y:bucketHeight,z:0},bucketHeight,
      counterweight:{x:shortEnd.x,y:shortEnd.y-.30,z:0},
      armRatio:LEVER.longArm/LEVER.shortArm,bucketForce,counterweightForce,
      longArm:LEVER.longArm,shortArm:LEVER.shortArm,
      longMoment:bucketForce*LEVER.longArm*c,shortMoment:counterweightForce*LEVER.shortArm*c,
      bucketClearance:bucketHeight-LEVER.bucketHalfHeight,
      caption:'桔槔提水 · 配重与长短力臂',dimensionsAreIllustrative:true};
  }
  const chainDistance=a*PUMP_RADIUS;
  return {id:id==='motion'?'motion':'craft',angle:a,kind:'chain-pump',wheelAngle:a,
    chainDistance,chainLoop:CHAIN_LENGTH,chainPitch:CHAIN_PITCH,chainCount:CHAIN_COUNT,
    wheelRadius:PUMP_RADIUS,wheelTeeth:PUMP_TEETH,wheelSeparation:PUMP_LENGTH,slope:PUMP_SLOPE,
    chain:Array.from({length:CHAIN_COUNT},(_,i)=>chainPumpPath(i*CHAIN_PITCH+chainDistance)),
    caption:id==='motion'?'打开槽壁 · 看木链与刮板循环':'手摇翻车 · 木链连续提水',
    dimensionsAreIllustrative:true};
}

function woodTexture(doc){
  const canvas=doc.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  ctx.fillStyle='#a67a42';ctx.fillRect(0,0,512,128);
  for(let i=0;i<83;i++){
    const y=i*1.61;
    ctx.strokeStyle=i%3?'rgba(52,30,13,.19)':'rgba(237,205,143,.18)';
    ctx.lineWidth=i%5===0?1.5:.5;ctx.beginPath();
    for(let x=0;x<=512;x+=8){const yy=y+Math.sin(x*.018+i*.51)*1.8+Math.sin(x*.043+i)*.6;x?ctx.lineTo(x,yy):ctx.moveTo(x,yy);}
    ctx.stroke();
  }
  for(const [x,y]of [[88,34],[337,82]]){
    for(let ring=1;ring<6;ring++){
      ctx.beginPath();ctx.ellipse(x,y,ring*12,ring*1.8,0,0,TAU);
      ctx.strokeStyle='rgba(55,31,13,.13)';ctx.lineWidth=.7;ctx.stroke();
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2.3,1);texture.anisotropy=4;
  return texture;
}

// Geometry construction is separate from WebGL so callers can inspect bounds,
// connections and posed transforms in Node, without opening a browser.
export function createAncientExhibits({map=null}={}){
  const root=new THREE.Group();root.name='historical-mechanism-teaching-models';
  const geometries=new Set(),materials=new Set();
  const material=(parameters)=>{const m=new THREE.MeshStandardMaterial(parameters);materials.add(m);return m;};
  const wood=material({color:map?'#d7bc8e':'#a77b47',map,roughness:.78,metalness:0});
  const darkWood=material({color:map?'#89704e':'#694a2c',map,roughness:.86,metalness:0});
  const endWood=material({color:'#c09b62',roughness:.88});
  const iron=material({color:'#44483f',roughness:.67,metalness:.65});
  const bronze=material({color:'#b79c5d',roughness:.53,metalness:.75});
  const ropeMaterial=material({color:'#ae9671',roughness:.98});
  const stone=material({color:'#6b7165',roughness:.98});
  const soil=material({color:'#554b36',roughness:1});
  const water=material({color:'#446d6b',roughness:.25,metalness:.15,transparent:true,opacity:.86});
  const plinthMaterial=material({color:'#2a3027',roughness:.85,metalness:.08});
  const keep=g=>{geometries.add(g);return g;};
  const cube=keep(new THREE.BoxGeometry(1,1,1));
  const cylinder=keep(new THREE.CylinderGeometry(1,1,1,16));
  function mesh(geometry,mat,parent=root){const m=new THREE.Mesh(geometry,mat);m.castShadow=mat!==water;m.receiveShadow=true;parent.add(m);return m;}
  function box(parent,size,position,mat=wood){const m=mesh(cube,mat,parent);m.scale.set(...size);m.position.set(...position);return m;}
  function tube(parent,r,length,position,mat=iron,axis='y'){
    const m=mesh(cylinder,mat,parent);m.scale.set(r,length,r);m.position.set(...position);
    if(axis==='z')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.z=Math.PI/2;return m;
  }
  function beam(parent,start,end,width=.075,depth=width,mat=wood){
    const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),direction=b.clone().sub(a);
    const m=mesh(cube,mat,parent);m.position.copy(a).add(b).multiplyScalar(.5);
    m.scale.set(width,direction.length(),depth);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return m;
  }
  function base(parent){
    box(parent,[4.2,.12,1.85],[0,-.07,0],plinthMaterial);
    box(parent,[4.24,.022,1.89],[0,-.012,0],bronze);
    box(parent,[4.15,.026,1.80],[0,.01,0],darkWood);
    for(const x of [-1.86,1.86])for(const z of [-.73,.73])tube(parent,.021,.008,[x,.028,z],bronze);
  }
  function basin(parent,x,y,width,depth,{wallHeight=.14,waterOffset=.045,inlet=false}={}){
    box(parent,[width,.06,depth],[x,y-.025,0],stone);
    const wallY=y+wallHeight/2-.035;
    for(const z of [-depth/2,depth/2])box(parent,[width+.08,wallHeight,.055],[x,wallY,z],stone);
    for(const side of [-1,1]){
      if(inlet&&(side===(inlet==='left'?-1:1))){
        // The pump enters through a floor-level notch, without crossing stone.
        const gap=.66,wing=(depth-gap)/2;
        for(const sign of [-1,1])box(parent,[.055,wallHeight,wing],[x+side*width/2,wallY,sign*(gap+wing)/2],stone);
        box(parent,[.055,.04,gap],[x+side*width/2,y-.015,0],stone);
      }else box(parent,[.055,wallHeight,depth],[x+side*width/2,wallY,0],stone);
    }
    const surface=box(parent,[width-.04,.018,depth-.04],[x,y+waterOffset,0],water);surface.castShadow=false;
  }
  const pump=new THREE.Group();pump.name='chain-pump';root.add(pump);base(pump);
  basin(pump,-1.30,.09,1.1,1.22,{wallHeight:.27,waterOffset:.14,inlet:true});
  box(pump,[.60,.76,1.24],[1.76,.405,0],soil);basin(pump,1.76,.79,.58,1.16,{inlet:'left'});
  const pumpFrame=new THREE.Group();pumpFrame.name='inclined-chain-and-trough';pumpFrame.position.y=PUMP_HEIGHT;pumpFrame.rotation.z=PUMP_SLOPE;pump.add(pumpFrame);
  const troughLength=PUMP_LENGTH-.13,troughCenter=.175;
  box(pumpFrame,[troughLength,.07,.53],[troughCenter,-PUMP_RADIUS-.235,0],darkWood).name='trough-floor';
  const nearSide=box(pumpFrame,[troughLength,.36,.06],[troughCenter,-PUMP_RADIUS-.055,.285],wood);
  const farSide=box(pumpFrame,[troughLength,.36,.06],[troughCenter,-PUMP_RADIUS-.055,-.285],wood);
  nearSide.name='removable-water-trough-side';
  for(const x of [-.95,-.35,.35,.95]){
    box(pumpFrame,[.075,.045,.68],[x,-PUMP_RADIUS-.285,0],iron);
    for(const z of [-.31,.31])tube(pumpFrame,.014,.017,[x,-PUMP_RADIUS+.065,z],bronze,'z');
  }
  const liftedWater=box(pumpFrame,[PUMP_LENGTH,.017,.46],[0,-PUMP_RADIUS-.19,0],water);liftedWater.name='illustrated-water-in-trough';
  box(pumpFrame,[.52,.05,.53],[PUMP_LENGTH/2+.22,-PUMP_RADIUS-.235,0],darkWood);
  for(const z of [-.265,.265])box(pumpFrame,[.52,.16,.04],[PUMP_LENGTH/2+.22,-PUMP_RADIUS-.15,z],wood);
  for(const localX of [-PUMP_LENGTH/2,PUMP_LENGTH/2]){
    const worldX=localX*Math.cos(PUMP_SLOPE),height=PUMP_HEIGHT+localX*Math.sin(PUMP_SLOPE);
    for(const z of [-.39,.39]){
      beam(pump,[worldX-.13,.06,z],[worldX,height,z],.085,.085,darkWood);
      beam(pump,[worldX+.15,.06,z],[worldX,height,z],.06,.06,wood);
    }
  }
  function sprocket(x,drive=false){
    const holder=new THREE.Group();holder.position.x=x;pumpFrame.add(holder);holder.name=drive?'upper-drive-sprocket':'lower-follower-sprocket';
    const wheel=new THREE.Group();holder.add(wheel);
    const rim=mesh(keep(new THREE.TorusGeometry(PUMP_RADIUS-.035,.036,8,48)),wood,wheel);rim.scale.z=1.6;
    for(let i=0;i<6;i++){const spoke=box(wheel,[PUMP_RADIUS*1.66,.048,.10],[0,0,0],wood);spoke.rotation.z=i*Math.PI/3;}
    for(let i=0;i<PUMP_TEETH;i++){
      const a=i*TAU/PUMP_TEETH,tooth=box(wheel,[.075,.043,.095],[(PUMP_RADIUS-.023)*Math.cos(a),(PUMP_RADIUS-.023)*Math.sin(a),0],endWood);
      tooth.rotation.z=a;
    }
    tube(wheel,.065,.17,[0,0,0],wood,'z');tube(holder,.024,drive?1.18:.85,[0,0,0],iron,'z');
    for(const z of [-.40,.40]){box(holder,[.16,.19,.11],[0,-.015,z],darkWood);tube(holder,.045,.12,[0,0,z],bronze,'z');}
    if(drive)for(const sign of [-1,1]){
      const crank=new THREE.Group();crank.position.z=sign*.60;wheel.add(crank);
      box(crank,[.29,.046,.05],[.12,0,0],iron);tube(crank,.032,.20,[.25,0,sign*.09],wood,'z');
    }
    return wheel;
  }
  const lowerWheel=sprocket(-PUMP_LENGTH/2),upperWheel=sprocket(PUMP_LENGTH/2,true);
  const linkGeo=keep(new THREE.BoxGeometry(CHAIN_PITCH*.87,.042,.055));
  const bladeGeo=keep(new THREE.BoxGeometry(.033,.18,.43));
  const neckGeo=keep(new THREE.BoxGeometry(.04,.074,.075));
  const pinGeo=keep(new THREE.CylinderGeometry(.012,.012,.085,8));pinGeo.rotateX(Math.PI/2);
  const links=new THREE.InstancedMesh(linkGeo,darkWood,CHAIN_COUNT),blades=new THREE.InstancedMesh(bladeGeo,wood,CHAIN_COUNT),necks=new THREE.InstancedMesh(neckGeo,wood,CHAIN_COUNT),pins=new THREE.InstancedMesh(pinGeo,bronze,CHAIN_COUNT);
  for(const [name,instances]of [['wood-chain-links',links],['water-paddles',blades],['paddle-mounts',necks],['chain-joint-pins',pins]]){
    instances.name=name;instances.castShadow=true;instances.receiveShadow=true;instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);instances.frustumCulled=false;pumpFrame.add(instances);
  }
  const lever=new THREE.Group();lever.name='counterweighted-well-sweep';root.add(lever);base(lever);
  const [px,py,pz]=LEVER.pivot;
  const wellX=1.18,wellRadius=.49;
  const wellShape=[new THREE.Vector2(wellRadius,.06),new THREE.Vector2(wellRadius,.63),new THREE.Vector2(wellRadius-.10,.63),new THREE.Vector2(wellRadius-.10,.07)];
  const well=mesh(keep(new THREE.LatheGeometry(wellShape,40)),stone,lever);well.position.x=wellX;
  const wellWater=mesh(keep(new THREE.CircleGeometry(wellRadius-.11,40)),water,lever);wellWater.rotation.x=-Math.PI/2;wellWater.position.set(wellX,.46,0);wellWater.castShadow=false;
  for(let i=0;i<14;i++){
    const a=i*TAU/14,mark=box(lever,[.008,.20,.102],[wellX+Math.cos(a)*(wellRadius+.002),.50,Math.sin(a)*(wellRadius+.002)],darkWood);mark.rotation.y=-a;
  }
  for(const z of [-.24,.24]){
    beam(lever,[px-.18,.04,z],[px,py+.03,z*.60],.13,.11,darkWood);
    beam(lever,[px+.23,.04,z],[px,py-.02,z*.60],.09,.09,wood);
  }
  box(lever,[.65,.08,.70],[px,.07,0],darkWood);tube(lever,.040,.54,[px,py,0],iron,'z');
  const leverBeam=new THREE.Group();leverBeam.position.set(px,py,pz);lever.add(leverBeam);
  tube(leverBeam,.063,LEVER.longArm+LEVER.shortArm,[(LEVER.longArm-LEVER.shortArm)/2,0,0],wood,'x');
  for(const x of [-.12,.12]){const band=tube(leverBeam,.072,.055,[x,0,0],iron,'x');band.name='pivot-reinforcing-band';}
  for(const x of [-LEVER.shortArm,LEVER.longArm])tube(leverBeam,.025,.18,[x,0,0],bronze,'z');
  const bucketGroup=new THREE.Group();lever.add(bucketGroup);bucketGroup.name='vertical-hanging-bucket';
  const bucketProfile=[new THREE.Vector2(.112,-.15),new THREE.Vector2(.149,.15),new THREE.Vector2(.127,.15),new THREE.Vector2(.095,-.127),new THREE.Vector2(0,-.127),new THREE.Vector2(0,-.15)];
  mesh(keep(new THREE.LatheGeometry(bucketProfile,24)),wood,bucketGroup);
  const bucketRim=keep(new THREE.TorusGeometry(.139,.011,6,32));
  for(const y of [-.075,.105]){const hoop=mesh(bucketRim,iron,bucketGroup);hoop.rotation.x=Math.PI/2;hoop.position.y=y;}
  for(let i=0;i<12;i++){
    const a=i*TAU/12;beam(bucketGroup,[Math.cos(a)*.113,-.12,Math.sin(a)*.113],[Math.cos(a)*.145,.145,Math.sin(a)*.145],.006,.006,darkWood);
  }
  const bail=mesh(keep(new THREE.TorusGeometry(.135,.012,6,24,Math.PI)),iron,bucketGroup);bail.position.y=.15;
  const bucketWater=mesh(keep(new THREE.CircleGeometry(.114,28)),water,bucketGroup);bucketWater.rotation.x=-Math.PI/2;bucketWater.position.y=.055;bucketWater.castShadow=false;
  const bucketRope=tube(lever,.009,LEVER.ropeLength,[0,0,0],ropeMaterial);bucketRope.name='vertical-bucket-rope';
  const weightGroup=new THREE.Group();lever.add(weightGroup);weightGroup.name='hanging-stone-counterweight';
  const weight=mesh(keep(new THREE.DodecahedronGeometry(.205,0)),stone,weightGroup);weight.scale.set(.8,1,1.05);weight.rotation.set(.2,.3,.1);
  for(const z of [-.07,.07]){const loop=mesh(keep(new THREE.TorusGeometry(.183,.010,5,20)),ropeMaterial,weightGroup);loop.rotation.y=Math.PI/2;loop.position.z=z;loop.scale.y=1.10;}
  const weightRope=tube(lever,.012,.12,[0,0,0],ropeMaterial);weightRope.name='vertical-counterweight-rope';
  // Merge only siblings with fixed relative transforms and shared material.
  // Rotating wheels, hanging buckets and removable trough parts retain their
  // own parent transforms, so reducing draw calls cannot change the mechanism.
  const independent=new Set([nearSide,farSide,liftedWater,bucketRope,weightRope]);
  const groups=[];root.traverse(object=>{if(object.isGroup)groups.push(object);});
  for(const parent of groups){
    const batches=new Map();
    for(const child of parent.children){
      if(!child.isMesh||child.isInstancedMesh||independent.has(child)||child.material.transparent)continue;
      if(!batches.has(child.material))batches.set(child.material,[]);batches.get(child.material).push(child);
    }
    for(const [mat,batch]of batches){
      if(batch.length<2)continue;
      const clones=batch.map(child=>{child.updateMatrix();return child.geometry.clone().applyMatrix4(child.matrix);});
      const merged=mergeGeometries(clones,false);clones.forEach(geometry=>geometry.dispose());
      if(!merged)continue;keep(merged);
      const replacement=mesh(merged,mat,parent);replacement.name='static-assembly';
      for(const child of batch)parent.remove(child);
    }
  }
  const dummy=new THREE.Object3D();
  let current=ancientMachineState('craft',0);
  function update(id,angle){
    current=ancientMachineState(id,angle);pump.visible=current.kind==='chain-pump';lever.visible=!pump.visible;
    if(pump.visible){
      nearSide.visible=id!=='motion';farSide.visible=true;liftedWater.visible=id!=='motion';
      lowerWheel.rotation.z=upperWheel.rotation.z=current.wheelAngle;
      for(let i=0;i<CHAIN_COUNT;i++){
        const p=current.chain[i];dummy.rotation.set(0,0,p.rotation);dummy.scale.set(1,1,1);
        dummy.position.set(p.x,p.y,0);dummy.updateMatrix();links.setMatrixAt(i,dummy.matrix);pins.setMatrixAt(i,dummy.matrix);
        dummy.position.set(p.x+p.normalX*.105,p.y+p.normalY*.105,0);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);
        dummy.position.set(p.x+p.normalX*.027,p.y+p.normalY*.027,0);dummy.updateMatrix();necks.setMatrixAt(i,dummy.matrix);
      }
      for(const instances of [links,blades,necks,pins])instances.instanceMatrix.needsUpdate=true;
    }else{
      leverBeam.rotation.z=current.leverAngle;
      bucketGroup.position.set(current.bucket.x,current.bucket.y,current.bucket.z);
      // Ropes stay in world vertical; they do not inherit the beam rotation.
      bucketRope.position.set(current.longEnd.x,current.longEnd.y-LEVER.ropeLength/2,0);
      weightGroup.position.set(current.counterweight.x,current.counterweight.y,0);
      weightRope.position.set(current.shortEnd.x,current.shortEnd.y-.06,0);
    }
    root.updateMatrixWorld(true);return current;
  }
  update('craft',0);
  return {root,pump,lever,update,snapshot:()=>current,
    dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();root.removeFromParent();}};
}

export function mountAncientModels(host,{onState}={}){
  const doc=host.ownerDocument,win=doc.defaultView;
  let renderer,controls,observer,environment,map,objects,active=true,disposed=false,id='craft',angle=0,rendering=false;
  const canvas=doc.createElement('canvas');canvas.className='ancient-model-canvas';
  canvas.setAttribute('aria-label','可旋转的古代机械原理模型：龙骨水车与桔槔；拖动旋转，滚轮缩放');canvas.setAttribute('role','img');
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  host.replaceChildren(canvas);
  function failed(){
    renderer?.dispose();renderer?.forceContextLoss();
    host.innerHTML='<div class="ancient-model-fallback" style="min-height:320px;display:grid;place-items:center;padding:35px;text-align:center;color:#c8b78e">当前环境暂不能显示 3D 展件。<br>可继续阅读展签与原理示意。</div>';
    const state=()=>({...ancientMachineState(id,angle),available:false});
    return {select(value){id=value;onState?.(state());},setAngle(value){angle=value;onState?.(state());},setActive(){},resize(){},snapshot:state,dispose(){disposed=true;host.replaceChildren();}};
  }
  try{
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(win?.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  }catch(error){return failed();}
  const scene=new THREE.Scene();scene.background=new THREE.Color('#241f18');
  const camera=new THREE.PerspectiveCamera(34,1,.02,30);
  controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=false;
  controls.minDistance=2.4;controls.maxDistance=8;controls.minPolarAngle=.18;controls.maxPolarAngle=Math.PI*.48;
  const hemi=new THREE.HemisphereLight('#f1e6cf','#3f3b29',1.05);scene.add(hemi);
  const key=new THREE.DirectionalLight('#fff2d6',2.55);key.position.set(-2.5,5.2,3.4);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-3;key.shadow.camera.right=3;key.shadow.camera.top=3;key.shadow.camera.bottom=-3;
  key.shadow.normalBias=.025;key.shadow.bias=-.00015;scene.add(key);
  const fill=new THREE.DirectionalLight('#d6c9a9',.9);fill.position.set(3.5,2.6,-2.7);scene.add(fill);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  environment=pmrem.fromScene(room,.08);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  map=woodTexture(doc);objects=createAncientExhibits({map});scene.add(objects.root);
  function render(){
    if(!active||disposed||rendering)return;rendering=true;controls.update();renderer.render(scene,camera);rendering=false;
  }
  function resize(){
    if(disposed)return;const w=host.clientWidth,h=host.clientHeight;
    if(w<2||h<2)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();
  }
  function select(value){
    const next=['craft','mozi','motion'].includes(value)?value:'craft';
    if(next!==id||!camera.position.lengthSq()){
      camera.position.set(...(next==='mozi'?[3.6,2.6,4.7]:[3.6,2.8,4.4]));
      controls.target.set(next==='mozi'?.05:0,next==='mozi'?.86:.55,0);controls.update();
    }
    id=next;objects.update(id,angle);onState?.(objects.snapshot());render();
  }
  camera.position.set(3.6,2.8,4.4);controls.target.set(0,.55,0);controls.update();
  controls.addEventListener('change',render);
  const resizeObserver=win?.ResizeObserver||globalThis.ResizeObserver;
  if(resizeObserver){observer=new resizeObserver(resize);observer.observe(host);}
  select('craft');resize();
  return {select,setAngle(value){angle=Number.isFinite(value)?value:0;objects.update(id,angle);onState?.(objects.snapshot());render();},
    setActive(value){active=!!value;if(active){resize();render();}},resize,
    snapshot(){return {...objects.snapshot(),available:true,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};},
    dispose(){if(disposed)return;disposed=true;observer?.disconnect();controls.removeEventListener('change',render);controls.dispose();objects.dispose();map?.dispose();environment?.dispose();renderer.dispose();renderer.forceContextLoss();host.replaceChildren();},
  };
}
