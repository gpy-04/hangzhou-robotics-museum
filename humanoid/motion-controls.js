import {ApolloMotion, JOINTS, MOTIONS} from './motion.js';
import {icon} from './icons.js';

const degrees = radians => radians * 180 / Math.PI;
const labelOf = name => {
  const labels = {torso:'腰部',neck:'头颈',shoulder:'肩',elbow:'肘',wrist:'腕',hip:'髋',knee:'膝',ankle:'踝'};
  const axes = {yaw:'转向',roll:'侧转',pitch:'俯仰',aa:'外展',ie:'内外旋',fe:'屈伸',pd:'跖屈 / 背屈'};
  const parts = name.split('_');
  const side = parts[0] === 'l' ? '左' : parts[0] === 'r' ? '右' : '';
  return side + labels[parts.at(-2)] + ' · ' + axes[parts.at(-1)];
};

export function mountMotionControls({host, setMode}) {
  const panel = document.createElement('section');
  panel.className = 'motion-panel';
  panel.setAttribute('aria-label', '机器人关节动作');
  panel.innerHTML = `
    <div class="section-heading"><h2>动作控制</h2><span>${MOTIONS.length} 组预设</span></div>
    <p class="motion-subtitle">一键播放完整舞蹈，也可以单独挑选动作。</p>
    <button type="button" class="dance-medley" data-motion="medley" disabled aria-pressed="false">${icon('victory')}<span><b>三十秒炫舞</b><small>十段编舞 · 全身联动 · 连贯衔接</small></span><span class="dance-medley-arrow">▶</span></button>
    <div class="motion-playback">
      <button type="button" id="motionPlay" disabled>${icon('play')}<span>播放</span></button>
      <button type="button" id="motionReset" disabled title="恢复初始站姿">复位</button>
      <label class="motion-speed-label"><select id="motionSpeed" aria-label="动作播放速度"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select></label>
      <label class="motion-loop-label"><input id="motionLoop" type="checkbox" checked>循环</label>
    </div>
    <div class="motion-timeline"><label for="motionTime">动作进度</label><output id="motionTimeLabel">0:00 / 0:30</output><input id="motionTime" type="range" min="0" max="30" step="0.01" value="0" aria-label="动作进度，可拖动查看姿态" disabled></div>
    <label class="dance-stage-toggle"><input id="danceStageEnabled" type="checkbox" checked><span>舞台灯光</span><small>柔光 · 渐入</small></label>
    <span class="motion-status" id="motionStatus" role="status" aria-live="off">正在连接关节</span>
    <h3 class="motion-group-label">基础动作</h3>
    <div class="motion-presets">${MOTIONS.filter(clip=>clip.category!=='dance').map(clip => `<button type="button" data-motion="${clip.id}" disabled aria-pressed="false">${icon(clip.id)}<span>${clip.label}</span></button>`).join('')}</div>
    <h3 class="motion-group-label dance-label">庆祝舞蹈 <span>全身联动</span></h3>
    <div class="motion-presets dance-presets">${MOTIONS.filter(clip=>clip.category==='dance'&&!clip.sequence).map(clip => `<button type="button" data-motion="${clip.id}" disabled aria-pressed="false">${icon(clip.id)}<span>${clip.label}</span></button>`).join('')}</div>
    `;
  document.getElementById('motionMount').append(panel);

  const manualPanel = document.createElement('details');
  manualPanel.className = 'joint-panel';
  manualPanel.innerHTML = `
    <summary>手动调关节 <span>32 轴</span></summary>
    <div class="joint-panel-body"><label for="jointSelect">选择关节</label>
      <select id="jointSelect" disabled>${[
        ['躯干', /^torso_/], ['头颈', /^neck_/], ['左臂', /^l_(shoulder|elbow|wrist)/],
        ['右臂', /^r_(shoulder|elbow|wrist)/], ['左腿', /^l_(hip|knee|ankle)/], ['右腿', /^r_(hip|knee|ankle)/],
      ].map(([label, pattern]) => `<optgroup label="${label}">${JOINTS.filter(joint => pattern.test(joint.name)).map(joint => `<option value="${joint.name}"${joint.name === 'r_elbow_fe' ? ' selected' : ''}>${labelOf(joint.name)}</option>`).join('')}</optgroup>`).join('')}</select>
      <div class="joint-angle-row"><code id="jointName">r_elbow_fe</code><output id="jointAngle">−22.9°</output></div>
      <input id="jointAngleRange" type="range" min="-150" max="10" step="0.1" aria-label="关节角度（度）" disabled>
      <div class="joint-limits"><span id="jointMin">−150°</span><span>原模型行程</span><span id="jointMax">10°</span></div>
      <p>拖动滑块可定格姿态；点击动作按钮恢复演示。</p>
    </div>`;
  document.getElementById('jointMount').append(manualPanel);

  const find = id => document.getElementById(id);
  const play = find('motionPlay'), reset = find('motionReset');
  const status = find('motionStatus');
  const timeline=find('motionTime'),timeLabel=find('motionTimeLabel');
  const clock=value=>`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
  const jointSelect = find('jointSelect'), range = find('jointAngleRange');
  const buttons = [...panel.querySelectorAll('[data-motion]')];
  let motion = null;
  let lastStatus = '';
  let uiElapsed = 0;

  function refresh() {
    if (!motion) return;
    const enabled = motion.enabled;
    panel.classList.toggle('is-suspended', !enabled);
    panel.classList.toggle('is-playing', motion.playing && enabled);
    for (const button of buttons) {
      if(button.disabled)button.disabled = false;
      const pressed=String(!motion.manual && button.dataset.motion === motion.clip.id);
      if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
    }
    play.disabled = !enabled;
    reset.disabled = !enabled;
    jointSelect.disabled = !enabled;
    range.disabled = !enabled;
    const playLabel = motion.playing ? '暂停' : '播放';
    if (play.querySelector('span').textContent !== playLabel) play.innerHTML = icon(motion.playing ? 'pause' : 'play') + `<span>${playLabel}</span>`;
    play.setAttribute('aria-label', motion.playing ? '暂停关节动作' : '播放关节动作');
    const text = !enabled ? '选择动作即可返回整机' : motion.manual ? '手动姿态 · 已暂停动作' : `${motion.playing ? '播放中' : '已暂停'} · ${motion.phaseLabel || motion.clip.label}`;
    if (text !== lastStatus) {status.textContent = text; lastStatus = text;}
    timeline.disabled=!enabled;
    timeline.max=String(motion.clip.duration);
    timeline.value=String(motion.time);
    const timeText=`${clock(motion.time)} / ${clock(motion.clip.duration)}`;
    if(timeLabel.textContent!==timeText)timeLabel.textContent=timeText;
    timeline.setAttribute('aria-valuetext',`${motion.time.toFixed(1)} 秒，共 ${motion.clip.duration.toFixed(1)} 秒`);
    // Manual joint readouts are expensive and invisible while collapsed.
    if(!manualPanel.open)return;
    const index = JOINTS.findIndex(joint => joint.name === jointSelect.value);
    const joint = JOINTS[index];
    find('jointName').textContent = joint.name;
    range.min = String(degrees(joint.positionRangeRad[0]));
    range.max = String(degrees(joint.positionRangeRad[1]));
    range.value = String(degrees(motion.angles[index]));
    find('jointAngle').value = `${degrees(motion.angles[index]).toFixed(1)}°`;
    find('jointMin').textContent = `${degrees(joint.positionRangeRad[0]).toFixed(1)}°`;
    find('jointMax').textContent = `${degrees(joint.positionRangeRad[1]).toFixed(1)}°`;
  }

  for (const button of buttons) button.addEventListener('click', () => {
    if (!motion) return;
    setMode('model');
    motion.play(button.dataset.motion);
    refresh();
  });
  play.addEventListener('click', () => {motion?.toggle(); refresh();});
  reset.addEventListener('click', () => {motion?.reset(); refresh();});
  find('motionSpeed').addEventListener('change', event => {if (motion) motion.speed = Number(event.target.value); refresh();});
  find('motionLoop').addEventListener('change', event => {if (motion) motion.loop = event.target.checked;});
  timeline.addEventListener('input',()=>{motion?.seek(Number(timeline.value));refresh();});
  manualPanel.addEventListener('toggle',refresh);
  jointSelect.addEventListener('change', refresh);
  range.addEventListener('input', () => {motion?.setJoint(jointSelect.value, Number(range.value) * Math.PI / 180); refresh();});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stageSettings={enabled:true,reducedMotion:reducedMotion.matches};
  find('danceStageEnabled').addEventListener('change',event=>{stageSettings.enabled=event.target.checked;});
  reducedMotion.addEventListener('change', event => {stageSettings.reducedMotion=event.matches;if (event.matches && motion) motion.playing = false; refresh();});

  return {
    stageSettings,
    getMotion() {return motion;},
    bind(root) {
      motion = new ApolloMotion(root);
      if (!reducedMotion.matches) motion.play('wave');
      refresh();
      return motion;
    },
    setMode(mode) {motion?.setEnabled(mode === 'model'); refresh();},
    update(delta) {motion?.update(delta); uiElapsed+=delta; if(uiElapsed>=.1){uiElapsed=0;refresh();}},
    reset() {motion?.reset(); refresh();},
    fail() {status.textContent = '关节连接失败，请刷新重试';},
    snapshot() {return motion?.snapshot() || null;},
  };
}
