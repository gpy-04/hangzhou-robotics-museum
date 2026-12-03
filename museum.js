import {mountAncientModels, ancientMachineState} from './ancient-models.js';
import {mountHistoryTimeline} from './history-timeline.js';
import {mountChinaRobotics} from './china-robotics.js';

const EXHIBITS = [
  {
    id: 'craft', title: '龙骨水车', subtitle: '木链刮板，连续提水',
    label: '中国古代提水器械', heading: '让水沿着木槽，走上田埂。',
    description: '龙骨水车又叫翻车。上端的主动轮牵引木链，刮水板沿长槽循环，把低处的水送往高处。展件采用手摇驱动的结构原理。',
    evidence: '中国机械工程数字博物馆介绍了长槽、两端链轮、木链和刮水板的连接方式。这里依据这一原理制作模型，尺寸、转速和水流为教学设定，不对应某件出土实物。',
    principle: '一条回路，持续完成提水', detail: '观察槽内向上运动的刮水板，再绕到侧面看回程。链轮、木链与刮板必须按同一个循环相位配合。',
    connection: '现代机器人也依靠连续传动与关节约束，把执行器的运动传到需要的位置。',
    source: 'https://museum.cmes.org/machinery/search/detail/e6d898ae96ba4f1e95a12f8e46e16ac4', sourceName: '中国机械工程数字博物馆', quote: '木链循环，水随板上',
  },
  {
    id: 'mozi', title: '桔槔', subtitle: '长杆配重，往复提水',
    label: '《庄子》中的提水器', heading: '借一端的重量，提起另一端。',
    description: '一根长杆绕支点摆动，短臂上的配重帮助长臂提起水桶。《庄子·天地》已有相关叙述。拖动角度，观察配重、水桶与长杆怎样一起移动。',
    evidence: '《庄子·天地》以“后重前轻”描述这类提水器。展件表现支点、配重和吊桶关系，比例与运动幅度为教学设定；不将它认定为鲁班或墨家的发明。',
    principle: '配重与力臂，一起分担负载', detail: '长臂能获得较大的提水行程，短臂配重提供另一侧力矩。水桶在杆端下方垂直悬挂，不能随着长杆一起翻转。',
    connection: '机器人关节同样需要考虑负载与力矩；执行器的选择也受到力臂和行程的影响。',
    source: 'https://zh.wikisource.org/wiki/莊子/天地', sourceName: '《庄子·天地》', quote: '后重前轻，挈水若抽',
  },
  {
    id: 'motion', title: '传动剖看', subtitle: '沿着木链，看清运动回路',
    label: '从器械到运动链', heading: '换个角度，看见部件怎样配合。',
    description: '同一台龙骨水车，从侧面更容易看清链轮、木链和刮水板的相对位置。转动展件，观察去程与回程怎样绕成一条封闭回路。',
    evidence: '这是器械原理的教学剖看，不是古代工程图纸的精确复刻。旁附曲柄、齿轮和杠杆简图用于比较基础原理，也不主张古代器械与今天机器人之间存在已证实的直接技术谱系。',
    principle: '连接与约束，让运动形成回路', detail: '驱动轮持续转动，链板就沿固定路线循环。拆看之后，再回到整机，把每个运动部件放回它所属的传动路径。',
    connection: '继续进入机器人展厅，观察这些运动原理如何与传感器、计算和关节控制结合。',
    source: 'https://zh.wikisource.org/wiki/墨子/經上', sourceName: '《墨子·经上》', quote: '结构决定运动的可能',
  },
];

const TAU = Math.PI * 2;
export function museumKinematics(angle, armRatio = 2) {
  const crankRadius = 72, rodLength = 230;
  const x = crankRadius * Math.cos(angle), y = crankRadius * Math.sin(angle);
  const sliderX = x + Math.sqrt(rodLength * rodLength - y * y);
  return {angle, crankRadius, rodLength, crank: {x, y}, sliderX,
    rodActualLength: Math.hypot(sliderX-x, y),
    bigGearAngle: angle, smallGearAngle: -2*angle,
    leverAngle: .20*Math.sin(angle), armRatio, inputForce: 120/armRatio, load: 120};
}

