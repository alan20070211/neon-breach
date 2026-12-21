import {Armory} from './armory.js';
import { AGENTS, SITES } from './agents.js';
import { Match, clamp } from './engine.js';
import { ArenaRenderer } from './renderer.js';
import { GameAudio } from './audio.js';
import { TERRACES, CRATES, GRID, CELL, MAP_NAME, ZONES, zoneAt } from './map.js';
import { applyMouseLook, MouseLookTracker, requestMouseCapture } from './mouse-look.js';

const $=id=>document.getElementById(id);
const keys=new Set(),audio=new GameAudio();
const mouseLook=new MouseLookTracker();
let captureRequest=0;
let abilityFlashUntil=0;
let match=null,renderer,selectedMode='spike',inMenu=true,mouseDown=false,rightDown=false,lastTime=performance.now(),noticeUntil=0,hitUntil=0,shotUntil=0,damageUntil=0,dashUntil=0,frames=0,fpsTime=0,pausedForHelp=false;
let sensitivity=4;
const canvas=$('arena'),radar=$('radar').getContext('2d');
function storeSettings(){try{localStorage.setItem('neon-breach-settings',JSON.stringify({sensitivity,muted:audio.muted,difficulty:$('difficulty').value}));}catch{}}
try{const s=JSON.parse(localStorage.getItem('neon-breach-settings')||'{}');sensitivity=clamp(Number(s.sensitivity)||4,1,10);audio.muted=!!s.muted;if(['easy','normal','hard'].includes(s.difficulty))$('difficulty').value=s.difficulty;}catch{}
$('sensitivity').value=sensitivity;
function agentPreview(){const a=AGENTS[$('agent-select').value];$('agent-description').textContent=a.description;for(const slot of ['q','e','x']){$('preview-'+slot).textContent=`${slot.toUpperCase()} ${a.skills[slot].name} · ${a.skills[slot].description}`;}}
$('agent-select').addEventListener('change',agentPreview);agentPreview();
function soundText(){$('sound-toggle').textContent=`音效 ${audio.muted?'關閉':'開啟'}`;$('sound-toggle').setAttribute('aria-pressed',String(audio.muted));}soundText();
$('sensitivity').addEventListener('input',e=>{sensitivity=Number(e.target.value);storeSettings();});
$('difficulty').addEventListener('change',storeSettings);
$('sound-toggle').addEventListener('click',()=>{audio.muted=!audio.muted;soundText();storeSettings();});

