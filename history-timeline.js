import {photoFigure} from './museum-photos.js';

const ARCHIVE='https://kfqgw.beijing.gov.cn/zwgkkfq/ztzl/lqztkfq/lqzx/zxxx/202604/t20260428_4619341.html';
const CHANG_E_2013='https://www.cnsa.gov.cn/n6758823/n6758838/c6770734/content.html';
const CHANG_E_2019='https://www.cnsa.gov.cn/n6758823/n6758844/n10663475/n10663546/c10666020/content.html';
const HUMAN_ROBOT='https://www.miit.gov.cn/jgsj/kjs/wjfb/art/2023/art_50316f76a9b1454b898c7bb2a5846b79.html';
const MARATHON='https://www.beijing.gov.cn/ywdt/gzdt/202504/t20250420_4069583.html';
const CIM_GUIDE='https://www.gov.cn/zhengce/zhengceku/2020-09/25/5546996/files/8b001bb0d928490d9bbc36b13329ab29.pdf';
const EMERGENCY_ROBOTS='https://www.miit.gov.cn/jgsj/zbys/wjfb/art/2024/art_58dd1108fa614d97b83984232d36d56b.html';
const NANJING_FOREST_FIRE='https://www.nanjing.gov.cn/zt/xfaqts/202511/t20251113_5688459.html';
const HANGZHOU_PLAN='https://zfgb.hangzhou.gov.cn/upload/default/bigfile/2026/05/12/20260512_7b79fc5bbec7e3aa356e0197d8b9d0c1.pdf#page=68';
const HANGZHOU_ECO='https://zfgb.hangzhou.gov.cn/upload/default/bigfile/2026/05/12/20260512_7b79fc5bbec7e3aa356e0197d8b9d0c1.pdf#page=106';

// Ancient mechanisms remain a short preface. The main reading line follows
// Chinese robotics research, exploration, service and embodied machines.
export const CHINESE_HISTORY=[
  {id:'ancient-machinery',name:'古代引子',date:'先秦至清',era:'古代',title:'机械巧思，作为一段引子',
    summary:'杠杆、链传动与水利器械，展现古人观察运动、解决实际问题的经验。它们是中国机械文化的早期片段；机器人史的主线从现代研究起步。',
    milestones:[['典籍记述','《墨子》有木鹊与守城机关的故事；《庄子》记下桔槔提水。'],['原理体验','旁边的古代模型可转动观察，只用于解释结构与运动。']],
    photo:'chain-pump',source:'https://www.chnmuseum.cn/portals/0/web/zt/gudai/default.html',sourceLabel:'中国国家博物馆',exhibit:'craft'},
  {id:'robot-origins',name:'研究起步',date:'1970年代',era:'机器人研究',title:'机器人走进中国科研视野',
    summary:'早期探索从方案讨论、机构设计与科普展示开始。机器人逐渐成为科研人员与公众都能看见的新课题。',
    milestones:[['七十年代','北京钢铁学院学员展示机械设计方案，留下早期探索影像。'],['1979年','北京市青少年科普活动展出遥控机器人。']],
    photo:'robot-1979',source:ARCHIVE,sourceLabel:'北京经开区史料 · 北京日报图片'},
  {id:'robot-research',name:'科研推进',date:'1980年代',era:'机器人研究',title:'科研团队开始协同攻关',
    summary:'研究从单项机械构想走向机构、控制与感知的综合探索，机器人逐步进入国家科技计划和专业研究组织的视野。',
    milestones:[['1986年','国家高技术研究发展计划启动。'],['1987年','智能机器人主题办公室设立，机器人研究进入国家计划支持。']],
    photo:'robot-1986',source:ARCHIVE,sourceLabel:'北京经开区史料 · 北京日报图片',sources:[
      {label:'北京经开区史料',url:ARCHIVE},
      {label:'中国科学院沈阳自动化研究所',url:'https://sia.cas.cn/kxcb/kpwz/201512/t20151230_4505459.html'}]},
  {id:'robot-specialized',name:'专用探索',date:'1990年代',era:'机器人研究',title:'从实验室走向具体任务',
    summary:'机器人开始面向重复、危险或需要精细控制的任务探索应用，研究者也持续改进自主控制与可靠运行能力。',
    milestones:[['1991年','国产喷涂机器人进入当时报刊报道，成为早期应用记录之一。'],['研究重点','围绕特种作业、运动控制与现场适应能力继续积累。']],
    photo:'robot-1991',source:ARCHIVE,sourceLabel:'北京经开区史料 · 北京晚报图片'},
  {id:'robot-service',name:'走进生活',date:'2000年代',era:'应用拓展',title:'机器人开始承担更具体的服务任务',
    summary:'远程医疗、公共设施巡检等场景，让机器人在人的操作与机器执行之间建立新的协作方式。',
    milestones:[['2001年','机器人辅助远程脑外科手术成为当时的重要报道。'],['2006年','管道探测机器人用于检查污水管线，承担人员不易进入的工作。']],
    photo:'robot-2006',source:ARCHIVE,sourceLabel:'北京经开区史料 · 北京日报图片'},
  {id:'robot-exploration',name:'天地探索',date:'2010年代',era:'应用拓展',title:'机器人走向月面，也走进公众视野',
    summary:'空间探测展现自主移动与远程操控能力；服务机器人则通过展览与公共体验，进入更多人的日常想象。',
    milestones:[['2013年','“玉兔号”随嫦娥三号在月面开展巡视探测。'],['2019年','“玉兔二号”驶上月球背面，继续开展巡视与科学探测。']],
    photo:'robot-2015',source:CHANG_E_2013,sourceLabel:'中国国家航天局',sources:[
      {label:'北京经开区史料 · 2015年机器人大会',url:ARCHIVE},
      {label:'中国国家航天局 · 玉兔号',url:CHANG_E_2013},
      {label:'中国国家航天局 · 玉兔二号',url:CHANG_E_2019}]},
  {id:'robot-embodied',name:'具身智能',date:'2020年代至今',era:'当代',title:'从能展示，走向能持续完成任务',
    summary:'四足与人形机器人把感知、运动和决策放在同一台机器上验证。真实场地中的平衡、续航、避障与连续动作，成为新的观察重点。',
    milestones:[['2023年','工业和信息化部发布人形机器人创新发展指导意见。'],['2025年4月19日','北京亦庄举行全球首个人形机器人半程马拉松，机器人完成开放路线竞赛。']],
    photo:'robot-2025-crop',source:MARATHON,sourceLabel:'北京市人民政府 · 赛事报道',sources:[
      {label:'工业和信息化部 · 人形机器人创新发展指导意见',url:HUMAN_ROBOT},
      {label:'北京市人民政府 · 人形机器人半程马拉松',url:MARATHON}],industry:true},
];
export const DEFAULT_HISTORY_PERIOD='robot-origins';

