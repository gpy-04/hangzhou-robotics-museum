import * as THREE from 'three';

const TAU=Math.PI*2;
const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
const vertex=`varying vec2 vUv;varying vec3 vNormal,vView;
void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vView=-p.xyz;gl_Position=projectionMatrix*p;}`;
const beamFragment=`uniform vec3 color;uniform float opacity;varying vec2 vUv;varying vec3 vNormal,vView;
void main(){float edge=pow(abs(dot(normalize(vNormal),normalize(vView))),1.7);
float height=smoothstep(0.0,0.08,vUv.y)*pow(1.0-vUv.y,1.5);
gl_FragColor=vec4(color,opacity*edge*height);}`;
const floorFragment=`uniform vec3 color,second;uniform float opacity,time;varying vec2 vUv;
void main(){vec2 p=(vUv-0.5)*2.0;float r=length(p);float a=atan(p.y,p.x);
float rim=1.0-smoothstep(0.006,0.015,abs(r-0.963));
float inner=(1.0-smoothstep(0.002,0.006,abs(r-0.72)))*0.22;
float marks=pow(max(0.0,cos(a*32.0)),18.0)*smoothstep(0.83,0.86,r)*(1.0-smoothstep(0.91,0.93,r));
float sweep=pow(0.5+0.5*cos(a-time*0.8),8.0);
vec3 light=mix(color,second,0.5+0.5*sin(a+time*0.35));
gl_FragColor=vec4(light,opacity*(rim*(0.5+0.5*sweep)+inner+marks*0.55));}`;

