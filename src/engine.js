import { getAgent, SITES } from './agents.js';
import { groundAt, PRACTICE_SPAWNS, center, ATTACK_SPAWNS, DEFEND_SPAWNS } from './map.js';
import { Player, Bot } from './actors.js';
import { Weapon, WEAPONS } from './weapons.js';
import { clamp, distance, lineOfSight, wallDistance } from './geometry.js';
import { moveEntity } from './movement.js';
import * as combat from './combat.js';
import * as ai from './bot-ai.js';
import { AI_PROFILES } from './bot-ai.js';

// Keep the public entry point stable for the UI, renderer and tests.
export { Player, Bot, Weapon, WEAPONS, moveEntity, AI_PROFILES };
export * from './geometry.js';

export class Match {
  constructor({mode='combat',difficulty='normal',random=Math.random,agent='volt',side='attack',prepTime=15}={}){
    this.agent=getAgent(agent);this.initialSide=side;this.startUltimate=3;this.credits=3500;this.prepTime=mode==="practice"?0:prepTime;this.mode=mode;this.difficulty=difficulty;this.random=random;this.listeners=new Set();this.playerScore=0;this.enemyScore=0;this.round=0;this.totalKills=0;this.totalHeadshots=0;this.shots=0;this.hits=0;this.state='ready';this.spectatorIndex=0;this.beginRound();
  }
  get ultimatePoints(){return this.player?.ultimatePoints??this.startUltimate;}
  set ultimatePoints(value){if(this.player)this.player.ultimatePoints=value;else this.startUltimate=value;}
  get skillCooldowns(){return this.player.skillCooldowns;}
  get buffs(){return this.player.buffs;}
  get allBots(){return [...(this.bots||[]),...(this.allies||[])];}
  get actors(){return [this.player,...this.allBots];}
  get enemiesLeft(){return this.bots.filter(b=>b.alive).length;}
  get alliesLeft(){return this.allies.filter(b=>b.alive).length+(this.player.alive?1:0);}
  get complete(){const target=this.mode==='spike'?7:3;return this.playerScore>=target||this.enemyScore>=target;}
  get viewActor(){const living=this.allies.filter(b=>b.alive);return this.player.alive||!living.length?this.player:living[this.spectatorIndex%living.length];}
  actorsFor(team){return this.actors.filter(a=>a.team===team&&a.alive);}
  opponents(actor){return this.actors.filter(a=>a.team!==actor.team&&a.alive);}
  sideFor(actor){return actor.team==='blue'?this.side:(this.side==='attack'?'defend':'attack');}
  profile(bot){return AI_PROFILES[bot.team==='blue'?'normal':this.difficulty]||AI_PROFILES.normal;}
  onEvent(listener){this.listeners.add(listener);return()=>this.listeners.delete(listener);}
  emit(type,data={}){for(const listener of this.listeners)listener({type,...data});}
  beginRound(){
    const ult=this.ultimatePoints,old=new Map((this.allBots||[]).map(b=>[b.id,b.ultimatePoints]));
    this.round++;this.side=Math.floor((this.round-1)/3)%2===0?this.initialSide:(this.initialSide==='attack'?'defend':'attack');
    this.player=new Player();this.player.agent=this.agent;this.player.name='YOU';this.player.ultimatePoints=ult;
    const blue=this.side==='attack'?ATTACK_SPAWNS:DEFEND_SPAWNS,red=this.side==='attack'?DEFEND_SPAWNS:ATTACK_SPAWNS;
    this.allies=[];this.bots=[];
    if(this.mode==='practice')this.bots=PRACTICE_SPAWNS.map((s,i)=>new Bot(i,center(...s),this.random));
    else{
      const spawn=center(...blue[0]);this.player.x=spawn.x;this.player.z=spawn.z;this.player.yaw=this.side==='defend'?Math.PI:0;
      const create=(id,spawn,team)=>{const b=new Bot(id,center(...spawn),this.random);b.team=team;b.armor=this.profile(b).armor;b.ultimatePoints=old.get(id)??3;b.name=`${team==='blue'?'隊友':'敵人'} ${team==='blue'?id-4:id+1} · ${b.agent.name}`;return b;};
      this.bots=red.map((s,i)=>create(i,s,'red'));this.allies=blue.slice(1).map((s,i)=>create(i+5,s,'blue'));
    }
    this.state='active';this.outcome=null;this.effects=[];this.elapsed=0;this.buyTime=this.prepTime;this.time=this.mode==='spike'?100:90;this.spectatorIndex=0;
    this.objective={planted:false,site:null,time:45,progress:0,action:null,botProgress:0,channels:[]};this.emit('round-start');
  }
  pause(){if(this.state==='active')this.state='paused';}
  resume(){if(this.state==='paused')this.state='active';}
  finish(won,reason){
    if(this.state!=='active')return;this.state='round-over';this.outcome={won,reason};
    if(this.mode!=='practice')this.credits=Math.min(9000,this.credits+(won?3000:1900));if(this.mode==='spike'){for(const a of this.actors)a.ultimatePoints=Math.min(6,a.ultimatePoints+1);}
    if(won)this.playerScore++;else this.enemyScore++;this.emit('round-over',{won,reason});
  }
  checkElimination(){
    if(this.mode==='practice'||this.state!=='active')return;
    if(this.enemiesLeft===0&&!(this.mode==='spike'&&this.objective.planted&&this.side==='defend'))this.finish(true,'敵方已全數擊倒');
    else if(this.alliesLeft===0&&!(this.mode==='spike'&&this.objective.planted&&this.side==='attack'))this.finish(false,'我方已全數擊倒');
  }
  canAct(actor){return this.state==='active'&&actor.alive&&this.buyTime<=0&&!(actor.disabled>0)&&!actor.channel;}
  dash(input={},actor=this.player){
    if(!this.canAct(actor)||actor.dashCooldown>0)return false;
    let x=(input.right?1:0)-(input.left?1:0),z=(input.back?1:0)-(input.forward?1:0);if(!x&&!z)z=-1;const n=Math.hypot(x,z);x/=n;z/=n;
    actor.dashVector={x:x*Math.cos(actor.yaw)+z*Math.sin(actor.yaw),z:-x*Math.sin(actor.yaw)+z*Math.cos(actor.yaw)};actor.dashLeft=.16;actor.dashCooldown=8;actor.aiming=false;
    this.emit('dash',{actor,origin:{x:actor.x,y:.4,z:actor.z},direction:{...actor.dashVector}});return true;
  }
  reload(){return combat.reload(this);}
  fire(){return combat.fire(this);}
  slash(){return combat.slash(this);}
  dealDamage(target,amount,attacker,weapon,headshot){
    return combat.dealDamage(this,target,amount,attacker,weapon,headshot);
  }
  get shopping(){return this.state==='active'&&this.player.alive&&(this.mode==='practice'||this.buyTime>0);}
  cost(item){
    if(item!=='armor'&&!Number.isFinite(WEAPONS[item]?.price))return Infinity;
    if(this.mode==='practice')return 0;
    return item==='armor'?650:WEAPONS[item].price-WEAPONS[this.player.primary].price;
  }
  buy(item){
    const p=this.player,cost=this.cost(item);
    if(!this.shopping||cost>this.credits||p.channel)return false;
    if(item==='armor'){
      if(p.armor>=75)return false;
      p.armor=75;
    }else{
      if(item===p.primary)return false;
      p.weapon.cancelReload();
      delete p.weapons[p.primary];
      p.primary=p.equipped=item;
      p.weapons[item]=new Weapon(WEAPONS[item]);
      p.aiming=false;p.recoilPitch=0;p.recoilYaw=0;
    }
    this.credits-=cost;this.emit('purchase',{item,cost});return true;
  }
  cast(slot,input={}){return this.castFor(this.player,slot,null,input);}
  castFor(actor,slot,target=null,input={}){
    if(!this.canAct(actor))return false;const skill=actor.agent.skills[slot];if(!skill)return false;
    if(slot==='x'){if(actor.ultimatePoints<skill.cost&&!(actor===this.player&&this.mode==='practice'))return false;}
    else if(actor.skillCooldowns[slot]>0)return false;
    const kind=skill.kind;if(kind==='heal'&&actor.health>=100||kind==='shield'&&actor.armor>=75)return false;
    let dx=target?target.x-actor.x:-Math.sin(actor.yaw),dz=target?target.z-actor.z:-Math.cos(actor.yaw),n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
    const reach=Math.min(target?Math.min(n,10):10,Math.max(0,wallDistance({x:actor.x,y:actor.y+1.5,z:actor.z},{x:dx,y:0,z:dz},10)-.8)),point={x:actor.x+dx*reach,z:actor.z+dz*reach};
    if(kind==='dash'&&!this.dash(input,actor))return false;
    const enemies=this.opponents(actor);
    if(kind==='scan')for(const b of enemies)if(distance(b,actor)<24){b.reveal=5;b.revealedTo=actor.team;}
    if(kind==='heal')actor.buffs.heal=5;
    if(kind==='shield')actor.armor=Math.min(75,actor.armor+35);
    if(kind==='overdrive')actor.buffs.overdrive=10;
    if(kind==='stasis')for(const b of enemies)if(distance(b,actor)<20){b.disabled=7;b.reveal=7;b.revealedTo=actor.team;}
    if(kind==='smoke'||kind==='firezone')this.effects.push({...point,kind,radius:kind==='smoke'?3.6:5,left:10,owner:actor,team:actor.team});
    if(kind==='blast')for(const b of enemies)if(distance(b,point)<5&&lineOfSight({...point,y:groundAt(point.x,point.z)+1.5},{x:b.x,y:b.eyeHeight-.35,z:b.z}))this.skillDamage(b,65,actor);
    if(slot==='x')actor.ultimatePoints=0;else actor.skillCooldowns[slot]=skill.cooldown;
    this.emit('ability',{actor,kind,point,origin:{x:actor.x,y:actor.eyeHeight,z:actor.z},name:skill.name,color:actor.agent.color});this.checkElimination();return true;
  }
  skillDamage(target,amount,attacker=this.player){return this.dealDamage(target,amount,attacker);}
  smokeBetween(a,b){const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;return this.effects.some(e=>{if(e.kind!=='smoke')return false;const t=len?clamp(((e.x-a.x)*dx+(e.z-a.z)*dz)/len,0,1):0;return Math.hypot(a.x+t*dx-e.x,a.z+t*dz-e.z)<e.radius;});}
  visible(a,b,range=40){return distance(a,b)<range&&!this.smokeBetween(a,b)&&lineOfSight({x:a.x,y:a.eyeHeight-.12,z:a.z},{x:b.x,y:b.eyeHeight-.1,z:b.z});}
  tickSkills(dt){
    for(const a of this.actors){
      if(!a.alive)continue;for(const slot of ['q','e'])a.skillCooldowns[slot]=Math.max(0,a.skillCooldowns[slot]-dt);
      a.disabled=Math.max(0,(a.disabled||0)-dt);a.dashCooldown=Math.max(0,a.dashCooldown-dt);a.reveal=Math.max(0,(a.reveal||0)-dt);a.hitFlash=Math.max(0,(a.hitFlash||0)-dt);
      if(a.buffs.heal>0){a.health=Math.min(100,a.health+8*Math.min(dt,a.buffs.heal));a.buffs.heal=Math.max(0,a.buffs.heal-dt);}a.buffs.overdrive=Math.max(0,a.buffs.overdrive-dt);
      if(a.buffs.overdrive>0)for(const b of this.opponents(a))if(distance(a,b)<24){b.reveal=1;b.revealedTo=a.team;}
      for(const w of Object.values(a.weapons))w.tick(dt*(a.buffs.overdrive>0?1.65:1));
      if(a.weapon.sinceShot>.20){const recovery=Math.exp(-a.weapon.definition.recovery*dt);a.recoilPitch*=recovery;a.recoilYaw*=recovery;}
    }
    for(const e of this.effects){e.left-=dt;if(e.kind==='firezone')for(const b of this.opponents(e.owner||this.player))if(distance(b,e)<e.radius&&lineOfSight({...e,y:groundAt(e.x,e.z)+1.5},{x:b.x,y:b.eyeHeight-.35,z:b.z}))this.skillDamage(b,35*dt,e.owner||this.player);}
    this.effects=this.effects.filter(e=>e.left>0);this.checkElimination();
  }
  goalFor(bot){return ai.goalFor(this,bot);}
  chooseSkill(bot,target){return ai.chooseSkill(this,bot,target);}
  friendlyBlocks(bot,target){return ai.friendlyBlocks(this,bot,target);}
  tickBots(dt){return ai.tickBots(this,dt);}
  tickObjective(dt,input){
    if(this.mode!=='spike')return;const o=this.objective;
    if(o.planted){o.time=Math.max(0,o.time-dt);if(o.time===0){this.finish(this.side==='attack','核心引爆');return;}}
    else{this.time=Math.max(0,this.time-dt);if(this.time===0){this.finish(this.side==='defend','攻方未能及時安裝');return;}}
    o.channels=[];o.action=null;o.progress=0;o.botProgress=0;
    const candidates=new Map();
    for(const team of ['blue','red']){const actors=this.actorsFor(team).filter(a=>a!==this.player);const eligible=actors.filter(a=>this.sideFor(a)===(o.planted?'defend':'attack')).sort((a,b)=>(a.channel?-100:Math.min(...SITES.map(s=>distance(a,o.planted?o.site:s))))-(b.channel?-100:Math.min(...SITES.map(s=>distance(b,o.planted?o.site:s)))));if(eligible.length)candidates.set(team,eligible[0]);}
    for(const a of this.actors){
      if(!a.alive){a.channel=null;continue;}
      const site=o.planted?o.site:SITES.find(s=>distance(s,a)<s.radius),kind=o.planted?'defuse':'plant';
      let wants=a===this.player?input.interact&&!input.shoot&&!input.forward&&!input.back&&!input.left&&!input.right&&!input.jump:
        candidates.get(a.team)===a&&(!(this.opponents(a).some(t=>distance(a,t)<11&&this.visible(a,t)))||(o.planted&&o.time<10))&&!(this.sideFor(a)==='attack'&&a.team==='blue'&&this.player.alive&&this.elapsed<12);
      const can=site&&distance(site,a)<(o.planted?3:site.radius)&&a.y===0&&this.sideFor(a)===(o.planted?'defend':'attack')&&!(a.disabled>0)&&a.dashLeft===0;
      if(wants&&can){if(!a.channel||a.channel.kind!==kind||a.channel.site.id!==site.id)a.channel={kind,progress:0,site};a.channel.progress+=dt;a.aiming=false;if(a!==this.player)a.state=kind;o.channels.push({actor:a,...a.channel});
        if(a===this.player){o.action=kind;o.progress=a.channel.progress;}else o.botProgress=Math.max(o.botProgress,a.channel.progress);
        if(a.channel.progress>=(kind==='plant'?4:7)){if(kind==='plant')this.plant(site);else this.finish(a.team==='blue',a.team==='blue'?'核心已成功拆除':'敵方已拆除核心');break;}
      }else a.channel=null;
    }
  }
  plant(site){for(const a of this.actors)a.channel=null;this.objective={planted:true,site,time:45,progress:0,action:null,botProgress:0,channels:[]};this.emit('planted',{site});}
  tick(dt,input={}){
    if(this.state!=='active')return;dt=clamp(dt,0,.05);const p=this.player;
    if(this.buyTime>0){this.buyTime=Math.max(0,this.buyTime-dt);return;}
    this.elapsed+=dt;this.tickSkills(dt);if(this.state!=='active')return;
    if(p.alive){
      const moving=!!(input.forward||input.back||input.left||input.right);if(!input.interact||moving||input.shoot||input.jump)p.channel=null;
      const controls=p.channel?{}:input;p.moving=moving;p.crouching=!!controls.crouch;p.aiming=!p.weapon.definition.melee&&!!controls.aim&&p.dashLeft===0&&!p.channel;
      if(p.dashLeft>0){moveEntity(p,p.dashVector.x*24*dt,p.dashVector.z*24*dt);p.dashLeft=Math.max(0,p.dashLeft-dt);}
      else{let x=(controls.right?1:0)-(controls.left?1:0),z=(controls.back?1:0)-(controls.forward?1:0),n=Math.hypot(x,z)||1;x/=n;z/=n;
        const speed=(p.crouching?2.2:p.aiming?2.8:controls.walk?2.6:5.1)*(p.buffs.overdrive>0?1.35:1)*(p.disabled>0?.25:1);moveEntity(p,(x*Math.cos(p.yaw)+z*Math.sin(p.yaw))*speed*dt,(-x*Math.sin(p.yaw)+z*Math.cos(p.yaw))*speed*dt);}
      const floor=groundAt(p.x,p.z);if(controls.jump&&p.y===floor&&!p.channel&&!(p.disabled>0)){p.vy=5.2;this.emit('jump');}p.vy-=19*dt;p.y=Math.max(floor,p.y+p.vy*dt);if(p.y===floor)p.vy=0;
      if(controls.shoot&&p.weapon.definition.automatic)this.fire();
    }
    if(this.mode==='combat'){this.time=Math.max(0,this.time-dt);if(this.time===0){this.finish(false,'時間結束');return;}}
    if(this.state!=='active')return;this.tickBots(dt);if(this.state!=='active')return;for(const a of this.allBots){if(!a.alive||a.channel)continue;for(const b of this.actors){if(a===b||!b.alive)continue;let dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);if(d<.78){if(d<.001){dx=a.id%2?1:-1;dz=.3;d=Math.hypot(dx,dz);}const push=(.78-Math.min(.77,d))*dt*4;moveEntity(a,dx/d*push,dz/d*push);}}}this.tickObjective(dt,input);this.checkElimination();
  }
}
