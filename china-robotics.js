import {photoFigure} from './museum-photos.js';

export const INDUSTRY_CHECKED='2026年12月3日';
export const INDUSTRY_SOURCES=[
  {id:'production',label:'国家统计局 · 2026年10月份规模以上工业生产主要数据',url:'https://www.stats.gov.cn/sj/zxfb/202611/t20261116_1965842.html',date:'2026年11月16日'},
  {id:'siasun',label:'新松 · 新能源汽车逆变器自动化装配产线再交付',url:'https://www.siasun.com/news-detail1037.html',date:'2026年11月20日'},
  {id:'unitree',label:'宇树科技 · 智能巡检方案与项目案例',url:'https://www.unitree.com/cn/industry/electricity',date:'页面未标发布日期；2026年12月3日核对'},
  {id:'ubtech',label:'优必选 · 首批400台仿生人形机器人采购合同消息',url:'https://www.ubtrobot.com/cn/news-list',date:'2026年11月11日'},
];

export const MARKET_CONTEXT={
  period:'2026年1—10月',unit:'套',kind:'规模以上工业企业产量',
  industrial:{value:874141,growth:32.3},service:{value:17266156,growth:7.1},sourceId:'production',
};

export const CHINESE_ROBOTICS=[
  {id:'siasun',name:'新松',field:'工业机器人与智能产线',title:'把机器人，接入量产的每一道工序',
    achievement:'把机器人、视觉、装配与检测接成新能源汽车逆变器生产线。',
    response:'2026年11月披露产线再次交付，项目节拍为38秒／件。',
    metric:'38',unit:'秒／件',metricLabel:'企业披露的单条产线节拍',kind:'产线交付',date:'2026年11月20日',
    signal:'项目交付可作为市场应用信号，仍需结合运行和采购数据判断。',
    boundary:'企业披露的单线指标；不代表集团销量，未取得客户独立验收数据。',
    parts:['机器人执行','视觉与检测','装配工艺','数据追溯'],sourceId:'siasun'},
  {id:'unitree',name:'宇树科技',field:'四足机器人与行业巡检',title:'让四足平台，走进有任务的现场',
    achievement:'四足平台搭载热像、摄像与气体传感器，执行电力管廊巡检。',
    response:'官网一个管廊项目配置6台，支持自主巡视与远程调度。',
    metric:'6',unit:'台',metricLabel:'官网单个电力管廊项目配置',kind:'项目部署',date:'官网案例 · 2026年12月3日核对',
    signal:'关注传感、调度与现场任务是否一起落地。',
    boundary:'6台属于单个项目，不代表全国销量；案例未标发布日期。',
    parts:['四足运动','多源感知','自主巡视','远程调度'],sourceId:'unitree'},
  {id:'ubtech',name:'优必选',field:'人形机器人与商用探索',title:'从产品路线，观察采购端的响应',
    achievement:'持续推进人形机器人，探索工业、教育与商用场景。',
    response:'2026年11月官网披露与永达合作，首批400台仿生人形机器人采购合同落地。',
    metric:'400',unit:'台',metricLabel:'企业公布的首批采购合同数量',kind:'采购合同',date:'2026年11月11日',
    signal:'后续交付、使用效果与复购，才能继续检验需求。',
    boundary:'合同不等于已交付数量、收入或工业人形机器人产量；依据官网新闻目录。',
    parts:['人形平台','产品迭代','商业渠道','采购响应'],sourceId:'ubtech'},
];

const sourceFor=id=>INDUSTRY_SOURCES.find(s=>s.id===id);
const numberWan=value=>(value/10000).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const casePhotos={siasun:'auto-line',unitree:'quadruped',ubtech:'service-robot'};

export function mountChinaRobotics(host,{onNext=()=>{}}={}){
  const abort=new AbortController();let index=0;
  const context=sourceFor(MARKET_CONTEXT.sourceId);
  host.innerHTML=`<section class="china-industry" aria-labelledby="china-industry-heading"><header class="industry-heading" tabindex="-1"><div><p>中国机器人产业</p><h2 id="china-industry-heading">成果，怎样走向市场</h2><span>三家企业，三种应用与采购信号。照片为注明年代的实拍参考，不作为下述项目的交付现场证明。</span></div><small>资料核对<br>${INDUSTRY_CHECKED}</small></header>
    <div class="industry-context"><div class="industry-context-intro"><p>产业规模</p><h3>${MARKET_CONTEXT.period}</h3><span>${MARKET_CONTEXT.kind}</span></div>${[['工业机器人',MARKET_CONTEXT.industrial],['服务机器人',MARKET_CONTEXT.service]].map(([label,stat])=>`<div class="industry-stat"><p>${label}</p><strong>${numberWan(stat.value)}<small>万套</small></strong><span>累计产量同比 <b>+${stat.growth}%</b></span></div>`).join('')}<p class="industry-context-note">${context.date}发布；数值四舍五入。产量与终端销量、国产品牌份额和人形机器人销量的统计口径不同。<a href="${context.url}" target="_blank" rel="noreferrer">国家统计局原表</a></p></div>
    <div class="industry-cases">${CHINESE_ROBOTICS.map(c=>{const source=sourceFor(c.sourceId);return `<article class="industry-case" id="company-${c.id}" aria-labelledby="company-heading-${c.id}" tabindex="-1"><div class="industry-case-photo">${photoFigure(casePhotos[c.id])}</div><div class="industry-case-content"><header class="industry-case-title"><p>${c.field}</p><h3 id="company-heading-${c.id}">${c.name}</h3></header><div class="industry-case-story"><section><h4>技术成果</h4><p>${c.achievement}</p></section><section><h4>市场反应</h4><p>${c.response}</p></section></div><aside class="industry-case-metric"><span class="industry-signal-type">${c.kind}</span><strong>${c.metric}<small>${c.unit}</small></strong><p>${c.metricLabel}</p><time>${c.date}</time></aside><footer class="industry-evidence"><p>${c.boundary}</p><a href="${source.url}" target="_blank" rel="noreferrer">企业披露原文</a><small>${source.date}</small></footer></div></article>`;}).join('')}</div>
    <div class="industry-reading"><h3>读懂市场反应</h3><dl><div><dt>项目部署</dt><dd>看使用效果、可靠性与运维。</dd></div><div><dt>采购合同</dt><dd>看后续交付、验收与复购。</dd></div><div><dt>销售收入</dt><dd>按报告期阅读，不能由订单推算。</dd></div></dl></div>
    <footer class="industry-next"><p>下一站，拆看关节、感知与控制。</p><button type="button" data-industry-next>进入天工机器人展厅 <span aria-hidden="true">→</span></button></footer></section>`;
  function select(value,{focus=true}={}){
    index=Math.max(0,Math.min(CHINESE_ROBOTICS.length-1,value));
    const target=host.querySelector(`#company-${CHINESE_ROBOTICS[index].id}`);
    target.scrollIntoView?.({block:'start',behavior:'auto'});if(focus)target.focus();
  }
  host.querySelector('[data-industry-next]').addEventListener('click',onNext,{signal:abort.signal});
  return {select,snapshot:()=>({company:CHINESE_ROBOTICS[index].id,expanded:true,visibleCompanies:CHINESE_ROBOTICS.length}),dispose(){abort.abort();host.replaceChildren();}};
}