function notice(text,seconds=2){$('notice').textContent=text;noticeUntil=performance.now()+seconds*1000;}
function clearInput(){keys.clear();mouseDown=false;rightDown=false;mouseLook.reset();}
function input(){return {forward:keys.has('KeyW'),back:keys.has('KeyS'),left:keys.has('KeyA'),right:keys.has('KeyD'),walk:keys.has('ShiftLeft')||keys.has('ShiftRight'),crouch:keys.has('ControlLeft')||keys.has('ControlRight'),jump:keys.has('Space'),shoot:mouseDown,aim:rightDown,inspect:keys.has('KeyV'),interact:keys.has('KeyF')};}
function pointerLockUnavailable(){
  mouseLook.reset();
  if(!shop.open&&!inMenu && match?.state==='active'&&!match.elapsed)notice('滑鼠跟隨視角已啟用；使用 Chrome／Edge 可鎖定無邊界轉向',4);
}
function lockPointer(){
  document.body.classList.add('mouse-look');
  mouseLook.reset();
  const request=++captureRequest;
  if(typeof canvas.requestPointerLock!=='function'){pointerLockUnavailable();return;}
  requestMouseCapture(canvas).catch(()=>{if(request===captureRequest)pointerLockUnavailable();});
}
function releasePointer(){captureRequest++;mouseLook.reset();document.body.classList.remove('mouse-look');if(document.pointerLockElement)document.exitPointerLock();}
const shop=new Armory((deploy)=>{
  if(!shop.open)return;
  $('armory').hidden=true;clearInput();
  if(deploy&&match.shopping)match.buyTime=0;
  if(match.state==='active'&&!inMenu)lockPointer();
});
function openShop(){
  if(!match.shopping){notice('戰鬥中無法購買，請等下一回合',1.5);return;}
  clearInput();$('tactical-map').hidden=true;shop.show(match);releasePointer();
}
function pause(){$('armory').hidden=true;if(!match||match.state!=='active')return;match.pause();clearInput();$('pause').hidden=false;releasePointer();}
function resume(){if(!match||match.state!=='paused')return;$('pause').hidden=true;match.resume();clearInput();lockPointer();audio.unlock();}
function toMenu(){$('armory').hidden=true;$('scope').hidden=true;$('tactical-map').hidden=true;clearInput();match?.pause();inMenu=true;releasePointer();$('menu').hidden=false;$('hud').hidden=true;$('pause').hidden=true;$('results').hidden=true;document.body.classList.remove('playing');}
function newMatch(){
  audio.unlock();$('tactical-map').hidden=true;$('squad-panel').dataset.round='';match=new Match({mode:selectedMode,difficulty:$('difficulty').value,agent:$('agent-select').value,side:$('side-select').value});match.onEvent(onEvent);
  inMenu=false;clearInput();$('menu').hidden=true;$('pause').hidden=true;$('results').hidden=true;$('hud').hidden=false;$('kill-feed').replaceChildren();document.body.classList.add('playing');if(match.buyTime>0)openShop();else lockPointer();
  notice(selectedMode==='practice'?'靶場 · 按 B 免費試槍':selectedMode==='spike'?'攻守核心模式 · 準備階段按 B 購買槍枝和護甲，F 安裝／拆除':'五對五團隊對抗 · 隊友為綠藍色，先贏三回合',4);
}
function chooseMode(mode){selectedMode=mode;for(const id of ['spike','combat','practice']){const b=$(id+'-mode');b.classList.toggle('active',id===mode);b.setAttribute('aria-pressed',String(id===mode));}$('difficulty').disabled=mode==='practice';}
$('spike-mode').addEventListener('click',()=>chooseMode('spike'));
$('combat-mode').addEventListener('click',()=>chooseMode('combat'));
$('practice-mode').addEventListener('click',()=>chooseMode('practice'));
$('start').addEventListener('click',newMatch);
$('resume').addEventListener('click',resume);$('pause-button').addEventListener('click',pause);
$('restart').addEventListener('click',newMatch);$('back-menu').addEventListener('click',toMenu);$('result-menu').addEventListener('click',toMenu);
$('next-round').addEventListener('click',()=>{
  if(match.complete){newMatch();return;}
  match.beginRound();clearInput();$('results').hidden=true;openShop();notice('新回合開始 · 留意掩體與轉角',3);
});
$('help-open').addEventListener('click',()=>{pausedForHelp=match?.state==='active';if(pausedForHelp)pause();$('help').hidden=false;});
$('help-close').addEventListener('click',()=>{$('help').hidden=true;if(pausedForHelp)resume();});

