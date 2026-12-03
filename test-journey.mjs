import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {gzipSync} from 'node:zlib';
import {createJourney, decodeEmbeddedDocument} from './journey.js';
import {mountMuseum, museumKinematics} from './museum.js';
import {ancientMachineState} from './ancient-models.js';

const template = await fs.readFile(new URL('./template.html', import.meta.url), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));
const timers = new Map();
let timerId = 0, assertions = 0;
const nativeSetTimeout = globalThis.setTimeout, nativeClearTimeout = globalThis.clearTimeout;
const nativeConsole = globalThis.console;
const nativeFetch = globalThis.fetch;
globalThis.setTimeout = callback => {timers.set(++timerId, callback); return timerId;};
globalThis.clearTimeout = id => timers.delete(id);
function check(value, message) {assert.ok(value, message); assertions++;}
function equal(actual, expected, message) {assert.deepEqual(actual, expected, message); assertions++;}
function fixture(hash = '') {
  const {document: doc, window: win} = parseHTML(template);
  win.location = {hash};
  win.history = {replaceState(_state, _title, value) {win.location.hash = value;}};
  win.console = Object.assign(Object.create(nativeConsole), {error() {}});
  const dialog = doc.getElementById('journey-dialog');
  dialog.open = false;
  dialog.showModal = () => {dialog.open = true;};
  dialog.close = () => {dialog.open = false;};
  const createElement = doc.createElement.bind(doc);
  doc.createElement = name => {
    const element = createElement(name);
    if (name === 'iframe') Object.defineProperty(element, 'contentWindow', {value: {}});
    return element;
  };
  const send = (target, name, props = {}) => {
    const event = new win.Event(name, {bubbles: true, cancelable: true});
    Object.assign(event, props);
    target.dispatchEvent(event);
  };
  const state = {active: false, disposed: false};
  const mountHistory = () => ({setActive(active) {state.active = active;},
    snapshot: () => ({...state}), dispose() {state.disposed = true;}});
  return {doc, win, state, send, mountHistory};
}
function deferred() {let resolve, reject; const promise = new Promise((a,b) => {resolve=a;reject=b;}); return {promise,resolve,reject};}