// A grounded podium: its top stays below the calibrated soles. Appearance is
// opacity and radial reveal, never a platform moving through the robot's feet.
export class DanceStage {
  constructor({scene,key,fill,rim,grid,guideRings=[]}) {
    this.group=new THREE.Group();this.group.name='舞蹈舞台';this.group.visible=false;scene.add(this.group);
    this.reveal=0;this.amount=0;this.time=0;this.active=false;
    this.key=key;this.fill=fill;this.rim=rim;this.grid=grid;this.guideRings=guideRings;
    this.original={keyIntensity:key.intensity,fillIntensity:fill.intensity,rimIntensity:rim.intensity,
      fillColor:fill.color.clone(),rimColor:rim.color.clone(),gridOpacity:grid.material.opacity,
      rings:guideRings.map(r=>r.material.opacity)};
    this.cyan=new THREE.Color(0x64dffb);this.violet=new THREE.Color(0xb385ff);this.blue=new THREE.Color(0x558bff);
    this.warm=new THREE.Color(0xffc28d);this.colorA=new THREE.Color();this.colorB=new THREE.Color();
    this.materials=[];this.geometries=[];
    const solid=(color,metalness,roughness,opacity=1)=>{
      const material=new THREE.MeshStandardMaterial({color,metalness,roughness,transparent:true,opacity:0});
      this.materials.push({material,opacity});return material;
    };
    const add=(geometry,material,y)=>{
      this.geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.position.y=y;this.group.add(mesh);return mesh;
    };
    // The shallow bevel catches the moving wash; the cap is a dark satin metal.
    const profile=[new THREE.Vector2(0,-.125),new THREE.Vector2(1.31,-.125),new THREE.Vector2(1.39,-.08),
      new THREE.Vector2(1.39,-.035),new THREE.Vector2(1.35,.003),new THREE.Vector2(0,.003)];
    this.podium=add(new THREE.LatheGeometry(profile,96),solid(0x16242e,.72,.36),0);
    this.podium.receiveShadow=true;
    const rimMaterial=new THREE.MeshBasicMaterial({color:0x76dff8,transparent:true,opacity:0,toneMapped:false});
    this.materials.push({material:rimMaterial,opacity:.82});this.rimMaterial=rimMaterial;
    const edge=add(new THREE.TorusGeometry(1.385,.008,6,96),rimMaterial,-.046);edge.rotation.x=Math.PI/2;
    this.floorMaterial=new THREE.ShaderMaterial({uniforms:{color:{value:this.cyan.clone()},second:{value:this.violet.clone()},
      time:{value:0},opacity:{value:0}},vertexShader:vertex,fragmentShader:floorFragment,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
    const floor=add(new THREE.CircleGeometry(1.35,96),this.floorMaterial,.004);floor.rotation.x=-Math.PI/2;
    this.spots=[];
    for(let i=0;i<2;i++) {
      const spot=new THREE.SpotLight(i===0?this.cyan:this.violet,0,9,.52,.75,2);
      spot.position.set(i===0?-2.2:2.1,3.3,i===0?1.5:-1.4);
      spot.target.position.set(0,.95,0);spot.castShadow=false;spot.visible=false;
      scene.add(spot,spot.target);this.spots.push(spot);
    }
    this.beams=[];this.up=new THREE.Vector3(0,1,0);this.direction=new THREE.Vector3();
    this.beamGeometry=new THREE.CylinderGeometry(.48,.018,1,24,1,true);this.geometries.push(this.beamGeometry);
    const fixtureGeometry=new THREE.CylinderGeometry(.045,.06,.028,16);this.geometries.push(fixtureGeometry);
    const fixtureMaterial=solid(0x253a46,.8,.3);
    // Four shared-geometry uplights. These are inexpensive transparent volumes;
    // the two real spotlights supply the illumination on the robot's metal.
    for(let i=0;i<4;i++) {
      const angle=Math.PI*.25+i*Math.PI*.5,origin=new THREE.Vector3(Math.cos(angle)*1.19,.025,Math.sin(angle)*1.19);
      const material=new THREE.ShaderMaterial({uniforms:{color:{value:this.cyan.clone()},opacity:{value:0}},
        vertexShader:vertex,fragmentShader:beamFragment,transparent:true,depthWrite:false,
        side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
      const mesh=new THREE.Mesh(this.beamGeometry,material);this.group.add(mesh);
      const fixture=new THREE.Mesh(fixtureGeometry,fixtureMaterial);fixture.position.copy(origin);fixture.position.y=.006;this.group.add(fixture);
      this.beams.push({mesh,material,origin,angle});
    }
  }

  update(delta,motion,settings={enabled:true,reducedMotion:false}) {
    const dance=Boolean(settings.enabled&&motion?.enabled&&!motion.manual&&motion.clip.category==='dance'&&
      (motion.playing||(motion.time>0&&motion.time<motion.clip.duration)));
    this.active=dance;
    if(!dance&&this.reveal===0&&!this.group.visible)return;
    const duration=settings.reducedMotion?.3:(dance?2.6:1.5);
    this.reveal=THREE.MathUtils.clamp(this.reveal+(dance?1:-1)*Math.max(0,delta)/duration,0,1);
    if(this.reveal>1-1e-9)this.reveal=1;else if(this.reveal<1e-9)this.reveal=0;
    this.amount=smooth(this.reveal);
    this.group.visible=this.amount>.00001;
    // The motion clock owns all lighting: pause, seek and speed stay in sync.
    if(dance)this.time=motion.time;
    const t=settings.reducedMotion?0:this.time,a=this.amount;
    const blend=.5-.5*Math.cos(t*TAU*.1),pulse=.5-.5*Math.cos(t*TAU*1.6);
    this.colorA.copy(this.cyan).lerp(this.violet,blend);
    this.colorB.copy(this.violet).lerp(this.warm,.28*(.5+.5*Math.sin(t*TAU*.2)));
    this.group.scale.set(.93+.07*a,1,.93+.07*a);
    for(const entry of this.materials)entry.material.opacity=entry.opacity*a;
    this.rimMaterial.color.copy(this.colorA);
    const uniforms=this.floorMaterial.uniforms;
    uniforms.opacity.value=a*(.68+.14*pulse);uniforms.time.value=t;
    uniforms.color.value.copy(this.colorA);uniforms.second.value.copy(this.colorB);
    this.key.intensity=THREE.MathUtils.lerp(this.original.keyIntensity,1.45,a);
    this.fill.color.copy(this.original.fillColor).lerp(this.colorA,a*.8);
    this.fill.intensity=THREE.MathUtils.lerp(this.original.fillIntensity,1.15+.16*pulse,a);
    this.rim.color.copy(this.original.rimColor).lerp(this.colorB,a);
    this.rim.intensity=THREE.MathUtils.lerp(this.original.rimIntensity,2.25+.2*pulse,a);
    this.grid.material.opacity=this.original.gridOpacity*(1-.92*a);
    this.guideRings.forEach((ring,i)=>ring.material.opacity=this.original.rings[i]*(1-a));
    for(let i=0;i<this.spots.length;i++) {
      const spot=this.spots[i];spot.visible=this.group.visible;spot.intensity=a*(26+5*pulse);
      spot.color.copy(i===0?this.colorA:this.colorB);
      spot.target.position.set(.35*Math.sin(t*TAU*.2+i*Math.PI),.95,.2*Math.cos(t*TAU*.2+i));
    }
    for(let i=0;i<this.beams.length;i++) {
      const beam=this.beams[i],sweep=Math.sin(t*TAU*.2+i*Math.PI*.5);
      const angle=beam.angle+.23*sweep,radius=1.15+.4*Math.cos(t*TAU*.2+i);
      this.direction.set(Math.cos(angle)*radius-beam.origin.x,2.5,Math.sin(angle)*radius-beam.origin.z);
      const length=this.direction.length();this.direction.divideScalar(length);
      beam.mesh.quaternion.setFromUnitVectors(this.up,this.direction);
      beam.mesh.position.copy(beam.origin).addScaledVector(this.direction,length*.5);beam.mesh.scale.y=length;
      beam.material.uniforms.color.value.copy(i%2===0?this.colorA:this.colorB);
      beam.material.uniforms.opacity.value=a*(.11+.025*pulse);
    }
  }

  snapshot() {return {active:this.active,visible:this.group.visible,reveal:this.amount,time:this.time,
    beams:this.beams.length,shadowCastingLights:0,podiumTop:.003,spotIntensities:this.spots.map(s=>s.intensity)};}

  dispose() {
    this.reveal=0;this.update(0,null,{enabled:false,reducedMotion:true});
    this.group.removeFromParent();
    for(const spot of this.spots){spot.removeFromParent();spot.target.removeFromParent();spot.dispose();}
    for(const geometry of this.geometries)geometry.dispose();
    for(const {material} of this.materials)material.dispose();
    this.floorMaterial.dispose();for(const beam of this.beams)beam.material.dispose();
  }
}