function gearPath(teeth, radius) {
  const points = [];
  const root = (teeth-2.5)/(teeth+2);
  for (let i = 0; i < teeth; i++) for (const [fraction, scale] of [[0,root],[.18,root],[.28,1],[.67,1],[.77,root],[1,root]]) {
    const a = (i+fraction)/teeth*TAU;
    points.push(`${(Math.cos(a)*radius*scale).toFixed(2)},${(Math.sin(a)*radius*scale).toFixed(2)}`);
  }
  return `M${points.join('L')}Z`;
}

export function mechanismSVG() {
  const bolts = [[180,180],[784,180],[180,442],[784,442]].map(([x,y]) => `<g transform="translate(${x} ${y})"><circle r="8" fill="#151410"/><circle r="6" fill="url(#m-brass)"/><path d="M-3 0h6" stroke="#4d351b" stroke-width="2"/></g>`).join('');
  const grain = Array.from({length:19},(_,i)=>`<path d="M150 ${171+i*15}C300 ${156+i*15} 460 ${187+i*15} 812 ${168+i*15}"/>`).join('');
  const spokes = [0,60,120].map(a=>`<rect x="-69" y="-7" width="138" height="14" rx="5" transform="rotate(${a})" fill="url(#m-wood-edge)" stroke="#b18547"/>`).join('');
  return `<svg viewBox="0 0 1000 620" class="museum-mechanism" role="img" aria-label="可互动的曲柄连杆与杠杆现代原理展台">
  <defs>
    <linearGradient id="m-wood" x2=".9" y2="1"><stop stop-color="#83592f"/><stop offset=".45" stop-color="#50351e"/><stop offset="1" stop-color="#352619"/></linearGradient>
    <linearGradient id="m-wood-edge" x2="0" y2="1"><stop stop-color="#c39455"/><stop offset=".28" stop-color="#8d6236"/><stop offset="1" stop-color="#422d1b"/></linearGradient>
    <linearGradient id="m-brass" x2=".6" y2="1"><stop stop-color="#f3dba3"/><stop offset=".2" stop-color="#c89c50"/><stop offset=".56" stop-color="#765225"/><stop offset=".78" stop-color="#bd8e43"/><stop offset="1" stop-color="#e0bd79"/></linearGradient>
    <linearGradient id="m-iron" x2=".2" y2="1"><stop stop-color="#7d8176"/><stop offset=".28" stop-color="#424d46"/><stop offset="1" stop-color="#141d19"/></linearGradient>
    <radialGradient id="m-glow"><stop stop-color="#b28b4d" stop-opacity=".15"/><stop offset="1" stop-color="#b28b4d" stop-opacity="0"/></radialGradient>
    <filter id="m-shadow" x="-.3" y="-.3" width="1.6" height="1.8"><feDropShadow dx="0" dy="13" stdDeviation="10" flood-opacity=".45"/></filter>
    <filter id="m-small-shadow" x="-.3" y="-.3" width="1.6" height="1.8"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-opacity=".6"/></filter>
    <pattern id="m-grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#d2b77d" stroke-opacity=".045"/></pattern>
    <marker id="m-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0l7 4-7 4" fill="none" stroke="#e0bd79" stroke-width="1.2"/></marker>
  </defs>
  <rect width="1000" height="620" fill="url(#m-grid)"/><ellipse cx="500" cy="320" rx="470" ry="290" fill="url(#m-glow)"/>
  <path d="M104 488h758l48 37H64z" fill="#251e16" stroke="#796445"/><path d="M64 525h846v19H64z" fill="#141713" stroke="#64563b"/><path d="M92 544h790v9H92z" fill="#0d110f"/>
  <g filter="url(#m-shadow)"><rect x="146" y="158" width="672" height="310" rx="12" fill="url(#m-wood)" stroke="#997240" stroke-width="2"/><rect x="156" y="168" width="652" height="290" rx="8" fill="none" stroke="#bd975c" stroke-opacity=".23"/>
    <g fill="none" stroke="#251c12" stroke-width="2" opacity=".28">${grain}</g>
    <path d="M168 250H795M168 381H795" stroke="#1e1b13" stroke-width="3" opacity=".5"/>${bolts}
  </g>
  <g class="m-crank-scene">
    <path d="M425 276h220v26H425zM425 357h220v26H425z" fill="url(#m-iron)" stroke="#a8986b" stroke-opacity=".55"/>
    <path d="M425 302h220v7H425zM425 350h220v7H425z" fill="url(#m-brass)"/>
    <path d="M425 328H645" stroke="#eedbb3" stroke-opacity=".23" stroke-dasharray="4 8"/>
    <g transform="translate(300 330)" class="m-big-gear">
      <path d="${gearPath(24,91)}" transform="translate(0 6)" fill="#2d2314"/>
      <path d="${gearPath(24,91)}" fill="url(#m-wood-edge)" stroke="#b69353" stroke-width="1.3"/>
      <circle r="72" fill="#32291b" stroke="#d5ad68" stroke-width="3"/>
      ${spokes}<circle r="25" fill="url(#m-brass)" stroke="#d5b779"/>
    </g>
    <g class="m-small-gear" transform="translate(426 330)"><path d="${gearPath(12,49)}" fill="url(#m-brass)" stroke="#e0bf82"/><circle r="26" fill="#282b22"/><path d="M-24 0h48M0-24v48" stroke="#aa8548" stroke-width="10"/><circle r="13" fill="url(#m-iron)" stroke="#d3af6c"/></g>
    <g class="m-rod" filter="url(#m-small-shadow)"><path class="m-rod-back" stroke="#2c2116" stroke-width="23" stroke-linecap="round"/><path class="m-rod-front" stroke="url(#m-brass)" stroke-width="17" stroke-linecap="round"/><path class="m-rod-line" stroke="#f4db9a" stroke-opacity=".45" stroke-width="1.5"/></g>
    <g class="m-slider" filter="url(#m-small-shadow)"><rect x="-23" y="-28" width="46" height="56" rx="5" fill="url(#m-wood-edge)" stroke="#e0b572"/><rect x="-14" y="-23" width="28" height="46" rx="3" fill="url(#m-iron)" stroke="#b99b62"/><circle r="9" fill="url(#m-brass)"/><path d="M-4 0h8" stroke="#48351f" stroke-width="2"/></g>
    <g class="m-crank-pin"><circle r="14" fill="#6f4c25" stroke="#edcc87"/><circle r="7" fill="url(#m-iron)" stroke="#d7bb7d"/></g>
    <g transform="translate(300 330)"><circle r="14" fill="url(#m-iron)" stroke="#d7bb7d"/><circle r="5" fill="#bfa16d"/></g>
    <path class="m-crank-radius" stroke="#dec084" stroke-width="2" stroke-dasharray="4 5" fill="none"/>
    <path d="M203 330a97 97 0 0 1 25-65" fill="none" stroke="#e0bd79" stroke-width="1.5" marker-end="url(#m-arrow)"/>
    <g fill="#d2be95" font-family="Microsoft YaHei, sans-serif" font-size="15"><text x="190" y="224">转动输入</text><text x="621" y="250">往复输出</text><text x="360" y="408">连杆</text></g>
    <g stroke="#d4b77d" stroke-width="1" fill="none" opacity=".7"><path d="M220 232v29"/><path d="M656 259v21"/><path d="M389 397v-27"/></g>
    <path d="M458 424H602" stroke="#d8bd85" stroke-width="1" marker-start="url(#m-arrow)" marker-end="url(#m-arrow)"/><text x="530" y="448" text-anchor="middle" fill="#bdab87" font-size="12">滑块行程</text>
  </g>
  <g class="m-lever-scene" style="display:none">
    <path d="M396 425l73-117 73 117z" fill="url(#m-wood-edge)" stroke="#d1a56c" stroke-width="2"/><path d="M440 407l29-53 29 53z" fill="#2b291e" stroke="#e4bf7b" stroke-opacity=".5"/>
    <rect x="379" y="425" width="180" height="22" rx="4" fill="url(#m-iron)" stroke="#be9b61"/>
    <g class="m-lever-beam" transform="translate(469 305)">
      <rect x="-250" y="-17" width="405" height="34" rx="6" fill="url(#m-wood-edge)" stroke="#e2bb78" stroke-width="1.5"/>
      <path d="M-240-5H145" stroke="#d5ad70" stroke-opacity=".4"/>
    </g>
    <g class="m-lever-input" transform="translate(239 322)"><path d="M0 0v56" stroke="#cdb382" stroke-width="3"/><rect x="-25" y="56" width="50" height="47" rx="7" fill="url(#m-brass)" stroke="#ddbb7a"/><text x="0" y="84" text-anchor="middle" font-size="12" fill="#30291c">输入</text></g>
    <g class="m-lever-load" transform="translate(584 322)"><path d="M0 0v56" stroke="#cdb382" stroke-width="3"/><rect x="-34" y="56" width="68" height="60" rx="7" fill="url(#m-iron)" stroke="#ddbb7a"/><path d="M-25 70h50M-25 82h50M-25 94h50" stroke="#c2a56d" stroke-opacity=".35"/><text x="0" y="138" text-anchor="middle" font-size="13" fill="#d8c296">负载</text></g>
    <circle cx="469" cy="305" r="16" fill="url(#m-brass)" stroke="#ead2a0"/><circle cx="469" cy="305" r="6" fill="#413a2b"/>
    <g fill="#d4c098" font-family="Microsoft YaHei, sans-serif" font-size="15"><text x="239" y="208">施力端</text><text x="568" y="208">负载端</text><text x="449" y="477">支点</text></g>
    <path d="M239 219v35M584 219v35" stroke="#d8bd85" stroke-width="1" marker-end="url(#m-arrow)"/>
    <path d="M239 164H469M469 164H584" stroke="#a88d5a" stroke-width="1"/>
    <path d="M239 157v14M469 157v14M584 157v14" stroke="#a88d5a"/>
    <text x="354" y="150" text-anchor="middle" fill="#bca477" font-size="13">输入力臂 2</text><text x="527" y="150" text-anchor="middle" fill="#bca477" font-size="13">负载力臂 1</text>
  </g>
  <g><rect x="343" y="535" width="313" height="34" rx="3" fill="#24271f" stroke="#8e7950"/><text x="500" y="557" text-anchor="middle" fill="#c4af83" font-family="Microsoft YaHei, sans-serif" font-size="12" letter-spacing="2">现代机构原理示意 · 非文物复原</text></g>
  </svg>`;
}

