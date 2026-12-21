import { getAgent } from './agents.js';
import { SPAWN } from './map.js';
import { Weapon, WEAPONS } from './weapons.js';
import { applyDamage } from './combat.js';

export class Player {
  constructor(){this.x=SPAWN.x;this.z=SPAWN.z;this.y=0;this.vy=0;this.yaw=0;this.pitch=0;this.health=100;this.armor=50;this.radius=.34;this.dashCooldown=0;this.dashLeft=0;this.dashVector={x:0,z:-1};this.weapons={rifle:new Weapon(WEAPONS.rifle),pistol:new Weapon(WEAPONS.pistol),knife:new Weapon(WEAPONS.knife)};this.primary='rifle';this.equipped='rifle';this.aiming=false;this.crouching=false;this.team='blue';this.id='player';this.agent=getAgent('volt');this.skillCooldowns={q:0,e:0};this.buffs={heal:0,overdrive:0};this.ultimatePoints=3;this.recoilPitch=0;this.recoilYaw=0;this.channel=null;}
  get alive(){return this.health>0;}
  get weapon(){return this.weapons[this.equipped];}
  get eyeHeight(){return (this.crouching?1.1:1.65)+this.y;}
  equip(id){if(this.channel||!this.alive||!this.weapons[id] || id===this.equipped)return false;this.weapon.cancelReload();this.equipped=id;this.aiming=false;if(id==='knife'){this.aiming=false;this.recoilPitch=0;this.recoilYaw=0;}return true;}
  damage(amount){return applyDamage(this,amount);}
}

export class Bot extends Player {
  constructor(index,spawn,random){super();this.id=index;this.spawn={...spawn};this.x=spawn.x;this.z=spawn.z;this.radius=.4;this.armor=0;this.team='red';this.agent=getAgent(['volt','mist','ember'][index%3]);this.state='patrol';this.path=[];this.pathTimer=.2+random();this.fireTimer=.35+random()*.6;this.skillTimer=1.4+random()*2;this.facing=0;this.reveal=0;this.hitFlash=0;this.deathAge=0;this.memory=0;this.lastKnown=null;this.burst=0;}
}
