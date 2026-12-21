export const WEAPONS=Object.freeze({
  knife:Object.freeze({id:'knife',name:'EDGE-03',label:'戰術近戰刀',melee:true,magazine:1,reserve:0,damage:50,range:2.4,headMultiplier:1,interval:.45,reload:0,automatic:true,spread:0,recoil:0,recoilSide:0,recovery:12}),
  smg:Object.freeze({id:'smg',price:1100,name:'FLUX-32',label:'衝鋒槍',magazine:32,reserve:128,damage:24,headMultiplier:3,interval:.068,reload:1.25,automatic:true,spread:.016,recoil:.008,recoilSide:.006,recovery:10,falloff:20,scale:.65,zoom:63}),
  marksman:Object.freeze({id:'marksman',price:1900,name:'LYNX-14',label:'精準步槍',magazine:14,reserve:56,damage:61,headMultiplier:3,interval:.27,reload:1.85,automatic:false,spread:.005,recoil:.032,recoilSide:.002,recovery:10,falloff:60,zoom:38}),
  lmg:Object.freeze({id:'lmg',price:2400,name:'ATLAS-75',label:'輕機槍',magazine:75,reserve:150,damage:33,headMultiplier:3,interval:.098,reload:3.6,automatic:true,spread:.014,recoil:.018,recoilSide:.008,recovery:5,falloff:40,zoom:60}),
  sniper:Object.freeze({id:'sniper',price:3200,name:'ORION-5',label:'狙擊槍',magazine:5,reserve:20,damage:150,headMultiplier:2,interval:1.35,reload:2.7,automatic:false,spread:.14,recoil:.083,recoilSide:.005,recovery:6,falloff:120,zoom:20}),
  rifle:Object.freeze({id:'rifle',price:0,name:'VXR-25',label:'突擊步槍',magazine:25,reserve:100,damage:30,headMultiplier:3,interval:.105,reload:1.65,automatic:true,spread:.009,recoil:.012,recoilSide:.004,recovery:7}),
  pistol:Object.freeze({id:'pistol',name:'KITE-12',label:'制式手槍',magazine:12,reserve:60,damage:37,headMultiplier:2.5,interval:.25,reload:1.1,automatic:false,spread:.004,recoil:.023,recoilSide:.003,recovery:9}),
});

export class Weapon {
  constructor(definition){this.definition=definition;this.ammo=definition.magazine;this.reserve=definition.reserve;this.cooldown=0;this.reloadLeft=0;this.heat=0;this.sinceShot=1;this.shotIndex=0;}
  tick(dt){this.sinceShot+=dt;if(this.sinceShot>.2)this.heat=Math.max(0,this.heat-dt*3);if(this.sinceShot>.45)this.shotIndex=0;this.cooldown=Math.max(0,this.cooldown-dt);if(this.reloadLeft>0){this.reloadLeft=Math.max(0,this.reloadLeft-dt);if(this.reloadLeft===0){const n=Math.min(this.definition.magazine-this.ammo,this.reserve);this.ammo+=n;this.reserve-=n;}}}
  fire(){if(this.ammo<=0 || this.cooldown>0 || this.reloadLeft>0)return false;if(!this.definition.melee)this.ammo--;this.cooldown=this.definition.interval;this.sinceShot=0;this.shotIndex++;this.heat=Math.min(2.5,this.heat+.18);return true;}
  reload(){if(this.definition.melee)return false;if(this.reloadLeft>0 || this.ammo===this.definition.magazine || this.reserve<=0)return false;this.reloadLeft=this.definition.reload;return true;}
  cancelReload(){this.reloadLeft=0;}
}
