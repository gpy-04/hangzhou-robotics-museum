import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync, gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {tintDocument} from './presentation-theme.mjs';
import {chinesePresentationBridge} from './chinese-presentation.js';
import {INDUSTRY_SOURCES,INDUSTRY_CHECKED} from './china-robotics.js';
import {MUSEUM_PHOTOS} from './museum-photos.js';
import {buildHumanoid} from './build-humanoid.mjs';
import plazaAttribution from './assets/hangzhou-plaza/attribution.json' with {type:'json'};

const here = import.meta.dirname;
const root = path.resolve(here, '..');
const modelRoot = path.join(here, 'source-models');
const [template, shellCss, museumCss, historyCss, industryCss, sharedTheme, apollo, dog, apolloLicense, dogNotice] = await Promise.all([
  fs.readFile(path.join(here, 'template.html'), 'utf8'),
  fs.readFile(path.join(here, 'journey.css'), 'utf8'),
  fs.readFile(path.join(here, 'museum.css'), 'utf8'),
  fs.readFile(path.join(here, 'history-timeline.css'), 'utf8'),
  fs.readFile(path.join(here, 'china-robotics.css'), 'utf8'),
  fs.readFile(path.join(here, 'shared-theme.css'), 'utf8'),
  buildHumanoid(),
  fs.readFile(path.join(modelRoot, 'D1机器狗_交互结构科普.html'), 'utf8'),
  fs.readFile(path.join(modelRoot, 'Apollo许可证.txt'), 'utf8'),
  fs.readFile(path.join(modelRoot, '机器狗模型来源与许可.txt'), 'utf8'),
]);
const hash = text => createHash('sha256').update(text).digest('hex');

