import { distance, clamp, rayBox, raySphere, wallDistance, lineOfSight } from './geometry.js';

export function applyDamage(actor, amount) {
  const absorbed = Math.min(actor.armor, amount * .6);
  actor.armor -= absorbed;
  actor.health = Math.max(0, actor.health - (amount - absorbed));
  return amount - absorbed;
}

export function reload(match){if(!match.canAct(match.player))return false;const ok=match.player.weapon.reload();if(ok)match.emit('reload');return ok;}
export function fire(match){
  const p=match.player,w=p.weapon;if(!match.canAct(p))return false;
  if(!w.fire()){if(w.ammo===0&&w.reloadLeft===0)match.emit('empty');return false;}
  if(w.definition.melee)return match.slash();
  match.shots++;
  const spread=(p.equipped==='sniper'&&p.aiming?(p.moving?.025:0):w.definition.spread*(p.aiming?.28:1))*(1+w.heat*.8)*(p.moving?1.8:1);
  const yaw=p.yaw+p.recoilYaw+(match.random()-.5)*spread,pitch=p.pitch+p.recoilPitch+(match.random()-.5)*spread;
  const origin={x:p.x,y:p.eyeHeight,z:p.z},dir={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)};
  let nearest=wallDistance(origin,dir),target=null,headshot=false;
  for(const actor of match.allBots){if(!actor.alive)continue;
    const head=raySphere(origin,dir,{x:actor.x,y:actor.y+1.7,z:actor.z},.27),body=rayBox(origin,dir,{min:{x:actor.x-.35,y:actor.y+.25,z:actor.z-.35},max:{x:actor.x+.35,y:actor.y+1.48,z:actor.z+.35}},nearest);
    const isHead=head!==null&&(body===null||head<=body),d=isHead?head:body;
    if(d!==null&&d<nearest){nearest=d;target=actor;headshot=isHead;}
  }
  const point={x:origin.x+dir.x*nearest,y:origin.y+dir.y*nearest,z:origin.z+dir.z*nearest},enemy=target?.team==='red';
  match.emit('shot',{weapon:p.equipped,origin,point,hit:enemy,headshot:enemy&&headshot});
  if(enemy){match.hits++;const damage=w.definition.damage*(headshot?w.definition.headMultiplier:1)*(nearest>(w.definition.falloff??35)?(w.definition.scale??.8):1);match.dealDamage(target,damage,p,w.definition.name,headshot);match.emit('hit',{bot:target,damage,headshot});}
  const control=(p.aiming?.58:1)*(p.crouching?.8:1),pattern=[-.4,.25,.6,-.2,-.7,.35,.8,-.45];
  p.recoilPitch=Math.min(.19,p.recoilPitch+w.definition.recoil*control*(1+Math.min(10,w.shotIndex)*.065));p.recoilYaw=clamp(p.recoilYaw+pattern[(w.shotIndex-1)%pattern.length]*w.definition.recoilSide*control,-.055,.055);
  match.checkElimination();return true;
}
export function slash(match){
  const p=match.player,w=p.weapon,origin={x:p.x,y:p.eyeHeight,z:p.z};
  const targets=match.allBots.filter(a=>{if(!a.alive||distance(a,p)>w.definition.range)return false;const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)||1;const forward=(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/d,angle=Math.atan2(a.y+1.1-p.eyeHeight,d);return forward>Math.cos(.65)&&Math.abs(p.pitch-angle)<.85&&lineOfSight(origin,{x:a.x,y:a.y+1.1,z:a.z});}).sort((a,b)=>distance(a,p)-distance(b,p));
  const target=targets[0],hit=target?.team==='red';match.emit('melee',{actor:p,origin,point:{x:p.x-Math.sin(p.yaw)*w.definition.range,y:p.eyeHeight-.2,z:p.z-Math.cos(p.yaw)*w.definition.range},hit});
  if(hit){match.dealDamage(target,w.definition.damage,p,w.definition.name);match.emit('hit',{bot:target,damage:w.definition.damage,headshot:false});}match.checkElimination();return true;
}
export function dealDamage(match, target,amount,attacker,weapon='特務技能',headshot=false){
  if(!target.alive||target.team===attacker.team)return false;
  target.damage(amount);target.hitFlash=.15;target.reveal=2;
  if(target===match.player)match.emit('damage',{bot:attacker,health:target.health});
  if(!target.alive){target.channel=null;target.deathAge=0;attacker.ultimatePoints=Math.min(6,attacker.ultimatePoints+1);
    if(attacker===match.player){match.totalKills++;if(headshot)match.totalHeadshots++;match.credits=Math.min(9000,match.credits+200);}
    match.emit('kill',{actor:attacker,bot:target,headshot,weapon});if(target===match.player)match.emit('player-down');
  }
  return true;
}
