export class GameAudio {
  constructor(){this.context=null;this.muted=false;this.volume=.22;}
  unlock(){if(!this.context){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(Audio)this.context=new Audio();}this.context?.resume().catch(()=>{});}
  tone(frequency,duration,type='sine',gain=.2){
    if(!this.context||this.muted)return;const c=this.context,osc=c.createOscillator(),v=c.createGain();osc.type=type;osc.frequency.setValueAtTime(frequency,c.currentTime);osc.frequency.exponentialRampToValueAtTime(Math.max(30,frequency*.35),c.currentTime+duration);v.gain.setValueAtTime(gain*this.volume,c.currentTime);v.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);osc.connect(v);v.connect(c.destination);osc.start();osc.stop(c.currentTime+duration);
  }
  event(e){if(e.type==='ability'){const f={scan:960,heal:740,shield:420,overdrive:620,stasis:330,blast:90,firezone:125,smoke:180}[e.kind];if(f){this.tone(f,.32,e.kind==='blast'||e.kind==='firezone'?'sawtooth':'sine',.16);this.tone(f*1.5,.48,'sine',.06);}}else if(e.type==='melee')this.tone(420,.12,'triangle',.18);else if(e.type==='shot')this.tone(({rifle:130,sniper:82,smg:235,lmg:102,marksman:154})[e.weapon]??200,({sniper:.42,smg:.059,lmg:.13,marksman:.18})[e.weapon]??.085,'sawtooth',.38);else if(e.type==='hit')this.tone(e.headshot?1400:880,.06,'triangle',.3);else if(e.type==='kill')this.tone(1100,.18,'sine',.4);else if(e.type==='damage')this.tone(70,.14,'triangle',.3);else if(e.type==='reload')this.tone(360,.12,'square',.07);else if(e.type==='dash')this.tone(550,.24,'sawtooth',.18);else if(e.type==='enemy-shot')this.tone(105,.06,'sawtooth',.07);else if(e.type==='ally-shot')this.tone(145,.05,'sawtooth',.045);}
}

