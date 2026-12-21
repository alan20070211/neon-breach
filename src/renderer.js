import { MAP_WIDTH, MAP_DEPTH } from './map.js';
import { wallDistance } from './engine.js';
import { SkillEffects } from './skill-effects.js';
import { poseOperative, makeOperative, makeViewWeapon, makeObjectiveDevice, animateObjectiveDevice, makePlantedCore, labelTexture } from './models.js';
import { buildFacility, skyTexture } from './facility.js';
import { SITES } from './agents.js';
import * as THREE from '../vendor/three.module.js';

const teal=0x39e8cb,coral=0xff635d;
const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.16,...extra});

export class ArenaRenderer {
  constructor(canvas){
    this.canvas=canvas;
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.autoClear=false;
    this.scene=new THREE.Scene();this.scene.background=skyTexture();this.scene.fog=new THREE.Fog('#c6dce3',70,210);
    const envFaces=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gradient=g.createLinearGradient(0,0,0,64);gradient.addColorStop(0,i===2?'#dbeae8':'#b4c9c7');gradient.addColorStop(.4,'#7e979d');gradient.addColorStop(.47,'#e8e9d6');gradient.addColorStop(.58,'#526a72');gradient.addColorStop(1,'#344a52');g.fillStyle=gradient;g.fillRect(0,0,64,64);return c;});this.environment=new THREE.CubeTexture(envFaces);this.environment.colorSpace=THREE.SRGBColorSpace;this.environment.needsUpdate=true;this.scene.environment=this.environment;this.scene.environmentIntensity=.65;
    this.camera=new THREE.PerspectiveCamera(78,1,.04,340);this.camera.rotation.order='YXZ';this.scene.add(this.camera);
    this.skillEffects=new SkillEffects(this.scene);this.aimBlend=0;this.siteGroup=new THREE.Group();this.scene.add(this.siteGroup);for(const site of SITES){const ring=new THREE.Mesh(new THREE.RingGeometry(site.radius-.12,site.radius,64),new THREE.MeshBasicMaterial({color:0xaaa0ff,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(site.x,.04,site.z);this.siteGroup.add(ring);}this.core=makePlantedCore();this.scene.add(this.core);this.core.visible=false;this.effects=[];this.botModels=new Map();this.recoil=0;this.clock=0;this.bob=0;this.inspectBlend=0;this.knifeSwing=0;
    this.scene.add(new THREE.HemisphereLight(0xd9eef0,0x52625a,1.7));
    const sun=new THREE.DirectionalLight(0xffdfad,3.1);sun.position.set(-15,85,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;sun.shadow.camera.far=210;sun.shadow.normalBias=.08;sun.target.position.set(MAP_WIDTH/2,0,MAP_DEPTH/2);this.scene.add(sun,sun.target);
    this.buildWorld();this.buildWeapon();this.resize();
  }
  box(w,h,d,mat,x,y,z,parent=this.scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  buildWorld(){this.facility=buildFacility(this.scene);}
  sign(title,subtitle){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle='#17333e';g.fillRect(0,0,1024,256);g.fillStyle='#40e2c0';g.fillRect(0,0,12,256);g.font='bold 80px sans-serif';g.fillStyle='#edf5f4';g.fillText(title,52,118);g.font='24px sans-serif';g.fillStyle='#98bbb9';g.fillText(subtitle,57,185);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(8,2),new THREE.MeshBasicMaterial({map:t}));}
  makeBot(bot){const model=makeOperative(bot.id,bot.agent.id);model.armor.color.setHex(bot.team==='blue'?0x227697:0xc23e48);model.visor.color.setHex(bot.team==='blue'?0x5de9d7:0xff6e5d);model.visor.emissive.copy(model.visor.color);model.device=makeObjectiveDevice({hands:false});model.device.scale.setScalar(.85);model.device.position.set(.10,1.17,.35);model.group.add(model.device);const label=this.sign(bot.name||'TRAINING TARGET',bot.agent.name);label.scale.set(.11,.10,.1);label.position.set(0,2.15,0);model.group.add(label);model.label=label;model.status=new THREE.Mesh(new THREE.RingGeometry(.48,.51,48),new THREE.MeshBasicMaterial({color:0x7bffe0,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));model.status.rotation.x=-Math.PI/2;model.status.position.y=.045;model.group.add(model.status);this.scene.add(model.group);return model;}
  buildWeapon(){
    this.viewScene=new THREE.Scene();this.viewScene.environment=this.environment;
    this.viewCamera=new THREE.PerspectiveCamera(62,1,.015,8);this.viewScene.add(this.viewCamera);
    this.viewScene.add(new THREE.HemisphereLight(0xddeff0,0x67757b,2.0));const key=new THREE.DirectionalLight(0xffe5c1,3);key.position.set(-2,4,3);this.viewScene.add(key);const rim=new THREE.DirectionalLight(0x74b9d4,1.6);rim.position.set(2,1,-2);this.viewScene.add(rim);
    this.device=makeObjectiveDevice();this.device.scale.setScalar(.95);this.device.position.set(0,-.24,-.59);this.viewCamera.add(this.device);this.device.visible=false;this.channelBlend=0;this.weaponGroup=new THREE.Group();this.viewCamera.add(this.weaponGroup);this.weaponGroups={};
    for(const type of ['rifle','smg','sniper','marksman','lmg','pistol','knife']){const g=makeViewWeapon(type);g.scale.setScalar(.85);if(type==="smg")g.scale.z=.56;this.weaponGroup.add(g);this.weaponGroups[type]=g;}
    this.flash=new THREE.Mesh(new THREE.ConeGeometry(.075,.22,7),new THREE.MeshBasicMaterial({color:0xffe6ab,transparent:true,opacity:.9}));this.flash.rotation.x=-Math.PI/2;this.flash.position.set(0,.018,-.97);this.weaponGroup.add(this.flash);this.flash.visible=false;this.flashTime=0;
    this.muzzleLight=new THREE.PointLight(0xffae59,0,2);this.muzzleLight.position.set(0,.1,-.8);this.weaponGroup.add(this.muzzleLight);
  }
  event(event){
    this.skillEffects.event(event);if(event.type==='melee')this.knifeSwing=.32;
    if(event.type==='shot'){
      this.recoil=Math.min(1,this.recoil+.55);this.flashTime=.045;
      this.tracer(event.origin,event.point,0xf9edb5,.055);
      if(!event.hit && Number.isFinite(event.point.x)){
        const sphere=new THREE.Mesh(new THREE.SphereGeometry(.035,5,4),new THREE.MeshBasicMaterial({color:0x384c52}));sphere.position.set(event.point.x,event.point.y,event.point.z);this.scene.add(sphere);this.effects.push({object:sphere,life:1.2,max:1.2});
      }
    }
    if(event.type==='enemy-shot'||event.type==='ally-shot')this.tracer(event.origin,event.point,event.type==='ally-shot'?teal:coral,.08);
  }
  tracer(a,b,color,life){
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,a.y,a.z),new THREE.Vector3(b.x,b.y,b.z)]),new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));this.scene.add(line);this.effects.push({object:line,life,max:life});
    if(this.effects.length>80)this.disposeEffect(this.effects.shift());
  }
  disposeEffect(e){this.scene.remove(e.object);e.object.geometry.dispose();e.object.material.dispose();}
  resize(){const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.viewCamera){this.viewCamera.aspect=w/h;this.viewCamera.updateProjectionMatrix();}}
  render(match,dt,menu=false,input={}){
    this.clock+=dt;this.knifeSwing=Math.max(0,this.knifeSwing-dt);this.recoil=Math.max(0,this.recoil-dt*5);this.flashTime=Math.max(0,this.flashTime-dt);this.flash.visible=this.flashTime>0&&!menu&&!!match?.player.alive&&!match?.player.channel;this.muzzleLight.intensity=this.flash.visible?1.5:0;
    for(let i=this.effects.length-1;i>=0;i--){const e=this.effects[i];e.life-=dt;e.object.material.opacity=Math.min(1,e.life/e.max);if(e.life<=0){this.disposeEffect(e);this.effects.splice(i,1);}}
    if(!match || menu){this.aimBlend=0;this.inspectBlend=0;this.camera.position.set(MAP_WIDTH*.95,62,MAP_DEPTH*1.12);this.camera.lookAt(MAP_WIDTH*.48,1,MAP_DEPTH*.45);this.weaponGroup.visible=false;this.device.visible=false;}
    else{
      const p=match.viewActor,moving=match.player.alive&&(input.forward||input.back||input.left||input.right);
      this.aimBlend+=((p.aiming?1:0)-this.aimBlend)*Math.min(1,dt*16);this.inspectBlend+=((input.inspect&&!p.aiming?1:0)-this.inspectBlend)*Math.min(1,dt*9);this.bob+=dt*(moving?10:1);const bob=moving?Math.sin(this.bob)*.035*(1-this.aimBlend*.85):0;
      this.camera.position.set(p.x,p.eyeHeight+bob,p.z);this.camera.rotation.set(p.pitch+p.recoilPitch,p.yaw+p.recoilYaw,0,'YXZ');if(!match.player.alive&&p!==match.player){const origin={x:p.x,y:p.eyeHeight,z:p.z},dir=new THREE.Vector3(Math.sin(p.yaw),.32,Math.cos(p.yaw)).normalize(),length=Math.max(.25,Math.min(3.1,wallDistance(origin,dir,3.4)-.3));this.camera.position.set(origin.x+dir.x*length,origin.y+dir.y*length,origin.z+dir.z*length);this.camera.lookAt(p.x,p.y+1.25,p.z);}
      const targetFov=p.dashLeft>0?89:p.aiming?(p.weapon.definition.zoom??57):78;this.camera.fov+=(targetFov-this.camera.fov)*Math.min(1,dt*12);this.camera.updateProjectionMatrix();
      this.channelBlend+=((p.channel?1:0)-this.channelBlend)*Math.min(1,dt*12);this.weaponGroup.visible=match.player.alive&&this.channelBlend<.85&&!(p.aiming&&p.equipped==="sniper");this.device.visible=match.player.alive&&this.channelBlend>.035;if(p.channel)this.lastChannel=p.channel;if(this.device.visible&&this.lastChannel){animateObjectiveDevice(this.device,this.lastChannel,this.clock);this.device.rotation.set(-.08+Math.sin(this.clock*3)*.015,Math.sin(this.clock*1.5)*.025,0);this.device.position.y=-.24-(1-this.channelBlend)*.45+Math.sin(this.clock*3)*.004;}for(const [id,model] of Object.entries(this.weaponGroups))model.visible=id===p.equipped;
      const reload=p.weapon.reloadLeft>0?Math.sin(p.weapon.reloadLeft/p.weapon.definition.reload*Math.PI):0;
      if(p.equipped==="sniper")this.aimBlend=0;const steady=1-this.aimBlend*.95,swayX=Math.sin(this.bob*.5)*(moving?.009:.002)*steady,swayY=Math.cos(this.bob)*(moving?.008:.0015)*steady;
      this.weaponGroup.position.set((.25*(1-this.aimBlend))+swayX,(-.29+.1285*this.aimBlend)-reload*(.19+.11*this.aimBlend)+swayY,-.72+this.recoil*.055);if(p.equipped==="sniper")this.weaponGroup.position.y-=.045;this.weaponGroup.position.x-=this.inspectBlend*.10;this.weaponGroup.position.y+=this.inspectBlend*.04-this.channelBlend*.45;this.weaponGroup.rotation.set(this.recoil*.105*(1-this.aimBlend*.8)+reload*.32+this.inspectBlend*.22,(-.045*(1-this.aimBlend))-this.inspectBlend*.82,reload*-.40-this.inspectBlend*.24);
      if(p.equipped==='knife'){
        const swing=Math.sin((1-this.knifeSwing/.32)*Math.PI),look=this.inspectBlend;
        this.weaponGroup.position.x+=.085-.27*swing-.06*look;
        this.weaponGroup.position.y+=.055+.10*swing+.075*look;
        this.weaponGroup.rotation.set(.2*look,.42*look-.48*swing,.24*look+.85*swing);
        this.flash.visible=false;this.muzzleLight.intensity=0;
      }
      const primary=this.weaponGroups[p.primary];primary.userData.magazine.position.y=-.10-reload*.13;
      for(const gun of Object.values(this.weaponGroups)){
        if(gun===this.weaponGroups.knife)continue;
        gun.userData.accent.color.set(match.agent.color);gun.userData.accent.emissive.set(match.agent.color);
      }
      this.flash.position.z=({rifle:-.83,smg:-.55,lmg:-.83,marksman:-1.06,sniper:-1.20})[p.equipped]??-.25;
    }
    this.siteGroup.visible=!!match&&match.mode==='spike'&&!menu;
    this.core.visible=this.siteGroup.visible&&match.objective.planted;
    if(this.core.visible){this.core.position.set(match.objective.site.x,.02,match.objective.site.z);this.core.userData.glow.emissiveIntensity=1+Math.sin(this.clock*(match.objective.time<10?14:6))*.5;this.core.userData.ring.scale.setScalar(1+Math.sin(this.clock*4)*.12);}
    this.skillEffects.update(match,dt,menu);
    const insideSmoke=!menu&&match?.effects.some(e=>e.kind==='smoke'&&Math.hypot(match.viewActor.x-e.x,match.viewActor.z-e.z)<e.radius);
    this.scene.fog.color.set(insideSmoke?0x9685bc:0xc6dce3);this.scene.fog.near=insideSmoke?0:70;this.scene.fog.far=insideSmoke?3:210;
    const ids=new Set();
    if(match)for(const bot of match.allBots){
      ids.add(bot.id);let model=this.botModels.get(bot.id);if(!model){model=this.makeBot(bot);this.botModels.set(bot.id,model);}
      if(model.label.userData.name!==bot.name){model.label.material.map.dispose();model.label.material.map=labelTexture(bot.name||'TRAINING TARGET',bot.agent.name);model.label.userData.name=bot.name;}
      const moved=model.previous?Math.hypot(bot.x-model.previous.x,bot.z-model.previous.z):0;model.previous={x:bot.x,z:bot.z};poseOperative(model,this.clock,moved,bot.channel,bot.id);      model.status.visible=bot.alive&&(bot.team==='blue'||bot.disabled>0||bot.reveal>0);model.status.material.color.setHex(bot.disabled>0?0xb7a6ff:bot.team==='blue'?0x7bffe0:0xff847b);model.status.material.opacity=.4+Math.sin(this.clock*5)*.15;model.status.scale.setScalar(bot.disabled>0?1.15:1);
      model.device.visible=!!bot.channel;model.gun.visible=!bot.channel;model.label.visible=this.camera.position.distanceTo(new THREE.Vector3(bot.x,1.7,bot.z))>3.0;model.label.lookAt(this.camera.position);if(bot.channel){animateObjectiveDevice(model.device,bot.channel,this.clock);model.device.rotation.z=Math.sin(this.clock*7)*.018;}
      model.group.position.set(bot.x,0,bot.z);model.group.rotation.y=bot.facing;
      if(!bot.alive){model.group.rotation.z=Math.min(Math.PI/2,bot.deathAge*6);model.group.position.y=bot.y-Math.min(.9,bot.deathAge*.9);model.group.visible=bot.deathAge<2;}
      else{model.group.visible=true;model.group.rotation.z=0;model.armor.emissive.setHex(bot.hitFlash>0?0xffaaaa:0x000000);model.armor.emissiveIntensity=.7;model.group.position.y=bot.y+(bot.channel?-.32:0);}
    }
    for(const [id,model] of this.botModels)if(!ids.has(id))model.group.visible=false;
    this.renderer.clear();this.renderer.render(this.scene,this.camera);if(match&&!menu){this.renderer.clearDepth();this.renderer.render(this.viewScene,this.viewCamera);}
  }
}




