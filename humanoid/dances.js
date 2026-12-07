// Original game-emote choreography, in the source robot's Z-up metre frame.
export const DANCES = [
  {id:'victory', label:'胜利摇摆', duration:20/3, category:'dance'},
  {id:'shuffle', label:'侧步律动', duration:20/3, category:'dance'},
  {id:'robot', label:'机械波浪', duration:20/3, category:'dance'},
  {id:'push', label:'节拍推掌', duration:20/3, category:'dance'},
  {id:'swing', label:'摆臂踏点', duration:20/3, category:'dance'},
  {id:'open', label:'开臂定格', duration:20/3, category:'dance'},
  {id:'medley', label:'一键连舞', duration:40, category:'dance', sequence:true},
];
const DANCE_PARTS=DANCES.filter(clip=>!clip.sequence);

const smooth = x => {x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};

export function sampleDance(id, time, duration, locomotion, set) {
  let chapter='';
  if(id==='medley') {
    const parts=DANCE_PARTS, partDuration=20/3;
    const index=Math.min(parts.length-1,Math.floor(time/partDuration));
    id=parts[index].id;
    time=Math.max(0,Math.min(partDuration,time-index*partDuration));
    duration=partDuration;
    chapter=`连舞 ${index+1}/${parts.length} · `;
  }
  const weight = smooth(time/.72)*smooth((duration-time)/.72);
  const phase = time/duration*Math.PI*8; // 144 beats per minute; four bars per loop.
  const sway = Math.sin(phase);
  const bounce = Math.sin(phase)**2;
  locomotion.offset.set(0, .033*sway*weight, .012-.037*bounce*weight);
  for(let i=0;i<2;i++) {
    const foot=locomotion.feet[i];
    foot.position.copy(locomotion.flatFeet[i].position);
    foot.quaternion.copy(locomotion.flatFeet[i].quaternion);
  }
  const put=(name,stand,delta)=>set(name,stand+delta*weight);
  put('torso_yaw',0,.095*sway);
  put('torso_roll',0,-.028*sway);
  put('torso_pitch',0,.025*bounce);
  put('neck_yaw',0,-.09*sway);
  put('neck_roll',0,.025*sway);

  for(let i=0;i<2;i++) {
    const side=i===0?'l':'r', sign=i===0?1:-1;
    const beat=phase+i*Math.PI;
    if(id==='victory') {
      put(`${side}_shoulder_aa`,sign*.2,sign*(.62+.12*Math.sin(beat)));
      put(`${side}_shoulder_fe`,.1,-.88-.12*Math.cos(beat));
      put(`${side}_elbow_fe`,-.4,-.62-.27*Math.sin(beat));
      put(`${side}_wrist_roll`,0,sign*.4*Math.sin(beat));
      put(`${side}_wrist_pitch`,0,sign*.14*Math.cos(beat));
      locomotion.label='胜利摇摆 · 举臂庆祝';
    } else if(id==='shuffle') {
      put(`${side}_shoulder_aa`,sign*.2,sign*.2);
      put(`${side}_shoulder_fe`,.1,-.42+.38*Math.sin(beat));
      put(`${side}_elbow_fe`,-.4,-.52+.16*Math.sin(beat));
      put(`${side}_wrist_roll`,0,sign*.2*Math.cos(beat));
      // Each foot lifts outwards then returns to its own planted position.
      // The support foot stays fixed; the feet never cross each other.
      const u=((time/duration*4+i*.5)%1-.08)/.34;
      if(u>0&&u<1) {
        const lift=Math.sin(Math.PI*u)**2*weight;
        locomotion.feet[i].position.y+=sign*.065*lift;
        locomotion.feet[i].position.x+=.025*lift;
        locomotion.feet[i].position.z+=.065*lift;
      }
      locomotion.label='侧步律动 · 交替点步';
    } else if(id==='robot') {
      const ripple=Math.sin(beat), next=Math.sin(beat-.8);
      put(`${side}_shoulder_aa`,sign*.2,sign*(.65+.18*ripple));
      put(`${side}_shoulder_fe`,.1,-.55-.18*next);
      put(`${side}_elbow_fe`,-.4,-.72-.36*Math.sin(beat-1.35));
      put(`${side}_wrist_roll`,0,sign*.55*Math.sin(beat-2));
      put(`${side}_wrist_pitch`,0,sign*.22*Math.sin(beat-2.7));
      locomotion.label='机械波浪 · 肩肘腕接力';
    } else if(id==='push') {
      const press=(1+Math.sin(beat))*.5;
      put(`${side}_shoulder_aa`,sign*.2,sign*.24);
      put(`${side}_shoulder_fe`,.1,-.68-.28*press);
      put(`${side}_elbow_fe`,-.4,-.55+.65*press);
      put(`${side}_wrist_pitch`,0,sign*.18*press);
      put(`${side}_wrist_roll`,0,sign*.16*Math.cos(beat));
      locomotion.label='节拍推掌 · 双手交替';
    } else if(id==='swing') {
      put(`${side}_shoulder_aa`,sign*.2,sign*.24);
      put(`${side}_shoulder_fe`,.1,-.28+.4*Math.sin(beat));
      put(`${side}_elbow_fe`,-.4,-.35-.18*Math.cos(beat));
      put(`${side}_wrist_roll`,0,sign*.24*Math.sin(beat));
      const u=((time/duration*4+i*.5)%1-.08)/.34;
      if(u>0&&u<1) {
        const lift=Math.sin(Math.PI*u)**2*weight;
        locomotion.feet[i].position.x+=.07*lift;
        locomotion.feet[i].position.z+=.055*lift;
      }
      locomotion.label='摆臂踏点 · 前后点地';
    } else {
      const accent=smooth((1+Math.sin(beat))*.5);
      put(`${side}_shoulder_aa`,sign*.2,sign*(.55+.22*accent));
      put(`${side}_shoulder_fe`,.1,-.35-.12*accent);
      put(`${side}_elbow_fe`,-.4,-.28-.32*(1-accent));
      put(`${side}_wrist_roll`,0,sign*.32*accent);
      put(`${side}_wrist_pitch`,0,sign*.1*Math.sin(beat));
      locomotion.label='开臂定格 · 展臂收势';
    }
  }
  locomotion.label=chapter+locomotion.label;
}
