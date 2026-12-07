// All shortcuts forward to the existing controls: fullscreen never creates a
// second motion clock or reloads the model document.
export function mountViewportControls({host}) {
  const doc=host.ownerDocument,shell=host.closest('.stage-shell');
  const top=shell.querySelector('.stage-top');
  const actions=doc.createElement('div');actions.className='viewport-actions';
  const badge=top.querySelector('.model-badge');if(badge)actions.append(badge);
  const button=doc.createElement('button');button.type='button';button.className='viewport-fullscreen';
  button.id='modelFullscreen';button.setAttribute('aria-controls',host.id);actions.append(button);top.append(actions);
  const dock=doc.createElement('div');dock.className='fullscreen-dock';dock.setAttribute('role','group');dock.setAttribute('aria-label','全屏动作控制');
  dock.innerHTML='<button type="button" data-viewport="dance">三十秒炫舞</button><button type="button" data-viewport="play" disabled>暂停</button><button type="button" data-viewport="stage" aria-pressed="true">舞台灯光</button><output aria-live="off">准备模型</output>';
  shell.append(dock);
  const play=dock.querySelector('[data-viewport=play]'),stage=dock.querySelector('[data-viewport=stage]'),dance=dock.querySelector('[data-viewport=dance]'),time=dock.querySelector('output');
  let fallback=false,lastExit=-Infinity,previousOverflow='',pending=false,uiTime=0;
  const nativeActive=()=>doc.fullscreenElement===shell||doc.webkitFullscreenElement===shell;
  const active=()=>fallback||nativeActive();
  function sync() {
    const expanded=active();shell.classList.toggle('is-fullscreen',expanded);
    button.innerHTML=`<span aria-hidden="true">${expanded?'⤡':'⤢'}</span><span>${expanded?'退出全屏':'全屏'}</span>`;
    button.setAttribute('aria-label',expanded?'退出模型全屏':'模型窗口全屏');button.setAttribute('aria-pressed',String(expanded));
    if(!expanded){lastExit=performance.now();button.focus({preventScroll:true});}
  }
  function fallbackExit(){fallback=false;shell.classList.remove('is-expanded');doc.body.style.overflow=previousOverflow;sync();}
  async function toggle(){
    if(pending)return;pending=true;
    try {
      if(fallback){fallbackExit();return;}
      if(nativeActive()){await (doc.exitFullscreen?.()??doc.webkitExitFullscreen?.());return;}
      const request=shell.requestFullscreen||shell.webkitRequestFullscreen;
      if(request){try{await request.call(shell);return;}catch{/* Embedded browsers may deny native fullscreen. */}}
      previousOverflow=doc.body.style.overflow;fallback=true;doc.body.style.overflow='hidden';shell.classList.add('is-expanded');sync();
    } finally {pending=false;}
  }
  button.addEventListener('click',toggle);doc.addEventListener('fullscreenchange',sync);doc.addEventListener('webkitfullscreenchange',sync);
  doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&active()){event.stopImmediatePropagation();event.preventDefault();if(fallback)fallbackExit();else void toggle();}},true);
  dance.addEventListener('click',()=>doc.querySelector('[data-motion="medley"]')?.click());
  play.addEventListener('click',()=>doc.getElementById('motionPlay')?.click());
  stage.addEventListener('click',()=>{const input=doc.getElementById('danceStageEnabled');input?.click();stage.setAttribute('aria-pressed',String(input?.checked));});
  sync();
  return {
    blocksEscape:()=>active()||performance.now()-lastExit<650,
    update(delta,motion){
      if(!active())return;uiTime+=delta;if(uiTime<.1)return;uiTime=0;
      dance.disabled=!motion;play.disabled=!motion?.enabled;
      play.textContent=motion?.playing?'暂停':'播放';
      stage.setAttribute('aria-pressed',String(doc.getElementById('danceStageEnabled')?.checked));
      if(motion)time.textContent=`${Math.floor(motion.time)} / ${motion.clip.duration} 秒`;
    }
  };
}