// Retain both working model pages as complete offline documents. Only their
// duplicate navigation is hidden; model scripts, joints and source meshes stay.
const bridge = id=>`<script>
${chinesePresentationBridge(id)}
document.addEventListener('click',function(event){
const a=event.target.closest('a');if(!a)return;
const href=a.getAttribute('href')||'';
if(/\\.(txt|md)(?:$|[?#])/.test(href)){
event.preventDefault();parent.postMessage({type:'robot-museum:open-sources'},'*');
}
});
</script>`;
const apolloStyles = `
html,body{height:100%;overflow:hidden}body{background:#171029}
.app{height:100dvh;min-height:0;max-width:none;padding:14px;grid-template-rows:minmax(0,1fr)}
.app-header,.app-footer,.skip-link{display:none!important}
main{min-height:0;padding:0;gap:16px;grid-template-columns:minmax(0,1fr) 315px}
.center{gap:12px}.workspace-heading h1{font-size:23px}.workspace-heading p{font-size:11px;margin-top:5px}
.inspector{padding:20px}.stage-shell{border-radius:11px}
.plaza-backdrop{position:absolute;inset:0;z-index:0;pointer-events:none;background:#aab4af;overflow:hidden}.plaza-backdrop img{width:100%;height:100%;object-fit:cover;object-position:100% 55%;filter:saturate(.82)}.plaza-backdrop::after{content:"";position:absolute;inset:0;background:#0c1823;opacity:var(--stage-dim,0)}#apolloCanvas{position:relative;z-index:1}.plaza-location{position:absolute;left:24px;bottom:62px;z-index:2;color:#f4f7f3;background:#20362dce;border:1px solid #a0b9a45c;border-radius:20px;padding:6px 11px;font-size:10px;letter-spacing:.06em;pointer-events:none}.is-fullscreen .plaza-location{bottom:75px}
.viewport-actions{display:flex;align-items:center;gap:12px;pointer-events:auto}.viewport-fullscreen{display:flex;align-items:center;gap:7px;min-height:38px;padding:7px 12px;background:#1c2930e8;border:1px solid #687f8b;border-radius:8px;color:#f0f5f6;cursor:pointer;font-size:12px;white-space:nowrap}.viewport-fullscreen>span:first-child{font-size:20px;line-height:1}.viewport-fullscreen:hover{background:#3d5660}.viewport-fullscreen:focus-visible,.fullscreen-dock button:focus-visible{outline:2px solid #d5eef6;outline-offset:3px}
.stage-shell:fullscreen,.stage-shell:-webkit-full-screen,.stage-shell.is-expanded{width:100vw!important;height:100dvh!important;min-height:0!important;border:0!important;border-radius:0!important;background:#bfc9c7}.stage-shell.is-expanded{position:fixed!important;inset:0!important;z-index:9999!important}.stage-shell.is-fullscreen .stage-top{top:max(18px,env(safe-area-inset-top));left:max(22px,env(safe-area-inset-left));right:max(22px,env(safe-area-inset-right))}.stage-shell.is-fullscreen .viewport-bottom{bottom:max(20px,env(safe-area-inset-bottom))}.stage-shell.is-fullscreen .model-caption{display:none}.stage-shell.is-fullscreen .viewport-bottom{justify-content:flex-end}.fullscreen-dock{display:none}.is-fullscreen .fullscreen-dock{position:absolute;z-index:5;bottom:max(20px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100% - 32px);padding:8px;background:#1b2930ed;border:1px solid #657e88;border-radius:12px;box-shadow:0 8px 30px #0003}.fullscreen-dock button{min-height:38px;white-space:nowrap;padding:8px 13px;background:#344953;border:1px solid #58707a;border-radius:7px;color:#edf3f4;font-size:12px;cursor:pointer}.fullscreen-dock button:first-child{background:#adccd3;color:#152a32;border-color:#bdd7dd}.fullscreen-dock button[aria-pressed=false]{color:#a5b3b8;background:#27353c}.fullscreen-dock button:disabled{opacity:.45;cursor:default}.fullscreen-dock output{font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;color:#cbdbdf;padding:0 8px}
.stage-shell .stage-tag{padding:9px 12px;border-radius:8px;background:#1b2930c9}.stage-shell .stage-tag b{color:#eef4f3}.stage-shell .stage-tag span{color:#d4e1df}.stage-shell .model-caption{padding:6px 9px;background:#1c2930c9;border-radius:6px;color:#e0e8e7}
.is-fullscreen.is-sequencing .fullscreen-dock{display:none}
@media(max-width:1000px){.viewport-actions .model-badge{display:none}.stage-top .action{padding:8px 12px}}
@media(max-width:600px){.is-fullscreen .fullscreen-dock{bottom:70px;gap:5px;width:max-content;padding:6px}.fullscreen-dock button{padding:8px;font-size:11px}.fullscreen-dock output{font-size:10px;padding:0 3px}.viewport-fullscreen{padding:6px 9px}.stage-shell.is-fullscreen .stage-top{left:12px;right:12px}.stage-shell.is-fullscreen .stage-tag{top:76px}}
.motion-group-label{font-size:10px;letter-spacing:.12em;color:#b4a7c6;margin:13px 0 8px;font-weight:600}
.motion-group-label span{font-size:9px;letter-spacing:0;margin-left:6px;color:#a48dbe}
.dance-label{color:#d7b4ff}.dance-presets button{border-color:#79539b;background:#35213f}
.motion-timeline{display:grid;grid-template-columns:1fr auto;gap:7px;margin:10px 0;color:#bfcbd0;font-size:10px}.motion-timeline output{font-variant-numeric:tabular-nums}.motion-timeline input{grid-column:1/-1;width:100%;margin:0;accent-color:#9fc4cc;cursor:pointer}.motion-timeline input:focus-visible{outline:2px solid #d7e8ed;outline-offset:3px}
.dance-stage-toggle{display:flex;align-items:center;gap:7px;margin:12px 0 9px;color:#d5e2e6;font-size:11px;cursor:pointer}.dance-stage-toggle input{accent-color:#9fc4cc}.dance-stage-toggle small{margin-left:auto;font-size:9px;color:#9aadb6}
.dance-presets button[aria-pressed=true]{background:#77509f;color:#fff;border-color:#bc94ec}
.dance-medley{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0 17px;padding:13px 14px;border:1px solid #719099;border-radius:9px;background:linear-gradient(120deg,#314c58,#263a43);color:#f0f5f5;text-align:left;cursor:pointer}
.dance-medley svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:1.5;flex:none}.dance-medley b{font-size:13px}.dance-medley small{display:block;margin-top:4px;font-size:10px;color:#c0cfd2}.dance-medley-arrow{margin-left:auto;font-size:12px}.dance-medley[aria-pressed=true]{border-color:#c0d9df;background:linear-gradient(120deg,#456573,#304a55)}.dance-medley:focus-visible{outline:2px solid #e1e9e9;outline-offset:3px}
@media(max-width:800px){.app{padding:10px}main{grid-template-columns:minmax(0,1fr) 285px;gap:10px}.inspector{padding:15px}.workspace-heading h1 span{display:none}.workspace-heading h1{font-size:19px}.workspace-heading p{font-size:10px}}
@media(max-width:650px){html,body{height:100%;overflow:auto}.app{height:100dvh;padding:7px;display:block;overflow:auto;min-height:0}main{display:grid;grid-template-columns:1fr;grid-template-rows:440px auto;padding:0}.center{min-height:440px;grid-template-rows:44px minmax(0,1fr);gap:9px}.workspace-heading h1{font-size:18px}.workspace-heading p{display:none}.inspector{overflow:visible;padding:18px}.stage-top{left:12px;right:12px;top:12px}.action{padding:8px 12px}.model-badge{font-size:10px}.stage-tag{top:78px;left:18px}}
`;
const dogStyles = `
:root{--bg:#171029;--panel:#1b1428;--panel-soft:#241b33;--line:rgba(194,165,217,.18);--teal:#a8dcd4;--paper:#f0eaf5}
.topbar{display:none!important}#app{grid-template-rows:minmax(0,1fr) 45px;background:#171029}
.layout{grid-template-columns:minmax(0,1fr) 340px;gap:12px;padding:12px}
.inspector{background:#1b1428;border:1px solid #423052;border-radius:11px}
.viewport{border:1px solid #423052;border-radius:11px}
.bottom-bar{background:#171029;border-top:1px solid #423052}
.motion-section{background:linear-gradient(135deg,#ae78e407,transparent)}
.motion-shortcuts{display:none}
.view-label{top:24px;left:25px}.panel-section{padding-left:21px;padding-right:21px}
@media(min-width:761px) and (max-width:1080px){.layout{grid-template-columns:minmax(0,1fr) 310px;padding:9px;gap:9px}.view-switch{left:18px!important;top:108px!important}.intro{padding:22px 20px}.intro h1{font-size:25px}}
@media(max-width:760px){#app{grid-template-rows:minmax(0,1fr) 43px}.layout{grid-template-columns:minmax(0,1fr);grid-template-rows:390px minmax(0,1fr);overflow:auto;padding:7px;gap:9px}.viewport{min-height:390px}.inspector{min-height:300px;overflow:visible}.inspector-scroll{height:auto;overflow:visible}.view-label{top:18px;left:18px}.bottom-bar{font-size:10px}.view-switch{top:92px;right:12px}}
`;
function wrap(html, css, id) {
  return tintDocument(html,id).replace('<html ', '<html data-era="modern" ').replace('</head>', `<style>${css}\n${sharedTheme}</style></head>`).replace('</body>', `${bridge(id)}</body>`);
}
const documents = {humanoid: wrap(apollo, apolloStyles,'humanoid'), quadruped: wrap(dog, dogStyles,'quadruped')};
const packed = Object.fromEntries(Object.entries(documents).map(([id, html]) => {
  const gzip = gzipSync(Buffer.from(html), {level: 9});
  if (gunzipSync(gzip).toString('utf8') !== html) throw Error(`Round trip failed: ${id}`);
  return [id, gzip];
}));
const metadata = {apolloLicense, dogNotice, sources: [
  [`${plazaAttribution.caption}（${plazaAttribution.date}）。摄影：${plazaAttribution.author}；${plazaAttribution.license}；${plazaAttribution.changes}`,plazaAttribution.source],
  ['杭州市民广场背景图片使用许可（图片及其衍生图像）',plazaAttribution.licenseUrl],
  ['《墨子·鲁问》：公输子与木鹊的记载', 'https://zh.wikisource.org/wiki/墨子/魯問'],
  ['《墨子·公输》：云梯、模拟守御与止战', 'https://zh.wikisource.org/wiki/墨子/公輸'],
  ['《墨子·经上》：几何概念的记载', 'https://zh.wikisource.org/wiki/墨子/經上'],
  ['《庄子·天地》：桔槔的记载', 'https://zh.wikisource.org/wiki/莊子/天地'],
  ['中国机械工程数字博物馆：翻车提水机械', 'https://museum.cmes.org/machinery/search/detail/e6d898ae96ba4f1e95a12f8e46e16ac4'],
  ['中国科技馆：依据《天工开物》插图复原的翻车', 'https://cstm.cdstm.cn/cszl/hxzg/jscx/art/2020/art_dcc205ff47714875aa8c140e9e207a3f.html'],
  ['中国国家博物馆：中国古代历史分期', 'https://www.chnmuseum.cn/portals/0/web/zt/gudai/default.html'],
  ['北京经开区史料：北京机器人发展图片档案', 'https://kfqgw.beijing.gov.cn/zwgkkfq/ztzl/lqztkfq/lqzx/zxxx/202604/t20260428_4619341.html'],
  ['中国科学院沈阳自动化研究所：智能机器人研究资料', 'https://sia.cas.cn/kxcb/kpwz/201512/t20151230_4505459.html'],
  ['中国国家航天局：玉兔号月球车', 'https://www.cnsa.gov.cn/n6758823/n6758838/c6770734/content.html'],
  ['中国国家航天局：玉兔二号巡视器', 'https://www.cnsa.gov.cn/n6758823/n6758844/n10663475/n10663546/c10666020/content.html'],
  ['工业和信息化部：人形机器人创新发展指导意见', 'https://www.miit.gov.cn/jgsj/kjs/wjfb/art/2023/art_50316f76a9b1454b898c7bb2a5846b79.html'],
  ['北京市人民政府：人形机器人半程马拉松', 'https://www.beijing.gov.cn/ywdt/gzdt/202504/t20250420_4069583.html'],
  ['杭州市“十五五”规划纲要：市域空间结构与发展方向', 'https://zfgb.hangzhou.gov.cn/upload/default/bigfile/2026/05/12/20260512_7b79fc5bbec7e3aa356e0197d8b9d0c1.pdf#page=68'],
  ['杭州市“十五五”规划纲要：重点流域与生态保护', 'https://zfgb.hangzhou.gov.cn/upload/default/bigfile/2026/05/12/20260512_7b79fc5bbec7e3aa356e0197d8b9d0c1.pdf#page=106'],
  ...INDUSTRY_SOURCES.map(source=>[`${source.label}（${source.date}）`,source.url]),
  ...Object.values(MUSEUM_PHOTOS).map(photo=>[`${photo.caption} 摄影／资料：${photo.author}；${photo.license}；${photo.changes}`,photo.source]),
  ...Object.values(MUSEUM_PHOTOS).filter(photo=>photo.licenseUrl).map(photo=>[`${photo.id} 图片使用许可：${photo.license}`,photo.licenseUrl]),
  ['天工展件：人形机器人原始模型资料', 'https://github.com/google-deepmind/mujoco_menagerie/tree/main/apptronik_apollo'],
  ['巡岳展件：四足机器人原始模型资料', 'https://github.com/NavBotHub/D1'],
]};
const bundle = await build({entryPoints: [path.join(here, 'journey.js')], bundle: true,
  minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'inline'});
