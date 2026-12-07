import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {loadTestRobot} from './humanoid/test-model.mjs';
import {CHOREOGRAPHY_BOUNDARIES,CHOREOGRAPHY_BLEND,CHOREOGRAPHY_STEP_RATE} from './humanoid/choreography.js';

const {root,motion,JOINTS,MOTIONS}=await loadTestRobot();
const dances=MOTIONS.filter(clip=>clip.category==='dance');
const anatomy=name=>{
  const side=name.startsWith('l_')?'左':name.startsWith('r_')?'右':'';
  if(/shoulder/.test(name))return side+'上臂';
  if(/wrist_pitch/.test(name))return side+'手';
  if(/elbow|wrist/.test(name))return side+'前臂';
  if(/hip/.test(name))return side+'大腿';
  if(/knee/.test(name))return side+'小腿';
  if(/ankle|foot/.test(name))return side+'脚';
  if(/neck/.test(name))return '头颈';
  if(/torso/.test(name))return '躯干';
  return '骨盆';
};
const meshes=[];
root.traverse(object=>{
  if(!object.isMesh)return;
  let body=object;
  while(body&&!body.userData.mjcfBodyPath)body=body.parent;
  const name=body?.userData.mjcfBodyPath?.split('/').at(-1)||object.name;
  if(!object.geometry.boundsTree)object.geometry.boundsTree=new MeshBVH(object.geometry);
  object.geometry.computeBoundingBox();
  meshes.push({object,name,region:anatomy(name),box:new THREE.Box3()});
});
const pairs=[];
for(let i=0;i<meshes.length;i++)for(let j=i+1;j<meshes.length;j++) {
  const a=meshes[i],b=meshes[j];
  if(a.region===b.region)continue;
  pairs.push([a,b]);
}
const transform=new THREE.Matrix4(),inverse=new THREE.Matrix4(),point=new THREE.Vector3();
function intersections(excluded=new Set()) {
  for(const m of meshes)m.box.copy(m.object.geometry.boundingBox).applyMatrix4(m.object.matrixWorld);
  const hits=[];
  for(const [a,b] of pairs) {
    const key=`${a.name}:${a.object.name}|${b.name}:${b.object.name}`;
    if(excluded.has(key))continue;
    if(!a.box.intersectsBox(b.box))continue;
    inverse.copy(a.object.matrixWorld).invert();transform.multiplyMatrices(inverse,b.object.matrixWorld);
    if(a.object.geometry.boundsTree.intersectsGeometry(b.object.geometry,transform))
      hits.push(key);
  }
  return hits;
}
const baseline=new Set(intersections());
const report={passed:true,method:'Actual rendered triangle meshes with BVH; full dance cycles sampled at 60 Hz; all dance transitions sampled at 60 Hz. Same rigid assemblies and the 14 source joint seats already intersecting at rest excluded; remaining adjacent shells are tested.',
  units:'metres',meshCount:meshes.length,testedMeshPairs:pairs.length,baselineContacts:[...baseline],clips:{},transitions:0,failures:[],collisionPairs:{},collisionWindows:{}};