function eraCopy(p){
  const sources=p.sources||[{label:p.sourceLabel||'史料出处',url:p.source}];
  return `<div class="history-era-copy"><p class="history-date">${p.era} <span>${p.date}</span></p><h3 id="history-heading-${p.id}">${p.title}</h3><p class="history-summary">${p.summary}</p><ol class="history-milestones">${p.milestones.map(([date,text])=>`<li><b>${date}</b><span>${text}</span></li>`).join('')}</ol>${p.exhibit?`<div class="history-ancient-stories"><p><b>鲁班巧思</b>《墨子·鲁问》以木鹊故事讨论巧技与用途。</p><p><b>墨家机关</b>《墨子·公输》记述云梯与模拟攻守。</p><small>典籍没有提供木鹊的完整结构；旁展器械不归为鲁班或墨家的发明。</small></div>`:''}<footer class="history-era-footer">${p.industry?'<button type="button" data-history-industry>继续看中国机器人企业成果</button>':''}${sources.map(s=>`<a href="${s.url}" target="_blank" rel="noreferrer">${s.label}</a>`).join('')}</footer></div>`;
}

function cityRobotics(){
  const topics=[
    {id:'city-plan',eyebrow:'城市更新',title:'机器狗走进街巷，记录真实变化',text:'面向老旧街区、公共空间与市政设施，机器狗可按路线采集影像和空间数据。AI辅助标出疑似裂缝、占道或设施异常，规划人员结合现场核查，判断更新的轻重缓急。',source:'杭州城市空间发展方向',url:HANGZHOU_PLAN},
    {id:'city-patrol',eyebrow:'江河与生态空间',title:'让移动机器人巡看水岸与绿道',text:'杭州规划关注钱塘江、苕溪、大运河、千岛湖等重点流域。展陈可用机器狗沿水岸查看步道、护栏、照明与排水口；AI辅助比对巡检记录，异常由管理人员复核处置。',source:'杭州“十五五”规划·流域与生态保护',url:HANGZHOU_ECO},
    {id:'city-fire',eyebrow:'韧性城市与消防应急',title:'机器人先探路，消防员掌握指挥权',text:'在高温、浓烟或有害气体环境，消防机器人和机器狗可前出侦察、回传热像与气体信息、搭载应急装备。AI协助整理现场信息，救援人员依据实况研判并下达处置指令。',source:'应急机器人应用指导意见',url:EMERGENCY_ROBOTS},
  ];
  return `<section class="city-robotics" id="robot-city-apps" aria-labelledby="city-robotics-heading"><header class="city-robotics-heading"><div><p>杭州城市规划馆 · AI与机器人</p><h3 id="city-robotics-heading">让机器人走进杭州城市现场</h3></div><p><b>机器人是主角：</b>负责移动、巡查与执行；<b>AI作辅助：</b>协助识别和整理信息；规划师、城管与消防人员负责研判和决策。</p></header><div class="hangzhou-plan-intro"><div class="hangzhou-plan-copy"><p class="hangzhou-plan-kicker">从城市结构到现场任务</p><h4>读懂杭州，才能知道机器人该去哪里</h4><p>杭州“十五五”规划延续“<b>一主六辅三城、三江两脉八带</b>”空间格局，强调多中心、网络化、组团式、集约型发展，并推动东西并进、南北互动。机器人把规划视角带到街巷、水岸和市政设施，AI帮助归纳巡检线索。</p><p>这是一种面向规划展示的协作情境：机器人采集的只是局部现场信息，不能替代测绘、法定规划、专业调查或人的判断。</p><div class="hangzhou-plan-links"><a href="${HANGZHOU_PLAN}" target="_blank" rel="noreferrer">杭州“十五五”规划纲要·市域空间布局</a><a href="${CIM_GUIDE}" target="_blank" rel="noreferrer">城市信息模型技术导则</a></div></div><div class="hangzhou-plan-priorities" aria-label="杭州规划关注方向"><div><b>多中心发展</b><span>东西并进、南北互动，主城与辅城协同</span></div><div><b>城市更新</b><span>保护老城历史格局肌理，推动街区活力更新</span></div><div><b>水岸生态</b><span>聚焦钱塘江、苕溪、大运河、千岛湖等重点流域</span></div><div><b>韧性安全</b><span>完善风险监测预警和应急协同，增强城市韧性</span></div></div></div><div class="city-robotics-flow" aria-label="机器人、人工智能与城市专业人员的协作流程"><div><b>机器人到现场</b><span>行走、巡查、测量、回传</span></div><i aria-hidden="true"></i><div><b>AI辅助看信息</b><span>识别异常、比对变化、归类线索</span></div><i aria-hidden="true"></i><div><b>专业人员做决定</b><span>制定规划、派修或组织救援</span></div></div><div class="city-robotics-topics">${topics.map(topic=>`<article class="city-robotics-topic" id="${topic.id}"><p>${topic.eyebrow}</p><h4>${topic.title}</h4><span>${topic.text}</span><a href="${topic.url}" target="_blank" rel="noreferrer">${topic.source}</a></article>`).join('')}</div><p class="city-robotics-note">本专题用机器人应用场景解释杭州规划方向，不表示这些展陈情境已在杭州具体部署。城市信息模型用于整合空间与城市感知数据；巡检线索是规划与运维研判的补充。<a href="${CIM_GUIDE}" target="_blank" rel="noreferrer">城市信息模型技术导则</a> · <a href="${NANJING_FOREST_FIRE}" target="_blank" rel="noreferrer">机器狗参与森林消防演练的案例</a></p></section>`;
}

