import {mountMuseum} from './museum.js';

const CHAPTERS = [
  {id: 'history', title: '中国历史博物馆', hash:'中国历史', order: '第一章', next: '进入天工机器人'},
  {id: 'humanoid', title: '天工人形机器人', hash:'天工机器人', order: '第二章', next: '进入巡岳机器狗'},
  {id: 'quadruped', title: '巡岳机器狗', hash:'巡岳机器狗', order: '第三章', next: '回到中国历史馆'},
];
const chapterFromHash=hash=>{
  let value=hash.replace(/^#/,'');try{value=decodeURIComponent(value);}catch{}
  return CHAPTERS.find(chapter=>chapter.hash===value||chapter.id===value)?.id||'history';
};

// One active document means one active WebGL viewer. Leaving a model hall
// removes its entire browsing context, including its animation loop and GPU data.
export function createJourney({document: doc = document, window: win = window,
  mountHistory = mountMuseum, decodePayload = decodeEmbeddedDocument} = {}) {
  const $ = id => doc.getElementById(id);
  const museum = mountHistory($('museum-mount'));
  const tabs = [...doc.querySelectorAll('.chapter-tab')];
  const cache = new Map();
  let current = '', generation = 0, iframe = null, timer = null;
  const shell = doc.querySelector('.journey');
  const dialog = $('journey-dialog');
  const controllers = [];
  function listen(node, name, handler) {
    node.addEventListener(name, handler);
    controllers.push(() => node.removeEventListener(name, handler));
  }
  function releaseModel() {
    clearTimeout(timer);
    if (iframe) { iframe.remove(); iframe.srcdoc = ''; iframe = null; }
    for (const id of ['humanoid', 'quadruped']) $(`${id}-mount`).replaceChildren();
  }
  function showGuide(sources = false) {
    if (!dialog.open) dialog.showModal();
    const details = doc.querySelector('.journey-sources');
    if (sources) { details.open = true; details.scrollIntoView?.({block: 'nearest'}); }
  }
  function loadingPanel(host, id) {
    const layer = doc.createElement('div');
    layer.className = 'model-loading';
    layer.setAttribute('role', 'status');
    layer.innerHTML = `<i aria-hidden="true"></i><b>正在开启${CHAPTERS.find(c => c.id === id).title}展厅</b><p>首次进入会载入当前模型；只准备正在参观的展厅。</p>`;
    host.append(layer);
    return layer;
  }
  async function loadModel(id, token) {
    const host = $(`${id}-mount`), layer = loadingPanel(host, id);
    try {
      if (!cache.has(id)) cache.set(id, decodePayload(id, doc).catch(error => { cache.delete(id); throw error; }));
      const html = await cache.get(id);
      if (token !== generation || id !== current) return;
      iframe = doc.createElement('iframe');
      iframe.title = `${CHAPTERS.find(c => c.id === id).title}交互模型`;
      iframe.setAttribute('allow', 'fullscreen');
      iframe.setAttribute('referrerpolicy', 'no-referrer');
      iframe.addEventListener('load', () => {
        if (token !== generation) return;
        clearTimeout(timer);
        // The source page owns its own model-loading indicator after DOM load.
        layer.remove();
      }, {once: true});
      iframe.srcdoc = html;
      host.prepend(iframe);
      timer = setTimeout(() => {
        if (token !== generation || !layer.isConnected) return;
        layer.querySelector('p').textContent = '模型正在准备。若持续没有出现，可以重新载入本展厅。';
        const retry = doc.createElement('button');
        retry.type = 'button';
        retry.textContent = '重新载入本展厅';
        retry.addEventListener('click', () => selectChapter(id, {force: true}));
        layer.append(retry);
      }, 20000);
    } catch (error) {
      if (token !== generation) return;
      layer.classList.add('is-error');
      layer.innerHTML = '<b>展厅没有成功打开</b><p>请使用支持三维图形与压缩数据展开的新版浏览器。</p><button type="button">重新载入本展厅</button>';
      layer.querySelector('button').addEventListener('click', () => selectChapter(id, {force: true}));
      win.console?.error('Model chapter failed:', error);
    }
  }
  function selectChapter(id, {writeHash = true, focus = false, force = false} = {}) {
    const index = CHAPTERS.findIndex(chapter => chapter.id === id);
    if (index < 0 || (current === id && !force)) return;
    current = id;
    const token = ++generation;
    releaseModel();
    museum.setActive(id === 'history');
    shell.dataset.chapter = id;
    doc.documentElement.dataset.era = id === 'history' ? 'ancient' : 'modern';
    $('journey-era-label').textContent = id === 'history' ? '中国机器人发展史' : id==='humanoid'?'天工机器人展厅':'巡岳机器狗展厅';
    for (const chapter of CHAPTERS) $(`panel-${chapter.id}`).hidden = chapter.id !== id;
    for (const button of tabs) {
      const active = button.dataset.chapter === id;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      button.querySelector('.chapter-status').textContent = active ? '正在参观' : '→';
    }
    $('journey-prev').disabled = index === 0;
    $('journey-position').textContent = `${CHAPTERS[index].order} / 共三章`;
    $('journey-next').innerHTML = `${CHAPTERS[index].next} <span aria-hidden="true">→</span>`;
    doc.title = `${CHAPTERS[index].title} · 机关与机器人`;
    if (writeHash) win.history.replaceState(null, '', `#${CHAPTERS[index].hash}`);
    if (focus) tabs[index].focus();
    if (id !== 'history') void loadModel(id, token);
  }
  tabs.forEach((button, index) => {
    listen(button, 'click', () => selectChapter(button.dataset.chapter));
    listen(button, 'keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index+1)%3;
      if (event.key === 'ArrowLeft') next = (index+2)%3;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = 2;
      if (next !== undefined) {event.preventDefault(); selectChapter(CHAPTERS[next].id, {focus: true});}
    });
  });
  listen($('journey-prev'), 'click', () => selectChapter(CHAPTERS[Math.max(0, CHAPTERS.findIndex(c => c.id === current)-1)].id));
  listen($('journey-next'), 'click', () => selectChapter(CHAPTERS[(CHAPTERS.findIndex(c => c.id === current)+1)%3].id));
  listen($('museum-mount'), 'chapter-next', () => selectChapter('humanoid'));
  listen(doc.querySelector('.journey-brand'), 'click', event => {event.preventDefault(); selectChapter('history');});
  listen($('journey-help'), 'click', () => showGuide());
  for (const id of ['journey-dialog-close', 'journey-dialog-done']) listen($(id), 'click', () => dialog.close());
  listen(win, 'hashchange', () => selectChapter(chapterFromHash(win.location.hash), {writeHash: false}));
  listen(win, 'message', event => {
    if (event.source !== iframe?.contentWindow || event.data?.type !== 'robot-museum:open-sources') return;
    showGuide(true);
  });
  listen(win, 'pagehide', () => {generation++; museum.setActive(false); releaseModel();});
  listen(win, 'pageshow', event => {
    if (event.persisted) selectChapter(current, {writeHash: false, force: true});
  });
  selectChapter(chapterFromHash(win.location.hash));
  return {selectChapter, snapshot: () => ({chapter: current, mountedModelFrames: iframe ? 1 : 0,
    cachedDocuments: [...cache.keys()], museum: museum.snapshot?.()}), dispose() {
    generation++;
    releaseModel();
    museum.dispose();
    controllers.forEach(remove => remove());
  }};
}

export async function decodeEmbeddedDocument(id, doc) {
  const pathData = doc.getElementById('chapter-data-paths')?.textContent.trim();
  if (pathData) {
    const files = JSON.parse(pathData);
    if (!files[id]) throw new Error(`Missing chapter payload path: ${id}`);
    const response = await fetch(new URL(files[id], doc.baseURI));
    if (!response.ok) throw new Error(`Chapter payload request failed: ${response.status}`);
    const bytes = await response.arrayBuffer();
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }
  const encoded = doc.getElementById(`chapter-data-${id}`)?.textContent.trim();
  if (!encoded) throw new Error(`Missing embedded chapter: ${id}`);
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

if (typeof document !== 'undefined' && document.getElementById('museum-mount') && !globalThis.__JOURNEY_TEST__) {
  const metadata = JSON.parse(document.getElementById('journey-metadata').textContent);
  document.getElementById('apollo-license').textContent = metadata.apolloLicense;
  document.getElementById('dog-license-notice').textContent = metadata.dogNotice;
  const sources = document.getElementById('journey-source-links');
  for (const [label, url] of metadata.sources) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    sources.append(link);
  }
  window.robotMuseum = createJourney();
}