function onEvent(event){
  renderer.event(event);audio.event(event);
  const now=performance.now();
  if(event.type==='shot')shotUntil=now+85;
  if(event.type==='hit'){hitUntil=now+150;$('hit-marker').classList.toggle('headshot',event.headshot);}
  if(event.type==='damage')damageUntil=now+210;
  if(event.type==='dash'&&event.actor===match.player)dashUntil=now+220;
  if(event.type==='player-down'){clearInput();notice('你已倒下 · 正在觀戰隊友，Tab 切換視角',5);}
  if(event.type==='ability'&&(!event.actor||event.actor===match.player)){notice(event.name+' 已啟動',2);abilityFlashUntil=now+650;$('ability-flash').style.setProperty('--ability-color','#'+event.color.toString(16).padStart(6,'0'));}
  if(event.type==='planted')notice(`核心已安裝於 ${event.site.id} 區 · 45 秒倒數`,4);
  if(event.type==='empty')notice('彈匣已空，按 R 換彈',1.4);
  if(event.type==='kill'){
    const entry=document.createElement('div');entry.className='kill-entry';
    const you=document.createElement('span');you.className=event.actor?.team==='red'?'foe':'you';you.textContent=event.actor?.name||'YOU';
    const gun=document.createElement('b');gun.textContent=event.weapon;
    const victim=document.createElement('span');victim.textContent=event.bot.name||`靶機 ${String(event.bot.id+1).padStart(2,'0')}`;
    entry.append(you,gun,victim);if(event.headshot){const mark=document.createElement('span');mark.className='headshot';mark.textContent='◎';entry.append(mark);}
    $('kill-feed').prepend(entry);while($('kill-feed').children.length>5)$('kill-feed').lastChild.remove();setTimeout(()=>entry.remove(),5500);
  }
  if(event.type==='round-over'){
    clearInput();releasePointer();$('pause').hidden=true;$('results').hidden=false;
    $('result-title').textContent=match.complete?(event.won?'對戰勝利':'對戰結束'):(event.won?'回合勝利':'回合失利');
    $('result-title').style.color=event.won?'var(--mint)':'var(--coral)';
    $('result-eyebrow').textContent=event.won?'SECTOR SECURED':'SIGNAL LOST';$('result-reason').textContent=`${event.reason} · ${match.playerScore} : ${match.enemyScore}`;
    $('result-kills').textContent=match.totalKills;$('result-accuracy').textContent=`${match.shots?Math.round(match.hits/match.shots*100):0}%`;$('result-headshots').textContent=match.totalHeadshots;
    $('next-round').textContent=match.complete?'重新對戰　↗':'下一回合　↗';
  }
}

document.addEventListener('keydown',e=>{
  if(shop.open){
    if(e.code!=='Tab'){e.preventDefault();if(!e.repeat)shop.key(e.code);}
    return;
  }
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&!inMenu)e.preventDefault();
  if(e.code==='Escape'){if(!$('tactical-map').hidden){$('tactical-map').hidden=true;return;}if(!$('help').hidden){$('help').hidden=true;return;}if(match?.state==='active')pause();else if(match?.state==='paused'&&!inMenu)resume();return;}
  if(inMenu||match?.state!=='active')return;
  if(e.code==='KeyM'&&!e.repeat){$('tactical-map').hidden=!$('tactical-map').hidden;return;}
  if(!match.player.alive){if(e.code==='Tab'&&!e.repeat)match.spectatorIndex++;return;}
  keys.add(e.code);if(e.repeat)return;
  if(e.code==='KeyR')match.reload();
  if(e.code==='KeyZ')rightDown=!rightDown;
  const slotKey=e.key||({Digit1:'1',Digit2:'2',Digit3:'3',Numpad1:'1',Numpad2:'2',Numpad3:'3'}[e.code]);if(slotKey==='1')match.player.equip(match.player.primary);if(slotKey==='2')match.player.equip('pistol');if(slotKey==='3'){match.player.equip('knife');rightDown=false;}
  if(['KeyQ','KeyE','KeyX'].includes(e.code)){const slot=e.code.slice(-1).toLowerCase();if(!match.cast(slot,input()))notice(slot==='x'?`終極技能需要 6 點，目前 ${match.ultimatePoints} 點`:'技能尚未就緒、狀態已滿或仍在準備階段',1.5);}
  if(e.code==='KeyB')openShop();
});
document.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('mousedown',e=>{
  if(inMenu||shop.open||match?.state!=='active'||!match.player.alive)return;
  if(!document.pointerLockElement&&typeof canvas.requestPointerLock==='function'&&!match.buyTime)lockPointer();audio.unlock();if(e.button===0){mouseDown=true;match.fire();}if(e.button===2)rightDown=true;
});
document.addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)rightDown=false;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{
  const locked=document.pointerLockElement===canvas;
  if(!locked && e.target!==canvas){mouseLook.reset();return;}
  const delta=mouseLook.sample(e,{active:!shop.open&&!inMenu&&match?.state==='active'&&match.player.alive,locked});
  if(delta)applyMouseLook(match?.player,delta,{sensitivity:match.player.aiming&&match.player.equipped==='sniper'?sensitivity*.35:sensitivity});
});
document.addEventListener('pointerlockchange',()=>{
  mouseLook.reset();
  if(document.pointerLockElement===canvas){
    if(inMenu||shop.open||match?.state!=='active')releasePointer();
  }else if(!shop.open&&match?.state==='active'&&!inMenu)pause();
});
canvas.addEventListener('mouseenter',()=>{if(document.pointerLockElement!==canvas)mouseLook.reset();});
canvas.addEventListener('mouseleave',()=>{if(document.pointerLockElement!==canvas){mouseLook.reset();mouseDown=false;rightDown=false;}});
document.addEventListener('mouseleave',()=>mouseLook.reset());
document.addEventListener('pointerlockerror',pointerLockUnavailable);
window.addEventListener('blur',()=>{clearInput();if(match?.state==='active'&&!inMenu)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&match?.state==='active')pause();});
window.addEventListener('resize',()=>{mouseLook.reset();renderer?.resize();});