export function mountMuseum(host, {mountModels = mountAncientModels} = {}) {
  const abort = new AbortController();
  const signal = abort.signal;
  host.innerHTML = `<section class="museum" aria-label="第一章，历史博物馆">
    <header class="museum-heading"><div><p class="museum-kicker">第一章 · 中国历史博物馆</p><h1>中国机器人发展史</h1><p class="museum-intro">从早期研究、空间探索，到服务机器人与具身智能。古代机械只作简短引子。</p></div><div class="museum-seal" aria-hidden="true">机<br>器<br>人<br>史</div></header>
    <div class="museum-history-mount"></div>
    <div class="museum-industry-mount"></div>
    <section class="museum-ancient-collection" aria-label="古代介绍旁的机械体验"><div class="museum-ancient-content">
    <div class="museum-collection-heading" tabindex="-1"><div><p>古代机械体验</p><h2>边读，边转动机关</h2></div></div>
    <nav class="museum-tabs" aria-label="历史展品">${EXHIBITS.map((e,i)=>`<button type="button" data-exhibit="${e.id}" class="${i===0?'selected':''}" aria-pressed="${i===0}"><span>${e.title}</span><small>${e.subtitle}</small></button>`).join('')}</nav>
    <div class="museum-room"><div class="museum-display"><div class="museum-display-title"><span>古代器械展台</span><b class="museum-display-name">龙骨水车</b><span class="museum-live"><i></i><em>转动中</em></span></div><div class="museum-ancient-stage" aria-label="古代机械三维展台"></div><p class="museum-model-hint">拖动旋转 · 滚轮缩放 <span>原理模型，尺寸与速度为教学设定</span></p>
      <div class="museum-console"><button type="button" class="museum-play" aria-pressed="true"><span>Ⅱ</span> 暂停机构</button><label>驱动相位<input class="museum-angle" type="range" min="0" max="360" step=".1" value="36" aria-label="手动调节器械演示相位"><output class="museum-angle-value">36°</output></label><button type="button" class="museum-reset">复位</button></div>
      <div class="museum-reading"><p><span class="museum-reading-label">曲柄转角</span><b class="museum-reading-value">36°</b></p><p><span class="museum-reading-label-second">滑块位置</span><b class="museum-reading-value-second">0.0%</b></p><span class="museum-reading-note">数值与机构位置同步</span></div>
      <details class="museum-diagram"><summary>展开机械原理简图</summary>${mechanismSVG()}</details>
    </div>
    <aside class="museum-story"><p class="museum-story-label"></p><h2></h2><p class="museum-description"></p><details class="museum-evidence"><summary>模型依据</summary><p></p><a target="_blank" rel="noreferrer"></a></details></aside></div>
    </div></section>
    <footer class="museum-footer"><p>继续看中国机器人企业的技术成果与市场应用。</p><button type="button" class="museum-next">进入人形机器人展厅 <span aria-hidden="true">→</span></button></footer>
  </section>`;
  const element = host.querySelector('.museum');
  const $ = selector => element.querySelector(selector);
  let current = EXHIBITS[0], angle = Math.PI/5, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = true, stageVisible = true, raf = 0, previous = 0;
  const all = selector => element.querySelectorAll(selector);
  const collection=$('.museum-ancient-collection');
  const history=mountHistoryTimeline($('.museum-history-mount'),{
    onIndustry(){const heading=$('.industry-heading');heading.scrollIntoView?.({block:'start',behavior:'auto'});heading.focus();},
  });
  $('.history-ancient-model-slot').append(collection);
  const industry=mountChinaRobotics($('.museum-industry-mount'),{
    onNext(){host.dispatchEvent(new CustomEvent('chapter-next',{bubbles:true}));},
  });
  let ancient = null;
  let ancientAttempted=false;
  function ensureAncient(){
    if(ancientAttempted)return;
    ancientAttempted=true;
    try {
      ancient=mountModels($('.museum-ancient-stage'));
      ancient.select(current.id);ancient.setAngle(angle);
      if(ancient.snapshot().available === false){
        $('.museum-diagram').open = true;
        $('.museum-model-hint').hidden = true;
        $('.museum-reading').hidden = true;
      }
    }
    catch (error) {
      $('.museum-ancient-stage').innerHTML = '<p class="museum-model-fallback">三维展台需要浏览器支持 WebGL。可继续操作下方的机构原理简图。</p>';
      $('.museum-diagram').open = true;
      $('.museum-model-hint').hidden = true;
      $('.museum-reading').hidden = true;
      console.warn('Ancient model stage unavailable:', error.message);
    }
  }
  function updateStageActivity(){
    ensureAncient();
    ancient?.setActive(active&&stageVisible&&!document.hidden);
    if((!active||!stageVisible||document.hidden)&&raf){cancelAnimationFrame(raf);raf=0;}
    restart();
  }

  function paint() {
    const state = museumKinematics(angle);
    ancient?.setAngle(angle);
    const cx = 300, cy = 330, px = cx+state.crank.x, py = cy+state.crank.y;
    const sx = cx+state.sliderX, degrees = angle*180/Math.PI;
    $('.m-big-gear').setAttribute('transform',`translate(300 330) rotate(${degrees})`);
    $('.m-small-gear').setAttribute('transform',`translate(426 330) rotate(${-2*degrees+7.5})`);
    $('.m-slider').setAttribute('transform',`translate(${sx} 330)`);
    for (const selector of ['.m-rod-back','.m-rod-front','.m-rod-line']) $(selector).setAttribute('d',`M${px} ${py}L${sx} ${cy}`);
    $('.m-crank-pin').setAttribute('transform',`translate(${px} ${py})`);
    $('.m-crank-radius').setAttribute('d',`M300 330L${px} ${py}`);
    $('.m-lever-beam').setAttribute('transform',`translate(469 305) rotate(${state.leverAngle*180/Math.PI})`);
    for (const [selector, arm] of [['.m-lever-input', -230], ['.m-lever-load', 115]]) {
      const x = 469 + arm*Math.cos(state.leverAngle) - 17*Math.sin(state.leverAngle);
      const y = 305 + arm*Math.sin(state.leverAngle) + 17*Math.cos(state.leverAngle);
      $(selector).setAttribute('transform', `translate(${x} ${y})`);
    }
    $('.museum-angle').value=String(degrees);
    $('.museum-angle-value').textContent=`${Math.round(degrees)}°`;
    const machine = ancientMachineState(current.id,angle);
    $('.museum-reading-value').textContent = current.id==='mozi' ? `${(machine.leverAngle*180/Math.PI).toFixed(1)}°` : `${Math.round(degrees)}°`;
    $('.museum-reading-value-second').textContent = current.id==='mozi' ? `${machine.bucketHeight.toFixed(2)} 米` : `${machine.chainDistance.toFixed(2)} 米`;
  }

  function syncPlay() {
    $('.museum-play').innerHTML=playing?'<span>Ⅱ</span> 暂停机构':'<span>▶</span> 播放机构';
    $('.museum-play').setAttribute('aria-pressed',String(playing));
    $('.museum-live').classList.toggle('is-paused',!playing);
    $('.museum-live em').textContent=playing?'演示中':'手动观察';
  }
  function select(id) {
    current = EXHIBITS.find(e=>e.id===id) || EXHIBITS[0];
    element.dataset.exhibit=current.id;
    for (const button of all('[data-exhibit]')) {
      const selected=button.dataset.exhibit===current.id;
      button.classList.toggle('selected',selected);
      button.setAttribute('aria-pressed',String(selected));
    }
    $('.museum-story-label').textContent=current.label;
    $('.museum-story h2').textContent=current.heading;
    $('.museum-description').textContent=current.description;
    $('.museum-evidence p').textContent=current.evidence;
    $('.museum-evidence a').href=current.source;
    $('.museum-evidence a').textContent=`查看依据：${current.sourceName} ↗`;
    $('.museum-display-name').textContent=current.id==='mozi'?'桔槔提水':current.id==='motion'?'龙骨水车 · 传动剖看':'龙骨水车';
    ancient?.select(current.id);
    $('.m-lever-scene').style.display=current.id==='mozi'?'':'none';
    $('.m-crank-scene').style.display=current.id==='mozi'?'none':'';
    $('.m-small-gear').style.display=current.id==='motion'?'':'none';
    $('.museum-reading-label').textContent=current.id==='mozi'?'长杆倾角':'驱动轮转角';
    $('.museum-reading-label-second').textContent=current.id==='mozi'?'桶心高度':'轮周位移';
    $('.museum-reading-note').textContent='与三维展件同步 · 教学尺寸';
    paint();
  }
  function tick(now) {
    raf=0;
    const dt=previous?Math.min((now-previous)/1000,.05):0;
    previous=now;
    if(active&&stageVisible&&playing&&!document.hidden) {angle=(angle+dt*.52)%TAU;paint();}
    if(active&&stageVisible&&playing&&!document.hidden) raf=requestAnimationFrame(tick);
  }
  function restart() {
    previous=0;
    if(!raf&&active&&stageVisible&&playing&&!document.hidden) raf=requestAnimationFrame(tick);
  }
  for(const button of all('[data-exhibit]')) button.addEventListener('click',()=>select(button.dataset.exhibit),{signal});
  $('.museum-play').addEventListener('click',()=>{playing=!playing;syncPlay();restart();},{signal});
  $('.museum-angle').addEventListener('input',event=>{playing=false;angle=Number(event.target.value)*Math.PI/180;syncPlay();paint();},{signal});
  $('.museum-reset').addEventListener('click',()=>{angle=0;paint();},{signal});
  $('.museum-next').addEventListener('click',()=>host.dispatchEvent(new CustomEvent('chapter-next',{bubbles:true})),{signal});
  document.addEventListener('visibilitychange',updateStageActivity,{signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change',event=>{if(event.matches){playing=false;syncPlay();}},{signal});
  select(current.id);syncPlay();updateStageActivity();
  const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    stageVisible=entries.some(entry=>entry.isIntersecting);updateStageActivity();
  },{root:host.closest('#panel-history'),rootMargin:'100px'}):null;
  visibilityObserver?.observe(collection);
  return {
    setActive(value){active=!!value;updateStageActivity();},
    snapshot(){return {exhibit:current.id,playing,active,stageVisible,ancientOpen:true,...museumKinematics(angle),history:history.snapshot(),industry:industry.snapshot(),model:ancient?.snapshot()};},
    dispose(){active=false;abort.abort();visibilityObserver?.disconnect();history.dispose();industry.dispose();if(raf)cancelAnimationFrame(raf);ancient?.dispose();host.replaceChildren();},
  };
}
