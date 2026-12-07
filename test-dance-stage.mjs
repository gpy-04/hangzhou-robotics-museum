import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DanceStage} from './humanoid/dance-stage.js';

function fixture() {
  const scene=new THREE.Scene(),key=new THREE.DirectionalLight(0xffffff,1.8),fill=new THREE.DirectionalLight(0xcceeff,.85),rim=new THREE.DirectionalLight(0xbbaaff,1.3);
  const grid=new THREE.GridHelper(8,32);grid.material.transparent=true;grid.material.opacity=.32;
  const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.01),new THREE.MeshBasicMaterial({opacity:.52,transparent:true}));
  const stage=new DanceStage({scene,key,fill,rim,grid,guideRings:[ring]});
  const motion={enabled:true,manual:false,playing:true,time:0,clip:{category:'dance',duration:30}};
  return {stage,motion,key,fill,rim,grid,ring};
}
const {stage,motion,key,fill,grid,ring}=fixture();
const settings={enabled:true,reducedMotion:false};
assert.equal(stage.snapshot().visible,false);
const reveal=[];
for(let i=0;i<156;i++){motion.time=(i+1)/60;stage.update(1/60,motion,settings);reveal.push(stage.amount);}
assert(reveal[0]<.001&&reveal[77]>.45&&reveal[77]<.55&&reveal.at(-1)>.9999,'Podium must gradually appear over 2.6 seconds');
assert(reveal.every((value,i)=>!i||value>=reveal[i-1]),'Entrance must be monotonic');
stage.podium.geometry.computeBoundingBox();
assert(stage.podium.geometry.boundingBox.max.y<.00301,'Podium must stay below the calibrated soles');
assert.equal(stage.spots.some(light=>light.castShadow),false,'Dance lights must not add shadow passes');
const capture=()=>({time:stage.time,beams:stage.beams.map(b=>({p:b.mesh.position.toArray(),q:b.mesh.quaternion.toArray(),color:b.material.uniforms.color.value.toArray(),opacity:b.material.uniforms.opacity.value})),
  spots:stage.spots.map(s=>({intensity:s.intensity,target:s.target.position.toArray()})),floorTime:stage.floorMaterial.uniforms.time.value});
motion.playing=false;const paused=capture();
for(let i=0;i<120;i++)stage.update(1/60,motion,settings);
assert.deepEqual(capture(),paused,'Paused choreography must freeze beams, color and pulse');
motion.time=15;stage.update(0,motion,settings);assert.equal(stage.time,15,'Seeking must also seek lighting');
settings.enabled=false;
for(let i=0;i<91;i++)stage.update(1/60,motion,settings);
assert(stage.amount<1e-8&&!stage.group.visible,'Light switch must dismiss the entire stage');
assert.equal(key.intensity,1.8);assert.equal(fill.intensity,.85);assert.equal(grid.material.opacity,.32);assert.equal(ring.material.opacity,.52);
assert(stage.spots.every(light=>light.intensity===0),'Hidden stage must not leave spotlights on');
settings.enabled=true;motion.playing=true;
let reference;
for(const rate of [30,120]) {
  const f=fixture();
  for(let frame=0;frame<rate;frame++){f.motion.time=(frame+1)/rate;f.stage.update(1/rate,f.motion,settings);}
  if(rate===30)reference=f.stage.amount;
  else assert(Math.abs(f.stage.amount-reference)<1e-12,'Entrance must be independent of display frame rate');
  f.stage.dispose();
}
settings.reducedMotion=true;stage.update(1,motion,settings);const reduced=capture();
motion.time=20;stage.update(0,motion,settings);
assert.deepEqual(capture().beams,reduced.beams,'Reduced motion must keep stage beams stationary');
motion.enabled=false;stage.update(1,motion,settings);assert.equal(stage.group.visible,false,'Cutaway and exploded views must dismiss the stage');
motion.enabled=true;motion.playing=false;motion.time=30;stage.update(1,motion,settings);assert.equal(stage.group.visible,false,'Finished non-loop dance must dismiss the stage');
stage.dispose();
console.log(JSON.stringify({passed:true,checks:['2.6-second gradual reveal','pause and seek sync','frame-rate independence','ground clearance','light switch restores environment','no additional shadow passes','reduced motion','mode switch','end of dance']},null,2));