function drawMap(g,size,labels=false){
  const scale=size/GRID[0].length;g.clearRect(0,0,size,size);g.fillStyle='#16313f';g.fillRect(0,0,size,size);
  GRID.forEach((row,z)=>[...row].forEach((c,x)=>{g.fillStyle=c==='#'?'#5d7279':'#b4b0a0';g.fillRect(x*scale,z*scale,scale-.35,scale-.35);}));
  const unit=scale/CELL;
  for(const t of TERRACES){
    g.fillStyle='#'+t.color.toString(16).padStart(6,'0');
    g.fillRect(t.x0*unit,t.z0*unit,(t.x1-t.x0)*unit,(t.z1-t.z0)*unit);
    g.strokeStyle='#173746';g.lineWidth=labels?2:1;
    for(const dir of [1,-1])for(const offset of [3,6]){
      const x=(t.x0+t.x1)/2,z=(dir===1?t.z0:t.z1)+dir*offset;
      g.beginPath();g.moveTo((x-1.7)*unit,(z-dir)*unit);g.lineTo(x*unit,(z+dir)*unit);g.lineTo((x+1.7)*unit,(z-dir)*unit);g.stroke();
    }
  }
  for(const c of CRATES){
    g.fillStyle=c.h>1.7?'#243a44':'#71614f';
    g.fillRect((c.x-c.w/2)*unit,(c.z-c.d/2)*unit,c.w*unit,c.d*unit);
  }
  if(labels)for(const zone of ZONES){g.fillStyle=zone.color;g.font='bold 12px sans-serif';g.strokeStyle='#102933';g.lineWidth=3;g.textAlign='center';const x=(zone.x1+zone.x2+1)/2*scale,z=(zone.z1+zone.z2+1)/2*scale;g.strokeText(zone.name,x,z);g.fillText(zone.name,x,z);}g.textAlign='start';
  for(const site of SITES){g.fillStyle=match.objective.site?.id===site.id?'#ff985b':site.id==='A'?'#ffe0a5':'#72ffe4';g.strokeStyle='#1d333b';g.lineWidth=3;g.font=`bold ${labels?20:12}px sans-serif`;g.strokeText(site.id,site.x/CELL*scale-4,site.z/CELL*scale+4);g.fillText(site.id,site.x/CELL*scale-4,site.z/CELL*scale+4);}
  for(const bot of match.bots)if(bot.alive&&(match.mode==='practice'||bot.reveal>0)){g.fillStyle='#ff605b';g.beginPath();g.arc(bot.x/CELL*scale,bot.z/CELL*scale,labels?4:2.5,0,Math.PI*2);g.fill();}
  for(const ally of match.allies)if(ally.alive){g.fillStyle='#42ffd6';g.beginPath();g.arc(ally.x/CELL*scale,ally.z/CELL*scale,labels?4:2.5,0,Math.PI*2);g.fill();}
  const p=match.viewActor;g.save();g.translate(p.x/CELL*scale,p.z/CELL*scale);g.rotate(-p.yaw);g.fillStyle='#dbfff0';g.strokeStyle='#123941';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-6);g.lineTo(4,4);g.lineTo(0,2);g.lineTo(-4,4);g.closePath();g.fill();g.stroke();g.restore();
}
function updateRadar(){drawMap(radar,190);$('radar-mode').textContent=zoneAt(match.viewActor.x,match.viewActor.z);if(!$('tactical-map').hidden)drawMap($('tactical-canvas').getContext('2d'),560,true);}