export function mountHistoryTimeline(host,{onIndustry=()=>{}}={}){
  const abort=new AbortController();let index=1;
  host.dataset.historyEra='expanded';
  host.innerHTML=`<section class="history-scroll" aria-label="中国机器人发展史长卷"><div class="history-introduction"><div><p class="history-eyebrow">从科研探索，到真实任务</p><h2>中国机器人发展史</h2></div><p>古代机械只作短引，主线从现代机器人研究起步。各阶段全部展开，沿时间向下阅读；随后走进杭州城市规划中的机器人应用。</p></div><nav class="history-periods" aria-label="跳到机器人发展阶段">${CHINESE_HISTORY.map((p,i)=>`<button type="button" data-period="${i}" aria-controls="history-era-${p.id}"><small>${p.date}</small><b>${p.name}</b></button>`).join('')}</nav><div class="history-stages">${CHINESE_HISTORY.map(p=>`<article class="history-era ${p.exhibit?'history-era--ancient':'history-era--modern'}" id="history-era-${p.id}" aria-labelledby="history-heading-${p.id}" tabindex="-1">${p.exhibit?`${eraCopy(p)}${photoFigure(p.photo,{compact:true})}<div class="history-ancient-model-slot" aria-label="古代介绍旁的互动模型"></div>`:`<div class="history-visual">${photoFigure(p.photo)}</div>${eraCopy(p)}`}</article>`).join('')}</div>${cityRobotics()}<p class="history-boundary">古代机械与现代机器人分段展示；这里梳理的是中国机器人自身的发展线索。</p></section>`;
  function select(value,{focus=true}={}){
    index=Math.max(0,Math.min(CHINESE_HISTORY.length-1,value));
    const target=host.querySelector(`#history-era-${CHINESE_HISTORY[index].id}`);
    target.scrollIntoView?.({block:'start',behavior:'auto'});
    if(focus)target.focus();
  }
  for(const [i,button]of [...host.querySelectorAll('[data-period]')].entries())button.addEventListener('click',()=>select(i),{signal:abort.signal});
  host.querySelector('[data-history-industry]').addEventListener('click',onIndustry,{signal:abort.signal});
  return {select,snapshot:()=>({index,period:CHINESE_HISTORY[index].id,expanded:true,visiblePeriods:CHINESE_HISTORY.length}),dispose(){abort.abort();host.replaceChildren();}};
}
