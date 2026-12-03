import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {CHINESE_HISTORY,mountHistoryTimeline} from './history-timeline.js';
import {CHINESE_ROBOTICS,MARKET_CONTEXT,mountChinaRobotics} from './china-robotics.js';
import {MUSEUM_PHOTOS} from './museum-photos.js';

const {document,window}=parseHTML('<html><body><div id="history"></div></body></html>');
const host=document.getElementById('history');let checks=0;
const check=(value,message)=>{assert.ok(value,message);checks++;};
const send=(node,type,props={})=>{const event=new window.Event(type,{bubbles:true,cancelable:true});Object.assign(event,props);node.dispatchEvent(event);};

const timeline=mountHistoryTimeline(host,{onIndustry:()=>{}});
check(CHINESE_HISTORY.length===7,'ancient introduction and six robotics periods');
check(timeline.snapshot().expanded,'timeline is continuously expanded');
check(timeline.snapshot().visiblePeriods===7,'all historical stages are mounted');
check(!host.querySelector('.history-pagination'),'no page-by-page pagination');
check(host.querySelectorAll('.history-era').length===7,'every stage has an article');
check(host.querySelector('.history-era--ancient .history-ancient-stories'),'ancient stories sit beside ancient stage');
check(host.querySelector('.history-era--ancient .museum-photo'),'ancient stage has a real photograph');
check(host.querySelector('.history-era--ancient .history-ancient-model-slot'),'ancient interactive model sits in its adjacent introduction');
check(host.querySelector('.history-introduction h2').textContent.includes('中国机器人发展史'),'timeline centers Chinese robotics history');
check(!host.textContent.includes('机器工业起步'),'general industrial history removed from main timeline');
const city=host.querySelector('#robot-city-apps');
check(city,'Hangzhou planning and robotics feature is mounted after the history timeline');
check(city.querySelector('h3').textContent.includes('杭州城市现场'),'the local application section is specific to Hangzhou');
check(city.textContent.includes('一主六辅三城、三江两脉八带'),'Hangzhou spatial structure is included');
check(city.textContent.includes('机器人是主角')&&city.textContent.includes('AI作辅助'),'robots lead and AI remains a supporting capability');
check(city.querySelectorAll('.city-robotics-topic').length===3,'urban renewal, ecology and emergency scenarios are covered');
check(city.querySelector('#city-fire').textContent.includes('消防机器人'),'fire-response application is included');
check(city.textContent.includes('不表示这些展陈情境已在杭州具体部署'),'illustrative scenarios are clearly distinguished from confirmed deployments');
check([...city.querySelectorAll('.hangzhou-plan-links a')].some(a=>a.getAttribute('href').includes('hangzhou.gov.cn')),'Hangzhou planning sources link to official local material');
for(const [i,p] of CHINESE_HISTORY.entries()){
  const stage=host.querySelector(`#history-era-${p.id}`);
  check(stage.textContent.includes(p.title),'stage title is visible');
  check(stage.querySelectorAll('.history-milestones li').length===2,'stage has two concise milestones');
  check(stage.querySelector('img'),'stage contains an offline photograph');
  check(stage.querySelector('img').src.startsWith('data:image/jpeg;base64,'),'stage photograph is embedded for offline viewing');
  check(stage.querySelector('.museum-photo figcaption a'),'stage photograph shows source and license');
  send(host.querySelector(`[data-period="${i}"]`),'click');
  check(timeline.snapshot().index===i,'jump navigation targets stage');
}
timeline.dispose();check(host.children.length===0,'timeline cleanup');

const industry=mountChinaRobotics(host,{onNext:()=>{}});
check(industry.snapshot().expanded,'enterprise cases are continuously expanded');
check(industry.snapshot().visibleCompanies===3,'all three enterprise cases are mounted');
check(host.querySelectorAll('.industry-case').length===3,'three enterprise articles visible');
check(!host.querySelector('.industry-selector'),'no tabbed case switcher');
check(host.querySelector('.industry-context').textContent.includes('2026年1—10月'),'market context has reporting period');
check(MARKET_CONTEXT.industrial.value===874141&&MARKET_CONTEXT.service.value===17266156,'official production values retained');
for(const c of CHINESE_ROBOTICS){
  const card=host.querySelector(`#company-${c.id}`);
  check(card.textContent.includes(c.name),'company name is visible');
  check(card.querySelector('img'),'company card has a real photograph');
  check(card.querySelector('img').src.startsWith('data:image/jpeg;base64,'),'company photograph works offline');
  check(card.querySelector('.museum-photo figcaption a'),'company image attribution is visible');
  check(card.querySelector('.industry-case-metric').textContent.includes(c.kind),'metric type is visible');
  check(card.querySelector('.industry-evidence').textContent.length>20,'evidence boundary is visible');
}
industry.dispose();check(host.children.length===0,'industry cleanup');
check(Object.keys(MUSEUM_PHOTOS).length===20,'photograph manifest includes robot-history archive images');
check(Object.values(MUSEUM_PHOTOS).every(p=>p.license&&p.source&&p.author&&p.changes),'every photograph has attribution metadata');
console.log(JSON.stringify({passed:true,checks,periods:CHINESE_HISTORY.length,companies:CHINESE_ROBOTICS.length,offlinePhotos:true},null,2));