function updateHud(now){
  const p=match.player,w=p.weapon;
  $('scope').hidden=shop.open||!p.alive||!p.aiming||p.equipped!=='sniper'||match.state!=='active';
  $('health').textContent=Math.ceil(p.health);$('health').style.color=p.health<30?'var(--coral)':'';$('armor').textContent=Math.ceil(p.armor);
  $('ammo').textContent=w.definition.melee?'近戰':w.ammo;$('ammo').style.fontSize=w.definition.melee?'26px':'';$('ammo-detail').hidden=!!w.definition.melee;$('ammo').style.color=!w.definition.melee&&w.ammo<=Math.floor(w.definition.magazine*.2)?'var(--coral)':'';$('reserve').textContent=w.reserve;
  if($('weapon-name').dataset.weapon!==p.equipped){$('weapon-name').dataset.weapon=p.equipped;$('weapon-name').replaceChildren(document.createTextNode(w.definition.name+' '));const small=document.createElement('small');small.textContent=w.definition.label;$('weapon-name').append(small);}
  $('player-score').textContent=match.playerScore;$('enemy-score').textContent=match.enemyScore;$('round-label').textContent=match.mode==='practice'?'FREE PRACTICE':`ROUND ${String(match.round).padStart(2,'0')}`;
  const spike=match.mode==='spike',o=match.objective;
  const seconds=Math.ceil(match.buyTime>0?match.buyTime:spike&&o.planted?o.time:match.time);
  $('timer').textContent=match.mode==='practice'?'∞':`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  $('timer').style.color=o.planted?'var(--coral)':'';
  $('mode-label').textContent=spike?`${match.side==='attack'?'進攻方':'防守方'} · 先贏七回合`:match.mode==='practice'?'靶機會自動重生':'先贏三回合';
  $('enemy-count').textContent=match.mode==='practice'?`已擊倒 ${match.totalKills}`:`我方 ${match.alliesLeft} : 敵方 ${match.enemiesLeft}`;
  $('spectator-banner').hidden=match.player.alive;$('spectator-banner').textContent=`觀戰 ${match.viewActor.name||'隊友'} · Tab 切換視角`;
  $('crosshair').hidden=!match.player.alive;
  if($('squad-panel').dataset.round!==String(match.round)||$('squad-panel').dataset.session!==String(match)){ $('squad-panel').replaceChildren();for(const actor of [match.player,...match.allies,...match.bots]){const cell=document.createElement('span');cell.id='roster-'+actor.id;cell.className=actor.team;cell.textContent=actor===match.player?'YOU':actor.agent.name;$('squad-panel').append(cell);}$('squad-panel').dataset.round=String(match.round);$('squad-panel').dataset.session=String(match); }
  for(const actor of match.actors){const cell=$('roster-'+actor.id);if(cell){cell.classList.toggle('eliminated',!actor.alive);cell.title=(actor.name||actor.agent.name)+(actor.alive?' 存活':' 已淘汰');}}
  $('agent-label').textContent=`${match.agent.name} / ${match.agent.role}`;
  for(const slot of ['q','e','x']){
    const skill=match.agent.skills[slot],cooldown=slot==='e'&&skill.kind==='dash'?Math.max(match.skillCooldowns.e,p.dashCooldown):match.skillCooldowns[slot];
    $(`skill-${slot}-name`).textContent=skill.name;
    $(`skill-${slot}-status`).textContent=slot==='x'?(match.mode==='practice'?'靶場無限使用':`${match.ultimatePoints} / ${skill.cost} 點`):cooldown>0?`${cooldown.toFixed(1)} 秒`:'就緒';
    $(`skill-${slot}`).classList.toggle('unavailable',slot==='x'?(match.ultimatePoints<skill.cost&&match.mode!=='practice'):cooldown>0);
  }
  $('objective-panel').hidden=!spike&&match.buyTime<=0;
  if(spike||match.buyTime>0){
    $('credits').textContent=`裝備點 ${match.credits}`;
    let text=match.buyTime>0?'準備階段 · B 開啟裝備商店':o.planted?`核心已安裝於 ${o.site.id} · ${match.side==='defend'?'靠近核心並按住 F 拆除':'守住核心，阻止拆除'}`:match.side==='attack'?'前往 A／B 區，按住 F 4 秒安裝核心':'守住 A／B 區，阻止敵方安裝核心';
    const allyChannel=o.channels?.find(c=>c.actor!==match.player&&c.actor.team==='blue');if(!o.action&&allyChannel)text=`${allyChannel.actor.name} 正在${allyChannel.kind==='plant'?'安裝':'拆除'}核心`;
    if(o.action)text=`${o.action==='plant'?'正在安裝':'正在拆除'} · ${o.progress.toFixed(1)} / ${o.action==='plant'?4:7} 秒（持續按住 F）`;
    $('objective-text').textContent=text;
    $('objective-fill').style.width=`${o.action?o.progress/(o.action==='plant'?4:7)*100:allyChannel?allyChannel.progress/(allyChannel.kind==='plant'?4:7)*100:0}%`;
  }
  $('buff-status').textContent=match.player.disabled>0?`受到靜滯 · ${match.player.disabled.toFixed(1)} 秒`:match.player.recoilPitch>.015&&match.player.alive?'連射後座增加 · 向下移動滑鼠壓槍':match.buffs.overdrive>0?`超頻中 · ${match.buffs.overdrive.toFixed(1)} 秒`:match.buffs.heal>0?`持續修復 · ${match.buffs.heal.toFixed(1)} 秒`:'';
  $('ability-flash').style.opacity=now<abilityFlashUntil?String((abilityFlashUntil-now)/650*.6):'0';
  $('skill-e').classList.toggle('skill-running',match.buffs.heal>0);$('skill-x').classList.toggle('skill-running',match.buffs.overdrive>0);
  $('crosshair').classList.toggle('shooting',now<shotUntil);$('crosshair').classList.toggle('aiming',p.aiming);
  $('hit-marker').style.opacity=now<hitUntil?'1':'0';$('damage-flash').style.opacity=now<damageUntil?'.8':'0';$('dash-flash').style.opacity=now<dashUntil?'.8':'0';
  $('notice').style.opacity=now<noticeUntil?'1':'0';$('reload-progress').hidden=w.reloadLeft===0;$('reload-progress').querySelector('i').style.width=`${w.definition.reload?(1-w.reloadLeft/w.definition.reload)*100:0}%`;
  updateRadar();
}
function fatal(error){console.error(error);$('loading').hidden=true;$('fatal').hidden=false;$('fatal-message').textContent=error?.message||String(error);clearInput();match?.pause();releasePointer();}
try{
  if(GRID.some(r=>r.length!==GRID[0].length))throw new Error('地圖資料長度不一致');
  renderer=new ArenaRenderer(canvas);
  renderer.render(null,0,true);$('loading').hidden=true;
  function frame(now){
    try{
      const dt=Math.min(.05,(now-lastTime)/1000);lastTime=now;const control=input();
      if(match&&!inMenu){
        if(match.state==='active'){
          const p=match.player;const keySpeed=1.65*dt;
          if(keys.has('ArrowLeft'))p.yaw+=keySpeed;if(keys.has('ArrowRight'))p.yaw-=keySpeed;
          if(keys.has('ArrowUp'))p.pitch=clamp(p.pitch+keySpeed,-1.35,1.35);if(keys.has('ArrowDown'))p.pitch=clamp(p.pitch-keySpeed,-1.35,1.35);
          match.tick(dt,control);
          if(shop.open)shop.tick();
        }
        updateHud(now);
      }
      renderer.render(match,dt,inMenu,control);
      frames++;if(now-fpsTime>600){$('fps').textContent=`${Math.round(frames*1000/(now-fpsTime))} FPS`;frames=0;fpsTime=now;}
      requestAnimationFrame(frame);
    }catch(error){fatal(error);}
  }
  requestAnimationFrame(frame);
  // Diagnostics are intentionally exposed only in explicitly requested test mode.
  if(new URLSearchParams(location.search).has('test')){
    globalThis.__NEON_TEST__={get match(){return match;},get renderer(){return renderer;},start:(mode='practice')=>{chooseMode(mode);newMatch();},pause,resume,menu:toMenu,get input(){return input();}};
  }
}catch(error){fatal(error);}




