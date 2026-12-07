import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Script} from 'node:vm';
import {parseHTML} from 'linkedom';
import {transform} from 'esbuild';
import {tintScript} from './presentation-theme.mjs';
import {chinesePresentationBridge,mountChinesePresentation} from './chinese-presentation.js';
import {CHINESE_HISTORY} from './history-timeline.js';
import {buildHumanoid} from './build-humanoid.mjs';

const sha256=data=>createHash('sha256').update(data).digest('hex');
const manifest=JSON.parse(await fs.readFile(new URL('./dist/build-manifest.json',import.meta.url),'utf8'));
const html=await fs.readFile(new URL('./dist/机关与机器人_三章交互展馆.html',import.meta.url),'utf8');
const {document}=parseHTML(html);
assert.equal(sha256(html),manifest.sha256);
assert.equal(Buffer.byteLength(html),manifest.bytes);
assert.equal(sha256(await fs.readFile(manifest.output,'utf8')),sha256(html),'desktop entry and dist output match');
assert.equal(document.querySelectorAll('.chapter-tab').length,3);
assert.equal(document.querySelectorAll('[role="tabpanel"]').length,3);
assert.equal(document.getElementById('tab-humanoid').textContent.includes('天工'),true);
assert.equal(document.getElementById('tab-quadruped').textContent.includes('巡岳'),true);
assert.equal(document.querySelectorAll('script[src],link[rel="stylesheet"],iframe[src]').length,0,'shell has no external runtime dependencies');
const scripts=doc=>[...doc.querySelectorAll('script')].filter(el=>!['application/octet-stream','application/json'].includes(el.type)).map(el=>el.textContent);
for(const script of scripts(document))new Script(script);
const inputRoot=new URL('./',import.meta.url);
const decoded={};
for(const [id,key] of [['humanoid','apollo'],['quadruped','dog']]){
  const source=await fs.readFile(new URL(manifest.sources[key].path,inputRoot),'utf8');
  assert.equal(sha256(source),manifest.sources[key].sha256,`${key} source file unchanged`);
  const payload=document.getElementById(`chapter-data-${id}`).textContent;
  const childHtml=gunzipSync(Buffer.from(payload,'base64')).toString('utf8');
  assert.equal(sha256(childHtml),manifest.packedDocuments[id].sha256);
  const sitePayload = await fs.readFile(new URL(`./dist/site/${manifest.sitePayloads[id]}`, import.meta.url));
  assert.equal(sha256(gunzipSync(sitePayload).toString('utf8')),manifest.packedDocuments[id].sha256,
    `${id} Cloudflare payload matches the offline document`);
  const child=parseHTML(childHtml).document;
  const original=parseHTML(key==='apollo'?await buildHumanoid():source).document;
  assert.equal(child.querySelectorAll('script[src],link[rel="stylesheet"]').length,0,`${key} scripts and CSS are inline`);
  assert.equal(child.querySelectorAll('img[src^="http"],source[src^="http"],video[src^="http"],audio[src^="http"]').length,0);
  const childScripts=scripts(child),sourceScripts=scripts(original);
  assert.equal(childScripts.length,sourceScripts.length+1,'only the license navigation bridge is appended');
  let recoloredScripts=0;
  for(let i=0;i<sourceScripts.length;i++){
    const expected=tintScript(sourceScripts[i],id);
    assert.equal(sha256(childScripts[i]),sha256(expected),`${key} model script ${i} changes only the documented presentation colors`);
    await transform(childScripts[i],{loader:'js',target:'es2022',format:'esm'}).catch(error=>{
      throw new Error(`${key} script ${i} syntax failed: ${error.errors?.[0]?.text||'parse error'}`);
    });
    if(expected!==sourceScripts[i])recoloredScripts++;
  }
  assert.equal(recoloredScripts,1,`${key} scene colors are unified with the shell`);
  for(const payloadElement of original.querySelectorAll('script[type="application/octet-stream"]'))
    assert.equal(sha256(child.getElementById(payloadElement.id).textContent),sha256(payloadElement.textContent),'embedded mesh data unchanged');
  new Script(childScripts.at(-1));
  assert.ok(childScripts.at(-1).includes(chinesePresentationBridge(id)),'self-contained Chinese presentation bridge is included');
  const presentation=mountChinesePresentation(child,id);
  assert.ok(!/[a-z]/i.test(child.querySelector('title').textContent),'embedded document uses Chinese title after presentation');
  presentation.dispose();
  decoded[id]={bytes:Buffer.byteLength(childHtml),originalScriptCount:sourceScripts.length,
    presentationColorChangesOnly:true,chinesePresentation:true,unchangedMeshPayloads:true,externalRuntimeElements:0};
}
const report={passed:true,bytes:manifest.bytes,sha256:manifest.sha256,chapters:manifest.chapters,
  historyPeriods:CHINESE_HISTORY.length,historyScope:manifest.historyScope,displayNames:manifest.displayNames,
  compressedDocumentsVerified:decoded,originalFilesUnchanged:true,sitePayloadsVerified:true,browserValidated:false,
  limitation:'This automated check validates document integrity and offline dependencies. Browser rendering and interaction are checked separately.'};
await fs.writeFile(new URL('./dist/validation.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
