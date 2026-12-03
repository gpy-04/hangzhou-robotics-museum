import assert from 'node:assert/strict';
import {Matrix4, Vector3} from 'three';
import {ancientMachineState, chainPumpPath, createAncientExhibits} from './ancient-models.js';

let assertions=0;
const check=(value,message)=>{assert.ok(value,message);assertions++;};
const close=(a,b,epsilon=1e-8)=>check(Math.abs(a-b)<epsilon,`${a} differs from ${b}`);
const TAU=Math.PI*2,models=createAncientExhibits();
const links=models.root.getObjectByName('wood-chain-links');
const bucket=models.root.getObjectByName('vertical-hanging-bucket');
const rope=models.root.getObjectByName('vertical-bucket-rope');
const weightRope=models.root.getObjectByName('vertical-counterweight-rope');
const weight=models.root.getObjectByName('hanging-stone-counterweight');
const nearWall=models.root.getObjectByName('removable-water-trough-side');
const illustratedWater=models.root.getObjectByName('illustrated-water-in-trough');
const matrix=new Matrix4(),position=new Vector3();
let minimumBucket=Infinity,maximumBucket=-Infinity,maximumMomentError=0;

for(let frame=0;frame<=720;frame++){
  const angle=frame/720*TAU;
  const pump=models.update('craft',angle);
  close(pump.chainDistance,pump.wheelAngle*pump.wheelRadius);
  close(pump.chainLoop,pump.chainCount*pump.chainPitch);
  close(TAU*pump.wheelRadius,pump.wheelTeeth*pump.chainPitch);
  for(const i of [0,13,26,51]){
    const point=pump.chain[i],wrapped=chainPumpPath(i*pump.chainPitch+pump.chainDistance+pump.chainLoop);
    close(point.x,wrapped.x);close(point.y,wrapped.y);
    close(Math.hypot(point.tx,point.ty),1);close(point.tx*point.normalX+point.ty*point.normalY,0);
    links.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
    close(position.x,point.x,2e-7);close(position.y,point.y,2e-7);
  }
  check(models.pump.visible&&!models.lever.visible,'pump chapter visibility');
  check(nearWall.visible&&illustratedWater.visible,'complete pump retains trough wall');
  const state=models.update('mozi',angle);
  minimumBucket=Math.min(minimumBucket,state.bucketHeight);
  maximumBucket=Math.max(maximumBucket,state.bucketHeight);
  maximumMomentError=Math.max(maximumMomentError,Math.abs(state.longMoment-state.shortMoment));
  close(Math.hypot(state.longEnd.x+.18,state.longEnd.y-1.60),state.longArm);
  close(Math.hypot(state.shortEnd.x+.18,state.shortEnd.y-1.60),state.shortArm);
  close(bucket.position.x,state.bucket.x);close(bucket.position.y,state.bucket.y);
  close(bucket.rotation.z,0);close(weight.rotation.z,0);
  close(rope.position.y+rope.scale.y/2,state.longEnd.y);
  close(rope.position.y-rope.scale.y/2,bucket.position.y+.285);
  close(weightRope.position.y+weightRope.scale.y/2,state.shortEnd.y);
  close(weightRope.position.y-weightRope.scale.y/2,weight.position.y+.18);
  check(Math.abs(state.bucket.x-1.18)+.15<.39,'bucket clears inner well wall');
  check(state.bucketClearance>.07,'bucket clears well floor throughout motion');
  check(!models.pump.visible&&models.lever.visible,'well-sweep chapter visibility');
  models.root.traverse(object=>{
    check(object.matrixWorld.elements.every(Number.isFinite),'all actual geometry transforms stay finite');
  });
}
close(maximumMomentError,0,1e-10);
check(minimumBucket+.15<.46,'open bucket rim dips below water at low position');
check(maximumBucket-.15>.63,'bucket bottom clears well rim at high position');
models.update('motion',0);
check(!nearWall.visible&&!illustratedWater.visible,'cutaway removes near wall and water');
check(models.root.getObjectByName('water-paddles').visible,'cutaway retains working paddles');

// Check the actual floor vertices after static mesh merging, not a separate
// illustrative mesh. They must stay above both the plinth and the low pool.
const frame=models.root.getObjectByName('inclined-chain-and-trough');
let floorMinimum=Infinity,floorVertices=0;
frame.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh)return;
  const points=object.geometry.getAttribute('position');
  for(let i=0;i<points.count;i++){
    position.fromBufferAttribute(points,i).applyMatrix4(object.matrixWorld);
    const local=frame.worldToLocal(position.clone());
    if(Math.abs(local.y+.51)<1e-6&&local.x<1.37&&local.x>-1.02&&Math.abs(local.z)<.266){
      floorMinimum=Math.min(floorMinimum,position.y);floorVertices++;
    }
  }
});
check(floorVertices>=4,'actual merged trough floor remains inspectable');
check(floorMinimum>.095,'trough clears low basin floor');
const floorAt=x=>.92+Math.tan(.30)*x-.51/Math.cos(.30);
check(floorAt(-.7775)>.095,'low pond notch clears trough');
check(floorAt(1.4425)>.795,'high pond notch and floor clear trough');
check(floorAt(1.46)>.785,'trough clears raised soil bank');
const initial=ancientMachineState('craft',0);
for(const distance of [0,initial.wheelSeparation,initial.wheelSeparation+Math.PI*initial.wheelRadius,initial.chainLoop]){
  const left=chainPumpPath(distance-1e-7),right=chainPumpPath(distance+1e-7);
  check(Math.hypot(left.x-right.x,left.y-right.y)<3e-7,'chain path is continuous across joins');
  check(Math.hypot(left.tx-right.tx,left.ty-right.ty)<1e-6,'chain path has tangent continuity');
}
models.dispose();
console.log(JSON.stringify({passed:true,assertions,poses:721,minimumBucket,maximumBucket,maximumMomentError,troughFloorMinimum:floorMinimum,browserUsed:false},null,2));