const code = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const data = Object.entries(packed).map(([id, gzip]) => `<script id="chapter-data-${id}" type="application/octet-stream">${gzip.toString('base64')}</script>`).join('\n');
const json = JSON.stringify(metadata).replace(/</g, '\\u003c');
const styles = shellCss+'\n'+museumCss+'\n'+historyCss+'\n'+industryCss+'\n'+sharedTheme;
const staticPayloads = Object.fromEntries(Object.entries(packed).map(([id,gzip])=>[id,`payloads/${id}.${hash(gzip).slice(0,12)}.html.gz`]));
const composeHtml = payloadMarkup => template.replace('/* JOURNEY_STYLES */', styles)
  .replace('<!-- JOURNEY_PAYLOADS -->', () => `${payloadMarkup}\n<script id="journey-metadata" type="application/json">${json}</script>`)
  .replace('<!-- JOURNEY_SCRIPT -->', () => `<script>${code}</script>`);
const html = composeHtml(data);
const siteHtml = composeHtml(`<script id="chapter-data-paths" type="application/json">${JSON.stringify(staticPayloads)}</script>`);
const out = path.join(here, 'dist');
await fs.mkdir(out, {recursive: true});
const filename = '机关与机器人_三章交互展馆.html';
await fs.writeFile(path.join(out, filename), html);
await fs.writeFile(path.join(root, filename), html);
await fs.writeFile(path.join(out, 'Apollo-Apache-2.0.txt'), apolloLicense);
await fs.writeFile(path.join(out, '机器狗模型来源与许可.txt'), dogNotice);
await fs.cp(path.join(modelRoot, 'dog-licenses'), path.join(out, 'dog-licenses'), {recursive: true});
const site = path.join(out, 'site');
await fs.mkdir(path.join(site,'payloads'), {recursive:true});
// Only generated chapter payloads are replaced; content hashes prevent stale
// cached models after a deployment while allowing year-long edge caching.
for(const name of await fs.readdir(path.join(site,'payloads'))) {
  if(/^(humanoid|quadruped)(\.[a-f0-9]{12})?\.html\.gz$/.test(name))await fs.unlink(path.join(site,'payloads',name));
}
await fs.writeFile(path.join(site,'index.html'), siteHtml);
for(const [id,gzip] of Object.entries(packed)) await fs.writeFile(path.join(site,staticPayloads[id]),gzip);
await fs.writeFile(path.join(site,'_headers'),`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/
  Cache-Control: public, max-age=0, must-revalidate
/index.html
  Cache-Control: public, max-age=0, must-revalidate
/payloads/*
  Content-Type: application/octet-stream
  Cache-Control: public, max-age=31536000, immutable
`);
await fs.writeFile(path.join(site, 'Apollo-Apache-2.0.txt'), apolloLicense);
await fs.writeFile(path.join(site, '机器狗模型来源与许可.txt'), dogNotice);
await fs.cp(path.join(modelRoot, 'dog-licenses'), path.join(site, 'dog-licenses'), {recursive:true});
await fs.copyFile(path.join(here,'research/图片来源与许可.json'),path.join(site,'图片来源与许可.json'));
const report = {built: true, offline: true, output: path.join(root, filename), bytes: Buffer.byteLength(html),
  sha256: hash(html), siteOutput:path.join(site,'index.html'),siteBytes:Buffer.byteLength(siteHtml),sitePayloads:staticPayloads,
  sitePayloadBytes:Object.fromEntries(Object.entries(packed).map(([id,gzip])=>[id,gzip.byteLength])),
  chapters: ['中国历史博物馆', '天工人形机器人', '巡岳机器狗'],
  displayNames:{humanoid:'天工',quadruped:'巡岳'},historyScope:'中国机器人发展史为主，古代机械作简短引子；新增杭州城市规划中的机器人应用专题，机器人主执行、AI辅助研判；长页连续展开，古代模型紧邻介绍',industryChecked:INDUSTRY_CHECKED,
  historyLayout:'continuous-expanded',photoCount:Object.keys(MUSEUM_PHOTOS).length,photosEmbedded:true,
  humanoidMotions:['挥手招呼','原地走路','起跳落地','胜利摇摆','侧步律动','机械波浪','节拍推掌','摆臂踏点','开臂定格','三十秒炫舞','转头观察','双臂前伸','站立待机'],
  sources: {apollo: {path: 'source-models/Apollo机器人探索实验室.html', sha256: hash(await fs.readFile(path.join(modelRoot,'Apollo机器人探索实验室.html'),'utf8')), bytes: Buffer.byteLength(apollo),runtime:'humanoid/viewer.js'},
    dog: {path: 'source-models/D1机器狗_交互结构科普.html', sha256: hash(dog), bytes: Buffer.byteLength(dog)}},
  packedDocuments: Object.fromEntries(Object.entries(documents).map(([id, text]) => [id, {bytes: Buffer.byteLength(text), sha256: hash(text)}])),
  browserValidated: false};
await fs.writeFile(path.join(out, 'build-manifest.json'), JSON.stringify(report, null, 2));
await fs.copyFile(path.join(here,'research/图片来源与许可.json'),path.join(out,'图片来源与许可.json'));
await fs.copyFile(path.join(here,'research/图片来源与许可.json'),path.join(site,'图片来源与许可.json'));
console.log(JSON.stringify(report, null, 2));
