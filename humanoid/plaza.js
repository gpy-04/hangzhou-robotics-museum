import * as THREE from 'three';
import photo from '../assets/hangzhou-plaza/hangzhou-civic-square.jpg';

// The source is a normal Hangzhou photograph, presented as a backplate rather
// than mislabelled as a 360° capture. All foreground meshes remain in metres.
export class Plaza {
  constructor({host,scene}) {
    this.backdrop=document.createElement('div');this.backdrop.className='plaza-backdrop';
    this.backdrop.setAttribute('aria-hidden','true');
    const image=document.createElement('img');image.src=photo;image.alt='';image.decoding='async';
    this.backdrop.append(image);host.prepend(this.backdrop);
    const location=document.createElement('span');location.className='plaza-location';location.textContent='杭州 · 市民广场';
    host.closest('.stage-shell').append(location);
    // Fine granite joints, low contrast and metric scale. The soft perimeter
    // blends the local shadow receiver into the photographic surroundings.
    const tile=document.createElement('canvas');tile.width=256;tile.height=256;
    const ctx=tile.getContext('2d');ctx.fillStyle='#b5b6ae';ctx.fillRect(0,0,256,256);
    let seed=72;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<18000;i++){const c=random()>.5?'#eeebe1':'#71766f';ctx.fillStyle=c;ctx.globalAlpha=.04+random()*.08;ctx.fillRect(random()*256,random()*256,1,1);}
    ctx.globalAlpha=1;ctx.fillStyle='#92988e';ctx.fillRect(0,0,256,1.5);ctx.fillRect(0,0,1.5,256);
    const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(22,22);map.anisotropy=4;
    const material=new THREE.MeshStandardMaterial({map,color:0xd3d5ce,roughness:.94,metalness:0,transparent:true,depthWrite:false});
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 plazaPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nplazaPosition=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 plazaPosition;').replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a*=1.0-smoothstep(2.5,5.5,length(plazaPosition.xy));');
    };
    material.customProgramCacheKey=()=> 'plaza-granite-fade-v1';
    this.ground=new THREE.Mesh(new THREE.PlaneGeometry(12,12),material);this.ground.name='广场前景铺地';this.ground.rotation.x=-Math.PI/2;this.ground.position.y=.001;this.ground.receiveShadow=true;this.ground.renderOrder=-1;scene.add(this.ground);
    this.amount=-1;
  }
  update(stageAmount){if(Math.abs(this.amount-stageAmount)<.002)return;this.amount=stageAmount;this.backdrop.style.setProperty('--stage-dim',String(stageAmount*.64));}
}