function checkFrame(label,time,metrics) {
  for(let i=0;i<JOINTS.length;i++) {
    const angle=motion.angles[i],range=JOINTS[i].positionRangeRad;
    assert(Number.isFinite(angle)&&angle>=range[0]&&angle<=range[1],`${label}: joint limit ${JOINTS[i].name}`);
  }
  const actual=motion.locomotion.capture(motion.angles,motion.baseOffset);
  for(let i=0;i<2;i++) {
    const expected=motion.hasFootTargets||(motion.transitionLowerBody&&motion.transition<1)?motion.blendedFeet:motion.targetFeet;
    const error=actual[i].position.distanceTo(expected[i].position);
    metrics.maxSoleTargetError=Math.max(metrics.maxSoleTargetError,error);
    assert(error<(label.includes('→')?.001:.0001),`${label}: sole IK error ${error} at ${time}`);
  }
  // Scan every visible foot vertex; a sole centre alone misses tilted toes.
  let minFoot=Infinity;
  for(const mesh of meshes.filter(m=>/脚$/.test(m.region))) {
    const positions=mesh.object.geometry.attributes.position;
    for(let i=0;i<positions.count;i++) {
      point.fromBufferAttribute(positions,i).applyMatrix4(mesh.object.matrixWorld);
      minFoot=Math.min(minFoot,point.y);
    }
  }
  metrics.minFootHeight=Math.min(metrics.minFootHeight,minFoot);
  assert(minFoot>=.006-0.0003,`${label}: floor penetration ${minFoot} at ${time}`);
  const hits=intersections(baseline);
  if(hits.length) {
    report.passed=false;
    for(const hit of hits) {
      const key=`${label}:${hit}`;
      report.collisionPairs[key]=(report.collisionPairs[key]||0)+1;
      if(!report.collisionWindows[key])report.collisionWindows[key]=[time,time];
      report.collisionWindows[key][1]=time;
    }
    if(report.failures.length<30)report.failures.push({label,time,hits});
  }
  metrics.frames++;
}
const metrics=()=>({frames:0,maxSoleTargetError:0,minFootHeight:Infinity});
for(const clip of process.argv.includes('--medley-only')?dances.filter(c=>c.sequence):dances) {
  motion.reset();motion.play(clip.id);
  const stats=metrics();
  for(let frame=0;frame<=clip.duration*60;frame++) {
    motion.seek(frame/60);checkFrame(clip.id,frame/60,stats);
  }
  motion.seek(0);const start=motion.snapshot();motion.seek(clip.duration);
  motion.angles.forEach((angle,i)=>assert(Math.abs(angle-start.joints[i].angleRad)<1e-7,'Dance loop must close'));
  report.clips[clip.id]=stats;
  console.log(`Checked complete clip: ${clip.id} (${stats.frames} frames)`);
}
const transitionPairs=process.argv.includes('--clips-only')||process.argv.includes('--medley-only')?[]:[...MOTIONS.flatMap(from=>dances.map(to=>[from,to])),...dances.flatMap(from=>MOTIONS.filter(c=>c.category!=='dance').map(to=>[from,to]))];
for(const [from,to] of transitionPairs) {
  for(const fraction of [.2,.5,.8]) {
    motion.reset();motion.play(from.id);motion.seek(from.duration*fraction);motion.play(to.id);
    const stats=metrics();
    for(let frame=0;frame<45;frame++) {
      motion.update(1/60);checkFrame(`${from.id}→${to.id}`,frame/60,stats);
    }
    report.transitions++;
    if(report.transitions%60===0)console.log(`Checked transitions: ${report.transitions}`);
  }
}
for(const clip of dances) {
  for(const speed of [.5,1,1.5]) {
    motion.reset();motion.speed=speed;motion.play(clip.id);
    for(let frame=0;frame<120;frame++)motion.update(1/60);
    const paused=motion.snapshot();motion.playing=false;motion.update(1);
    assert.deepEqual(motion.snapshot().joints,paused.joints,'Pause must freeze dance joints');
    motion.playing=true;motion.update(1/60);assert(motion.time!==paused.time,'Resume must advance dance');
  }
  motion.speed=1;motion.loop=false;motion.seek(clip.duration-.01);motion.toggle();motion.update(.1);
  assert.equal(motion.playing,false);assert.equal(motion.time,clip.duration);
  motion.loop=true;
  motion.reset();motion.play(clip.id);motion.seek(2);motion.setEnabled(false);
  assert.equal(motion.playing,false);motion.setEnabled(true);motion.reset();
}
motion.play('medley');
assert.equal(motion.clip.duration,30,'Full choreography must last exactly 30 seconds at normal speed');
report.continuity={maxAngleJump:0,maxVelocityJump:0,maxAccelerationJump:0};
const continuityTimes=[.9,28.9,...CHOREOGRAPHY_BOUNDARIES.flatMap(t=>[t-CHOREOGRAPHY_BLEND/2,t,t+CHOREOGRAPHY_BLEND/2])];
for(let side=0;side<2;side++)for(let cycle=0;cycle<=30*CHOREOGRAPHY_STEP_RATE;cycle++)for(const contact of [.06,.44]) {
  const time=(cycle+contact-side*.5)/CHOREOGRAPHY_STEP_RATE;
  if(time>.001&&time<29.999)continuityTimes.push(time);
}
for(const boundary of continuityTimes) {
  const h=1e-4,poses=[];
  for(const delta of [-2,-1,0,1,2]) {motion.seek(boundary+delta*h);poses.push([...motion.angles]);}
  for(let i=0;i<JOINTS.length;i++) {
    const jump=Math.abs(poses[3][i]-poses[1][i]);
    const velocityJump=Math.abs((poses[2][i]-poses[1][i])/h-(poses[3][i]-poses[2][i])/h);
    const accelerationJump=Math.abs((poses[2][i]-2*poses[1][i]+poses[0][i])/h**2-(poses[4][i]-2*poses[3][i]+poses[2][i])/h**2);
    report.continuity.maxAngleJump=Math.max(report.continuity.maxAngleJump,jump);
    report.continuity.maxVelocityJump=Math.max(report.continuity.maxVelocityJump,velocityJump);
    report.continuity.maxAccelerationJump=Math.max(report.continuity.maxAccelerationJump,accelerationJump);
    assert(jump<.003,'Choreography must not snap at section blends');
    assert(velocityJump<.05,'Choreography velocity must remain continuous');
    assert(accelerationJump<2,'Choreography acceleration must remain continuous');
  }
}
report.continuity.testedBoundaries=continuityTimes.length;
const handPositions=[new THREE.Vector3(),new THREE.Vector3()];
const handRanges=[new THREE.Box3(),new THREE.Box3()];
report.choreography={durationSeconds:30,maxHandSeparation:0,maxPelvisSideOffset:0,maxTorsoTurnRadians:0,maxFrameAngleChange:0,maxPlantedFootDrift:0};
let previousAngles=null;
for(let frame=0;frame<=1800;frame++) {
  motion.seek(frame/60);
  for(let side=0;side<2;side++) {
    const name=side===0?'l_wrist_pitch':'r_wrist_pitch';
    motion.bindings.find(b=>b.joint.name===name).node.getWorldPosition(handPositions[side]);
    handRanges[side].expandByPoint(handPositions[side]);
    const target=motion.targetFeet[side];
    if(target.position.distanceTo(motion.locomotion.flatFeet[side].position)<1e-9) {
      const foot=motion.locomotion.legs[side];
      motion.locomotion.forward(foot,motion.angles,motion.baseOffset);
      report.choreography.maxPlantedFootDrift=Math.max(report.choreography.maxPlantedFootDrift,foot.position.distanceTo(target.position));
    }
  }
  report.choreography.maxHandSeparation=Math.max(report.choreography.maxHandSeparation,handPositions[0].distanceTo(handPositions[1]));
  report.choreography.maxPelvisSideOffset=Math.max(report.choreography.maxPelvisSideOffset,Math.abs(motion.baseOffset.y));
  report.choreography.maxTorsoTurnRadians=Math.max(report.choreography.maxTorsoTurnRadians,Math.abs(motion.angles[JOINTS.findIndex(j=>j.name==='torso_yaw')]));
  if(previousAngles)motion.angles.forEach((angle,i)=>report.choreography.maxFrameAngleChange=Math.max(report.choreography.maxFrameAngleChange,Math.abs(angle-previousAngles[i])));
  previousAngles=[...motion.angles];
}
report.choreography.handTravelRanges=handRanges.map(range=>range.getSize(new THREE.Vector3()).toArray());
assert(report.choreography.maxHandSeparation>1,'Choreography must visibly extend both arms');
assert(report.choreography.maxTorsoTurnRadians>.25,'Choreography must visibly turn the torso');
assert(report.choreography.maxFrameAngleChange<.13,'Consecutive rendered frames must not jump');
assert(report.choreography.maxPlantedFootDrift<.0001,'Support feet must not slide');
for(const rate of [30,120]) {
  motion.reset();motion.play('medley');
  for(let frame=0;frame<rate*9;frame++)motion.update(1/rate);
  if(rate===30)report.at30fps=[...motion.angles];
  else motion.angles.forEach((angle,i)=>assert(Math.abs(angle-report.at30fps[i])<1e-7,'Medley must be independent of display frame rate'));
}
delete report.at30fps;
await fs.mkdir(new URL('./dist/',import.meta.url),{recursive:true});
await fs.writeFile(new URL('./dist/dance-validation.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
assert(report.passed,'Dances must have no new nonadjacent mesh intersections');