try {
  const f = fixture();
  const calls = [];
  const journey = createJourney({...f, document:f.doc, window:f.win,
    decodePayload: async id => {calls.push(id); return `<html><body>${id}</body></html>`;}});
  equal(journey.snapshot().chapter, 'history', 'history is the first chapter');
  equal(f.doc.documentElement.dataset.era,'ancient','history uses the warm ancient theme');
  check(f.state.active, 'museum animation starts only in its own chapter');
  check(f.doc.getElementById('journey-prev').disabled, 'first chapter has no previous chapter');
  f.send(f.doc.getElementById('journey-next'), 'click');
  await flush();
  equal(journey.snapshot().chapter, 'humanoid');
  equal(f.win.location.hash,'#天工机器人','chapter URLs use Chinese exhibit names');
  equal(f.doc.documentElement.dataset.era,'modern','modern chapter changes the era theme');
  equal(f.doc.querySelectorAll('iframe').length, 1);
  check(!f.state.active, 'museum is paused outside history');
  const oldFrame = f.doc.querySelector('iframe');
  f.send(oldFrame, 'load');
  check(!f.doc.querySelector('.model-loading'), 'iframe loading curtain is removed on load');
  equal(timers.size, 0, 'successful iframe load clears timeout');
  f.send(f.win, 'message', {source:{}, data:{type:'robot-museum:open-sources'}});
  check(!f.doc.getElementById('journey-dialog').open, 'unrelated source message is ignored');
  f.send(f.win, 'message', {source:oldFrame.contentWindow, data:{type:'robot-museum:open-sources'}});
  check(f.doc.getElementById('journey-dialog').open, 'current child can open embedded source notices');
  f.send(f.doc.getElementById('journey-dialog-done'), 'click');
  f.send(f.doc.getElementById('journey-next'), 'click');
  await flush();
  equal(journey.snapshot().chapter, 'quadruped');
  equal(f.doc.querySelectorAll('iframe').length, 1, 'only one model document is mounted');
  check(!oldFrame.isConnected, 'previous browsing context is removed');
  f.send(f.doc.getElementById('journey-prev'), 'click');
  await flush();
  equal(calls, ['humanoid','quadruped'], 'returning to a model reuses decoded document cache');
  f.send(f.doc.querySelector('iframe'), 'load');
  f.send(f.doc.getElementById('tab-humanoid'), 'keydown', {key:'ArrowLeft'});
  equal(journey.snapshot().chapter, 'history', 'keyboard can switch chapters');
  f.win.location.hash = '#quadruped';
  f.send(f.win, 'hashchange');
  await flush();
  equal(journey.snapshot().chapter, 'quadruped', 'hash navigation opens the requested chapter');
  f.win.location.hash='#%E5%B7%A1%E5%B2%B3%E6%9C%BA%E5%99%A8%E7%8B%97';
  f.send(f.win,'hashchange');
  equal(journey.snapshot().chapter,'quadruped','encoded Chinese chapter hashes remain readable');
  const timeout = [...timers.values()].at(-1);
  timeout();
  const retry = f.doc.querySelector('.model-loading button');
  check(retry, 'slow model loading offers a working retry button');
  f.send(retry, 'click');
  await flush();
  equal(f.doc.querySelectorAll('iframe').length, 1, 'retry replaces the stalled iframe');
  f.send(f.win, 'pagehide');
  equal(f.doc.querySelectorAll('iframe').length, 0);
  f.send(f.win, 'pageshow', {persisted:true});
  await flush();
  equal(f.doc.querySelectorAll('iframe').length, 1, 'back-forward cache restore remounts model');
  journey.dispose();
  equal(f.doc.querySelectorAll('iframe').length, 0);
  check(f.state.disposed, 'journey disposes its museum');
  equal(timers.size, 0, 'all viewer timers are disposed');

  const r = fixture();
  const pending = {humanoid:deferred(), quadruped:deferred()};
  const race = createJourney({...r, document:r.doc, window:r.win, decodePayload:id=>pending[id].promise});
  race.selectChapter('humanoid');
  race.selectChapter('quadruped');
  pending.humanoid.resolve('<html>stale humanoid</html>');
  await flush();
  equal(r.doc.querySelectorAll('iframe').length, 0, 'late decode cannot mount a stale chapter');
  pending.quadruped.resolve('<html>current quadruped</html>');
  await flush();
  equal(r.doc.querySelector('iframe').srcdoc, '<html>current quadruped</html>');
  race.dispose();

  const e = fixture('#humanoid');
  let attempts=0;
  const errors = createJourney({...e, document:e.doc, window:e.win, decodePayload:async()=>{
    if (++attempts===1) throw new Error('test decode failure');
    return '<html>retry succeeded</html>';
  }});
  await flush();
  check(e.doc.querySelector('.model-loading.is-error button'), 'decode failure is recoverable');
  e.send(e.doc.querySelector('.model-loading button'), 'click');
  await flush();
  equal(attempts, 2, 'failed payload is removed from cache before retry');
  equal(e.doc.querySelectorAll('iframe').length, 1);
  errors.dispose();

  const b = fixture();
  const beforeHide = deferred();
  const hidden = createJourney({...b, document:b.doc, window:b.win, decodePayload:()=>beforeHide.promise});
  hidden.selectChapter('humanoid');
  b.send(b.win, 'pagehide');
  beforeHide.resolve('<html>hidden decode</html>');
  await flush();
  equal(b.doc.querySelectorAll('iframe').length, 0, 'pagehide invalidates unfinished decode');
  b.send(b.win, 'pageshow', {persisted:true});
  await flush();
  equal(b.doc.querySelectorAll('iframe').length, 1);
  hidden.dispose();

  const payload = '<!doctype html><title>离线压缩验证</title>';
  const data = b.doc.createElement('script');
  data.id='chapter-data-test';data.textContent=gzipSync(payload).toString('base64');
  b.doc.body.append(data);
  equal(await decodeEmbeddedDocument('test', b.doc), payload, 'native gzip decoding preserves Chinese text');
  const paths=b.doc.createElement('script');paths.id='chapter-data-paths';
  paths.textContent=JSON.stringify({humanoid:'payloads/humanoid.html.gz'});b.doc.body.append(paths);
  Object.defineProperty(b.doc,'baseURI',{value:'https://museum.invalid/exhibit/',configurable:true});
  globalThis.fetch=async url=>{
    equal(url.href,'https://museum.invalid/exhibit/payloads/humanoid.html.gz','static chapter URL resolves beside the site entry');
    return {ok:true,arrayBuffer:async()=>gzipSync(payload)};
  };
  equal(await decodeEmbeddedDocument('humanoid', b.doc), payload, 'static gzip chapter payload decodes for the hosted site');
  globalThis.fetch=nativeFetch;

  const m = fixture();
  const rafs = new Map();let frameId=0;
  globalThis.document=m.doc;
  globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
  globalThis.requestAnimationFrame=callback=>{rafs.set(++frameId,callback);return frameId;};
  globalThis.cancelAnimationFrame=id=>rafs.delete(id);
  globalThis.CustomEvent=m.win.CustomEvent;
  let modelId='craft',modelAngle=0,modelActive=true,modelDisposed=false,modelMounts=0;
  const museum = mountMuseum(m.doc.getElementById('museum-mount'),{mountModels:()=>{modelMounts++;return {
    select(id){modelId=id;},setAngle(angle){modelAngle=angle;},setActive(active){modelActive=active;},
    snapshot(){return {...ancientMachineState(modelId,modelAngle),available:true};},dispose(){modelDisposed=true;}
  };}});
  equal(rafs.size,1,'expanded ancient exhibit has one animation loop');
  equal(modelMounts,1,'ancient model is created alongside its introduction');
  check(museum.snapshot().ancientOpen,'ancient model is always expanded');
  const ancientCollection=m.doc.querySelector('.museum-ancient-collection');
  check(ancientCollection.closest('#history-era-ancient-machinery'),'ancient model belongs to the ancient historical stage');
  check(ancientCollection.parentElement.classList.contains('history-ancient-model-slot'),'model is in the adjacent ancient introduction column');
  check(ancientCollection.tagName==='SECTION','ancient stage has no disclosure to close');
  equal(m.doc.querySelectorAll('.history-era').length,7,'ancient preface and all robotics periods mounted together');
  equal(m.doc.querySelectorAll('.industry-case').length,3,'all enterprise cases mounted together');
  check(!m.doc.querySelector('.history-pagination'),'history has no pagination');
  check(modelMounts===1&&modelActive,'one model stage is active');
  museum.setActive(false);
  equal(rafs.size,0,'inactive museum cancels its animation loop');
  check(!modelActive,'museum also suspends its 3D stage');
  museum.setActive(true);
  check(modelActive,'returning resumes existing stage');
  equal(modelMounts,1,'returning reuses the same model stage');
  m.send(m.doc.querySelector('[data-exhibit="mozi"]'),'click');
  equal(museum.snapshot().exhibit,'mozi');
  check(m.doc.querySelector('.m-crank-scene').style.display==='none');
  const angleInput=m.doc.querySelector('.museum-angle');angleInput.value='90';
  m.send(angleInput,'input');
  check(!museum.snapshot().playing,'manual input pauses automated motion');
  check(Math.abs(museum.snapshot().angle-Math.PI/2)<1e-12);
  equal(modelId,'mozi','historical tab selects the correct 3D exhibit');
  check(Math.abs(modelAngle-Math.PI/2)<1e-12,'same angle drives geometry and displayed values');
  equal(m.doc.querySelector('.museum-reading-value-second').textContent,`${ancientMachineState('mozi',Math.PI/2).bucketHeight.toFixed(2)} 米`);
  check(!m.doc.querySelector('.m-lever-input').getAttribute('transform').includes('rotate'), 'hanging loads stay vertical');
  let nextEvents=0;m.doc.getElementById('museum-mount').addEventListener('chapter-next',()=>nextEvents++);
  m.send(m.doc.querySelector('[data-industry-next]'),'click');
  equal(nextEvents,1,'Chinese enterprise topic can advance the enclosing journey');
  m.send(m.doc.querySelector('.museum-next'),'click');
  equal(nextEvents,2,'museum entry button advances the enclosing journey');
  m.send(m.doc.querySelector('[data-exhibit="motion"]'),'click');
  check(m.doc.querySelector('.m-small-gear').style.display!=='none');
  check(m.doc.querySelector('.museum-evidence a').href.includes('wikisource.org'));
  museum.dispose();
  check(modelDisposed,'museum disposes its 3D model resources');
  equal(rafs.size,0);
  equal(m.doc.getElementById('museum-mount').children.length,0);
  let maxRodError=0;
  for(let degrees=0;degrees<=360;degrees+=.5){
    const k=museumKinematics(degrees*Math.PI/180);
    maxRodError=Math.max(maxRodError,Math.abs(k.rodActualLength-k.rodLength));
    check(k.sliderX>=158-1e-10&&k.sliderX<=302+1e-10,'slider stays inside guide travel');
    check(300+k.sliderX-23>=425&&300+k.sliderX+23<=645,'slider stays supported by both guide rails');
    check(Math.abs(k.smallGearAngle+2*k.bigGearAngle)<1e-12,'24/12 gears counter-rotate at ratio 2');
    check(Math.abs(k.inputForce*230-k.load*115)<1e-10,'lever force and moment arms balance');
  }
  check(maxRodError<1e-10,'rod constraints hold throughout a full turn');
  console.log(JSON.stringify({passed:true,assertions,maxRodLengthError:maxRodError,
    checks:['three-chapter navigation','keyboard/hash navigation','one active iframe','decode races',
      'loading retry','decode error recovery','page lifecycle','embedded source dialog','offline gzip',
      'museum controls','RAF cleanup','721 mechanism samples'],browserUsed:false},null,2));
} finally {
  globalThis.setTimeout=nativeSetTimeout;
  globalThis.clearTimeout=nativeClearTimeout;
  globalThis.fetch=nativeFetch;
  globalThis.console=nativeConsole;
}
