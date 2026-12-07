// All phrases share an absolute clock and contact schedule. Incoming and
// outgoing phrases keep moving throughout a C2-continuous overlap.
export const CHOREOGRAPHY_DURATION=30;
export const CHOREOGRAPHY_BLEND=1;
export const CHOREOGRAPHY_SECTIONS=['展翼亮相','斜指天空','胸肩震拍','双臂波浪','转体推掌','划桨摇摆','奔跑踏点','侧弧摆臂','下蹲蓄势','高举谢幕'];
export const CHOREOGRAPHY_BOUNDARIES=CHOREOGRAPHY_SECTIONS.slice(1).map((_,i)=>(i+1)*3);
export const CHOREOGRAPHY_STEP_RATE=.8;
const TAU=Math.PI*2;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};
const mix=(a,b,t)=>a+(b-a)*t;
const armNames=['shoulder_aa','shoulder_fe','elbow_fe','wrist_roll','wrist_pitch','shoulder_ie','wrist_yaw'];
const rest=[.2,.1,-.4,0,0,0,0];
const armA=new Float64Array(7),armB=new Float64Array(7);
const bodyA=new Float64Array(6),bodyB=new Float64Array(6);
// Lateral reach, forward reach, lift, foot swivel. Planted phrases deliberately
// break up the stepping so the whole dance does not look like a single loop.
const steps=[ [.08,.025,.07,0], [.11,.02,.08,.08], [0,0,0,0],
  [.035,.02,.035,0], [.055,.10,.07,.08], [.07,.025,.045,-.12],
  [.025,.135,.12,.04], [.135,.025,.075,.12], [0,0,0,0], [.10,.045,.09,.06] ];

function arm(section,p,side,out) {
  const beat=p+side*Math.PI,s=Math.sin(beat),c=Math.cos(beat);
  const pulse=(1+Math.sin(p*2))*.5;
  if(section===0) { // Symmetric broad wings, opening forward into a wide V.
    out.set([1.15+.25*Math.sin(p*.5),-.5-.3*Math.cos(p*.5),-.35-.2*pulse,.4*s,.12*c,0,.15*s]);
  } else if(section===1) { // One straight diagonal pointer, one low bent arm.
    const high=(1+Math.sin(beat*.5+side*Math.PI*.5))*.5;
    out.set([.72-.32*high,-.12-1.45*high,-.85+.48*high,.5*c,.15*s,0,0]);
  } else if(section===2) { // Compact chest pops with elbows out, then release.
    out.set([.8+.25*pulse,-.32-.22*Math.sin(p),-1.45+.28*Math.sin(p*2+side*.6),.65*s,.2*c,.1*s,.2*c]);
  } else if(section===3) { // A delayed shoulder → elbow → wrist travelling wave.
    out.set([1.08+.25*s,-.48-.18*Math.sin(beat-.8),-.9-.38*Math.sin(beat-1.4),.7*Math.sin(beat-2),.27*Math.sin(beat-2.6),0,.28*Math.sin(beat-2.3)]);
  } else if(section===4) { // Alternating long punches, with a winding torso.
    const press=(1+s)*.5;
    out.set([.42+.09*c,-.65-.65*press,-1.2+1.02*press,.25*c,.18*press,0,.12*s]);
  } else if(section===5) { // Both hands trace a rowing ellipse, in unison.
    out.set([.85+.12*Math.cos(p),-.65-.45*Math.sin(p),-.65-.25*Math.cos(p),.5*Math.cos(p),.17*Math.sin(p),0,0]);
  } else if(section===6) { // Running-man arms contrast with alternating high steps.
    out.set([.34+.09*c,-.28+.6*s,-1.18-.28*c,.32*s,.13*c,0,.1*s]);
  } else if(section===7) { // Low-to-wide side arcs, with opposite shoulder timing.
    out.set([.9+.48*s,-.3-.38*c,-.6-.3*Math.sin(beat-.5),.55*c,.2*s,0,.22*c]);
  } else if(section===8) { // Sink with bent arms, then sweep up together.
    const rise=(1+Math.sin(p*.5))*.5;
    out.set([.65+.65*rise,-.18-.35*rise,-.75+.35*rise,.4*Math.cos(p*.5),.16*s,0,0]);
  } else { // A high asymmetric salute opens into the final wide silhouette.
    const high=(1+s)*.5;
    out.set([.4+.95*(1-high),-.38-1.18*high,-.5-.25*c,.55*s,.18*c,0,0]);
  }
}

