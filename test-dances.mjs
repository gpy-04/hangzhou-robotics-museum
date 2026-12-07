import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {loadTestRobot} from './humanoid/test-model.mjs';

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
  units:'metres',meshCount:meshes.length,testedMeshPairs:pairs.length,baselineContacts:[...baseline],clips:{},transitions:0,failures:[],collisionPairs:{}};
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
    for(const hit of hits)report.collisionPairs[`${label}:${hit}`]=(report.collisionPairs[`${label}:${hit}`]||0)+1;
    if(report.failures.length<30)report.failures.push({label,time,hits});
  }
  metrics.frames++;
}
const metrics=()=>({frames:0,maxSoleTargetError:0,minFootHeight:Infinity});
for(const clip of dances) {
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
const transitionPairs=process.argv.includes('--clips-only')?[]:[...MOTIONS.flatMap(from=>dances.map(to=>[from,to])),...dances.flatMap(from=>MOTIONS.filter(c=>c.category!=='dance').map(to=>[from,to]))];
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
const segmentDuration=20/3;
for(let segment=1;segment<6;segment++) {
  motion.seek(segment*segmentDuration-1e-4);const before=motion.angles.slice();
  motion.seek(segment*segmentDuration+1e-4);
  motion.angles.forEach((angle,i)=>assert(Math.abs(angle-before[i])<1e-5,'Medley segments must join without a pose snap'));
}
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
