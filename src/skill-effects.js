import {groundAt} from './map.js';
import * as THREE from '../vendor/three.module.js';

const PALETTE={scan:0x63ffe0,dash:0x8effec,heal:0x7affe0,shield:0xffbd6a,overdrive:0x65dfff,stasis:0xbcb1ff,blast:0xffb054,firezone:0xff7435,smoke:0xa59bcf};
function glow(color,opacity=.7){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});}
function ring(group,radius,color,width=.035,y=.06,opacity=.7){const m=new THREE.Mesh(new THREE.RingGeometry(Math.max(0,radius-width),radius,80),glow(color,opacity));m.rotation.x=-Math.PI/2;m.position.y=y;group.add(m);return m;}
function dispose(group){group.removeFromParent();const geometries=new Set(),materials=new Set();group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
function particleTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,31);gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.18,'#ffffffef');gradient.addColorStop(.42,'#ffffff55');gradient.addColorStop(1,'#ffffff00');g.fillStyle=gradient;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

/** Visual-only effects. Gameplay duration/radius always comes from Match. */
export class SkillEffects {
  constructor(scene){this.scene=scene;this.texture=particleTexture();this.transients=[];this.areas=new Map();this.auras=new Map();this.time=0;this.match=null;this.round=0;}
  clear(){for(const fx of this.transients)dispose(fx.group);for(const fx of this.areas.values())dispose(fx.group);for(const fx of this.auras.values())dispose(fx.group);this.transients=[];this.areas.clear();this.auras.clear();}
  particles(group,color,count,size=.16,mode='burst',radius=1){
    const positions=new Float32Array(count*3),seeds=Array.from({length:count},(_,i)=>({angle:i*2.39996,height:(i*.618034)%1,speed:.4+((i*37)%67)/67}));
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const mat=new THREE.PointsMaterial({color,size,map:this.texture,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,sizeAttenuation:true});const points=new THREE.Points(geometry,mat);points.frustumCulled=false;group.add(points);
    return {points,seeds,mode,radius};
  }
  updateParticles(p,t,life=1){
    const a=p.points.geometry.attributes.position.array;
    p.seeds.forEach((s,i)=>{let x,y,z;if(p.mode==='burst'){const r=t*s.speed*p.radius;x=Math.cos(s.angle)*r;z=Math.sin(s.angle)*r;y=.3+t*(.5+s.height*3)-t*t*1.8;}
      else{const progress=(s.height+t*(p.mode==='fire'?.7:.28))%1,r=p.radius*(.3+s.speed*.55),angle=s.angle+t*(p.mode==='fire'?.3:1.2);x=Math.cos(angle)*r;z=Math.sin(angle)*r;y=progress*(p.mode==='fire'?1.7:1.8);}
      a[i*3]=x;a[i*3+1]=Math.max(.04,y);a[i*3+2]=z;});p.points.geometry.attributes.position.needsUpdate=true;p.points.material.opacity=.8*life;
  }
  push(fx){this.scene.add(fx.group);this.transients.push(fx);while(this.transients.length>14)dispose(this.transients.shift().group);}
  event(event){
    if(event.type==='round-start'){this.clear();return;}
    if(event.type==='dash'){
      const group=new THREE.Group();group.position.set(event.origin.x,event.origin.y,event.origin.z);const d=event.direction;
      for(let i=0;i<5;i++){const offset=(i-2)*.13,a=new THREE.Vector3(-d.z*offset,.05+i*.055,d.x*offset),b=new THREE.Vector3(a.x+d.x*3.4,a.y,a.z+d.z*3.4);const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),glow(PALETTE.dash,.8));group.add(line);}
      this.push({group,age:0,duration:.42,kind:'dash'});return;
    }
    if(event.type!=='ability'||event.kind==='dash')return;
    const kind=event.kind,color=PALETTE[kind]||event.color,origin=['scan','heal','shield','overdrive','stasis'].includes(kind)?event.origin:event.point;
    const group=new THREE.Group();group.position.set(origin.x,groundAt(origin.x,origin.z)+.08,origin.z);
    const radius=kind==='scan'?24:kind==='stasis'?20:kind==='blast'?5:1.2;
    const wave=ring(group,1,color,.035,.06,.85),echo=ring(group,1,color,.015,.10,.4);echo.rotation.z=.1;
    let shell;
    if(['blast','shield','stasis'].includes(kind)){shell=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),glow(color,.18));shell.position.y=kind==='shield'?1:.15;group.add(shell);}
    const particles=this.particles(group,color,kind==='blast'?48:24,kind==='blast'?.16:.09,'burst',kind==='blast'?5:1.8);
    this.push({group,wave,echo,shell,particles,age:0,duration:kind==='scan'||kind==='stasis'?1.5:kind==='blast'?.85:1.1,radius,kind});
  }
  smoke(effect){
    const group=new THREE.Group();group.position.set(effect.x,groundAt(effect.x,effect.z)+1.6,effect.z);
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{uTime:{value:0},uAlpha:{value:1}},vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform float uTime;uniform float uAlpha;varying vec3 vP;varying vec3 vN;varying vec3 vV;float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 p=vP*1.4+vec3(uTime*.09,uTime*.14,0.);float n=noise(p)*.65+noise(p*2.7)*.35;float rim=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);vec3 c=mix(vec3(.19,.21,.32),vec3(.56,.51,.69),n);c+=rim*vec3(.13,.14,.23);gl_FragColor=vec4(c,(.94-rim*.12)*uAlpha);}`});
    const core=new THREE.Mesh(new THREE.SphereGeometry(effect.radius*.97,32,24),mat);group.add(core);
    const seam=ring(group,effect.radius,0xb8a1ee,.03,-1.54,.4);
    // Small inner lobes soften the silhouette without exceeding the gameplay radius.
    for(let i=0;i<6;i++){const a=i*Math.PI/3,mesh=new THREE.Mesh(new THREE.SphereGeometry(effect.radius*.32,14,10),mat);mesh.position.set(Math.cos(a)*effect.radius*.65,Math.sin(a*2)*.25,Math.sin(a)*effect.radius*.65);group.add(mesh);}
    return {group,mat,kind:'smoke'};
  }
  fire(effect){
    const group=new THREE.Group();group.position.set(effect.x,groundAt(effect.x,effect.z)+.07,effect.z);const boundary=ring(group,effect.radius,0xffae52,.08,.02,.85);ring(group,effect.radius*.88,0xff5b22,.025,.03,.4);
    for(let i=0;i<12;i++){const a=i*Math.PI/6,spoke=new THREE.Mesh(new THREE.PlaneGeometry(.055,.8),glow(0xffc576,.6));spoke.rotation.x=-Math.PI/2;spoke.rotation.z=-a;spoke.position.set(Math.cos(a)*(effect.radius-.5),.035,Math.sin(a)*(effect.radius-.5));group.add(spoke);}
    const flames=[];
    for(let i=0;i<20;i++){const a=i*2.39996,r=effect.radius*(.20+((i*17)%19)/26),height=.7+((i*13)%11)/13;
      const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uSeed:{value:i*2.4},uAlpha:{value:1}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uTime;uniform float uSeed;uniform float uAlpha;varying vec2 vUv;void main(){float y=vUv.y;float bend=sin(y*9.-uTime*6.+uSeed)*.07*y;float width=.47*(1.-y)*(.83+.15*sin(uTime*8.+uSeed));float shape=1.-smoothstep(width*.30,width,abs(vUv.x-.5+bend));float fade=smoothstep(0.,.12,y)*(1.-smoothstep(.55,1.,y));vec3 color=mix(vec3(1.,.20,.025),vec3(1.,.86,.30),pow(1.-y,2.));gl_FragColor=vec4(color,shape*fade*.68*uAlpha);}`});
      const flame=new THREE.Mesh(new THREE.PlaneGeometry(.55,height),mat);flame.position.set(Math.cos(a)*r,height/2,Math.sin(a)*r);group.add(flame);flames.push(flame);
    }
    const particles=this.particles(group,0xff934b,60,.16,'fire',effect.radius*.90);return {group,particles,boundary,flames,kind:'firezone'};
  }
  aura(kind){
    const color=PALETTE[kind],group=new THREE.Group(),a=ring(group,.63,color,.03,.04,.55),b=ring(group,.48,color,.015,.07,.3),particles=this.particles(group,color,kind==='heal'?20:14,.09,'rise',.65);
    return {group,particles,a,b,kind};
  }
  update(match,dt,menu){
    if(this.match!==match||this.round!==match?.round){this.clear();this.match=match;this.round=match?.round;}
    if(!match||menu){this.clear();return;}
    dt=match.state==='active'?dt:0;this.time+=dt;
    for(let i=this.transients.length-1;i>=0;i--){const fx=this.transients[i];fx.age+=dt;const t=fx.age/fx.duration,fade=Math.max(0,1-t);
      if(fx.wave){const radius=Math.max(.05,fx.radius*(1-Math.pow(1-t,2)));fx.wave.scale.setScalar(radius);fx.echo.scale.setScalar(Math.max(.05,radius*.82));fx.wave.material.opacity=fade*.8;fx.echo.material.opacity=fade*.4;}
      if(fx.shell){const s=fx.kind==='shield'?.9:Math.max(.05,fx.radius*t);fx.shell.scale.set(s,fx.kind==='shield'?1.2:s*.55,s);fx.shell.material.opacity=fade*.16;}
      if(fx.particles)this.updateParticles(fx.particles,fx.age,fade);
      if(fx.kind==='dash')fx.group.traverse(o=>{if(o.material)o.material.opacity=fade*.65;});
      if(t>=1){dispose(fx.group);this.transients.splice(i,1);}
    }
    const active=new Set(match.effects);
    for(const [effect,fx] of this.areas)if(!active.has(effect)){dispose(fx.group);this.areas.delete(effect);}
    for(const effect of active){let fx=this.areas.get(effect);if(!fx){fx=effect.kind==='smoke'?this.smoke(effect):this.fire(effect);this.scene.add(fx.group);this.areas.set(effect,fx);}const fade=Math.min(1,effect.left/.8);
      if(fx.mat){fx.mat.uniforms.uTime.value=this.time;fx.mat.uniforms.uAlpha.value=fade;}if(fx.particles)this.updateParticles(fx.particles,this.time,fade);if(fx.boundary)fx.boundary.material.opacity=(.55+Math.sin(this.time*5)*.2)*fade;if(fx.flames)for(const flame of fx.flames){flame.material.uniforms.uTime.value=this.time;flame.material.uniforms.uAlpha.value=fade;flame.rotation.y=Math.atan2(match.player.x-effect.x-flame.position.x,match.player.z-effect.z-flame.position.z);}
    }
    const activeAuras=new Set();
    for(const actor of match.actors)for(const kind of ['heal','overdrive'])if(actor.alive&&actor.buffs[kind]>0){
      const key=actor.id+':'+kind;activeAuras.add(key);let fx=this.auras.get(key);if(!fx){fx=this.aura(kind);this.scene.add(fx.group);this.auras.set(key,fx);}fx.group.position.set(actor.x,actor.y+.03,actor.z);fx.group.rotation.y=this.time*.8;this.updateParticles(fx.particles,this.time);
    }
    for(const [key,fx] of this.auras)if(!activeAuras.has(key)){dispose(fx.group);this.auras.delete(key);}

  }
}