function body(section,p,out) {
  const s=Math.sin(p),c=Math.cos(p),double=Math.sin(p*2);
  // Yaw, roll, pitch, forward travel, lateral weight shift, crouch depth.
  if(section===0) out.set([.12*s,-.035*s,.025,.008*c,.04*s,.035+.015*double**2]);
  else if(section===1) out.set([.31*Math.sin(p*.5),-.07*s,.035,.012*c,.065*s,.045]);
  else if(section===2) out.set([.14*s,.035*c,.065+.045*double,.018*double,.025*s,.065+.018*double]);
  else if(section===3) out.set([.22*s,-.06*Math.sin(p-.4),.04,.008*c,.045*s,.04]);
  else if(section===4) out.set([.38*s,-.04*s,.065,.025*c,.045*s,.065]);
  else if(section===5) out.set([.14*Math.sin(p*.5),.055*c,.07+.045*s,.025*s,.05*c,.075+.025*c]);
  else if(section===6) out.set([.18*s,-.035*s,.075,.018*c,.055*s,.055+.018*double**2]);
  else if(section===7) out.set([.3*s,-.065*s,.04,.012*double,.07*s,.055]);
  else if(section===8) {const down=(1-Math.sin(p*.5))*.5;out.set([.12*s,.025*c,.04+.07*down,.018*down,.025*s,.04+.105*down]);}
  else out.set([.29*s,-.055*s,.025,.012*c,.055*s,.04]);
}

export function sampleChoreography(time,locomotion,set) {
  const t=Math.max(0,Math.min(CHOREOGRAPHY_DURATION,time));
  const weight=smooth(t/.9)*smooth((CHOREOGRAPHY_DURATION-t)/1.1);
  const phase=t*TAU*CHOREOGRAPHY_STEP_RATE;
  let first=Math.min(9,Math.floor(t/3)),second=first,blend=0;
  for(let i=0;i<CHOREOGRAPHY_BOUNDARIES.length;i++) {
    const boundary=CHOREOGRAPHY_BOUNDARIES[i];
    if(t>=boundary-.5&&t<=boundary+.5) {
      first=i;second=i+1;blend=smooth((t-boundary+.5)/CHOREOGRAPHY_BLEND);break;
    }
  }
  body(first,phase,bodyA);body(second,phase,bodyB);
  const yaw=mix(bodyA[0],bodyB[0],blend)*weight;
  set('torso_yaw',yaw);
  set('torso_roll',mix(bodyA[1],bodyB[1],blend)*weight);
  set('torso_pitch',mix(bodyA[2],bodyB[2],blend)*weight);
  set('neck_yaw',-.45*yaw);
  set('neck_roll',.025*Math.sin(phase-.3)*weight);
  set('neck_pitch',-.025*Math.sin(phase*2)*weight);
  for(let side=0;side<2;side++) {
    const prefix=side===0?'l':'r',sign=side===0?1:-1;
    arm(first,phase,side,armA);arm(second,phase,side,armB);
    for(let j=0;j<armNames.length;j++) {
      const mirrored=j===0||j>=3?sign:1;
      set(`${prefix}_${armNames[j]}`,j>=5?0:mirrored*mix(rest[j],mix(armA[j],armB[j],blend),weight));
    }
  }
  locomotion.offset.set(mix(bodyA[3],bodyB[3],blend)*weight,mix(bodyA[4],bodyB[4],blend)*weight,
    .012-mix(bodyA[5],bodyB[5],blend)*weight);
  for(let side=0;side<2;side++) {
    const foot=locomotion.feet[side],flat=locomotion.flatFeet[side],sign=side===0?1:-1;
    foot.position.copy(flat.position);foot.quaternion.copy(flat.quaternion);
    const u=((t*CHOREOGRAPHY_STEP_RATE+side*.5)%1-.06)/.38;
    if(u>0&&u<1) {
      // C2 contact envelopes; the opposite sole stays anchored throughout.
      const lift=Math.sin(Math.PI*u)**4*weight;
      foot.position.y+=sign*mix(steps[first][0],steps[second][0],blend)*lift;
      foot.position.x+=mix(steps[first][1],steps[second][1],blend)*lift;
      foot.position.z+=mix(steps[first][2],steps[second][2],blend)*lift;
      const angle=sign*mix(steps[first][3],steps[second][3],blend)*lift;
      // Flat sole yaw only; toes stay level and return to their original pose.
      const z=Math.sin(angle*.5),w=Math.cos(angle*.5),qz=foot.quaternion.z,qw=foot.quaternion.w;
      foot.quaternion.z=qz*w+qw*z;foot.quaternion.w=qw*w-qz*z;
    }
  }
  const current=Math.min(9,Math.floor(t/3));
  locomotion.label=`炫舞 ${current+1}/10 · ${CHOREOGRAPHY_SECTIONS[current]}`;
}
