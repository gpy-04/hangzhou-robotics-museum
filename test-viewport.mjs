import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {mountViewportControls} from './humanoid/viewport-controls.js';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(native=true) {
  const {document:doc,window:win}=parseHTML('<body><div class="stage-shell"><div class="stage-top"><span class="model-badge">32 轴</span></div><div id="modelView"></div></div><button data-motion="medley"></button><button id="motionPlay"></button><input id="danceStageEnabled" type="checkbox"></body>');
  const shell=doc.querySelector('.stage-shell'),host=doc.getElementById('modelView');
  let entered=0,exited=0,dance=0,play=0,stage=0;
  shell.requestFullscreen=async()=>{entered++;if(!native)throw Error('Not supported');doc.fullscreenElement=shell;doc.dispatchEvent(new win.Event('fullscreenchange'));};
  doc.exitFullscreen=async()=>{exited++;doc.fullscreenElement=null;doc.dispatchEvent(new win.Event('fullscreenchange'));};
  doc.querySelector('[data-motion=medley]').addEventListener('click',()=>dance++);
  doc.getElementById('motionPlay').addEventListener('click',()=>play++);
  doc.getElementById('danceStageEnabled').addEventListener('click',event=>{stage++;event.currentTarget.checked=!event.currentTarget.checked;});
  const controls=mountViewportControls({host});
  const sendEscape=()=>{const event=new win.Event('keydown',{bubbles:true,cancelable:true});event.key='Escape';doc.dispatchEvent(event);return event;};
  return {doc,shell,host,controls,sendEscape,counts:()=>({entered,exited,dance,play,stage})};
}
for(const native of [true,false]) {
  const f=fixture(native),button=f.doc.getElementById('modelFullscreen');
  const motion={enabled:true,playing:true,time:14.25,clip:{id:'medley',duration:30}};
  button.click();await flush();
  assert(f.shell.classList.contains('is-fullscreen'));
  assert.equal(button.getAttribute('aria-label'),'退出模型全屏');
  assert.equal(f.host.children.length,0,'Fullscreen must retain the original model host');
  f.controls.update(.2,motion);
  assert.equal(f.doc.querySelector('.fullscreen-dock output').textContent,'14 / 30 秒');
  f.doc.querySelector('[data-viewport=play]').click();
  f.doc.querySelector('[data-viewport=dance]').click();
  f.doc.querySelector('[data-viewport=stage]').click();
  assert.deepEqual(f.counts(),{entered:1,exited:0,dance:1,play:1,stage:1},'Dock must forward actions to the original motion controls');
  assert(f.sendEscape().defaultPrevented);await flush();
  assert(!f.shell.classList.contains('is-fullscreen'));
  assert(!f.shell.classList.contains('is-expanded'));
  assert.equal(motion.time,14.25,'Exiting fullscreen must not reset the motion clock');
  assert(f.controls.blocksEscape(),'Escape exit must not propagate into the canvas reset shortcut');
  button.click();await flush();button.click();await flush();
  assert.equal(button.getAttribute('aria-pressed'),'false');
  assert.equal(f.doc.querySelectorAll('.fullscreen-dock').length,1,'Repeated toggles must not duplicate controls');
}
console.log('Passed: native and fallback fullscreen, Escape, original action controls, time preservation and repeated toggles');
