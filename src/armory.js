import {WEAPONS} from './engine.js';

const stock=['rifle','smg','marksman','lmg','sniper','armor'];
// Side profiles share the receiver outline with different stocks, magazines and optics.
const shapes={
  rifle:'M15 28H55L62 23H132V26H165V34H102L110 53L97 56L88 36H74L68 53H57L62 35H48L24 43H15Z M76 22V14H95V22Z M165 28H197V32H165Z',
  smg:'M44 24H61V28H78V21H152V25H172V33H136V45H127V34H104L113 56H100L92 35H83L78 51H69L73 34H51V41H44Z M94 19V12H112V19Z',
  marksman:'M11 28H52L61 22H134V32H102V45H88V34H73L62 49H52L56 33L18 44H11Z M68 19V13H112V19Z M134 25H194V27H209V32H194V30H134Z',
  lmg:'M14 23H61L70 17H115V21H162V32H125V53H83V34H73L65 51H54L58 33H43L21 42H14Z M162 24H197V30H162Z M145 31L163 55H158L140 33Z M141 31L133 55H128L136 31Z',
  sniper:'M3 25H40L53 21H128V25H197V22H217V31H197V29H130L112 34H91V46H79V33H62L52 49H43L45 32L17 40H3Z M44 6H56V9H96L105 5H119V18H105L96 15H87V22H78V15H63V22H57V16H44Z',
  armor:'M91 6L102 3Q110 17 118 3L129 6L127 19L136 27L130 52L110 57L90 52L84 27L93 19Z M96 23V27H124V23Z M96 31V35H124V31Z M96 39V43H124V39Z'
};
const el=id=>document.getElementById(id);
export class Armory {
  constructor(onClose){
    this.close=onClose;
    el('deploy').onclick=()=>this.close(true);
    this.cards=stock.map((id,i)=>{
      const w=WEAPONS[id],button=document.createElement('button');
      button.innerHTML='<div class="item-top"><b><kbd>'+(i+1)+'</kbd>'+(w?.label??'重型護甲')+'</b><em></em></div>'+
        '<svg viewBox="0 0 220 60" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+shapes[id]+'"/></svg>'+
        '<div class="item-stats"><b>'+(w?.name??'SHIELD')+'</b><span>'+(w?(w.automatic?'全自動':'半自動')+' · '+w.magazine+' 發 · '+w.damage+' 傷害':'升至 75 護甲')+'</span></div>';
      button.onclick=()=>this.purchase(id);
      el('stock').append(button);return button;
    });
  }
  get open(){return !el('armory').hidden;}
  show(match){
    this.match=match;el('armory').hidden=false;
    el('receipt').textContent=match.mode==='practice'?'自由靶場可免費更換武器':'主武器每回合重置，換購只收或退還價差';
    el('deploy').textContent=match.mode==='practice'?'返回靶場　↗':'立即開戰　↗';
    this.refresh();this.tick();
  }
  tick(){
    const m=this.match;
    if(!m.shopping){this.close(false);return;}
    el('shop-time').textContent=m.mode==='practice'?'∞':'0:'+String(Math.ceil(m.buyTime)).padStart(2,'0');
  }
  refresh(){
    const m=this.match,free=m.mode==='practice';
    el('balance').textContent=free?'∞':m.credits.toLocaleString('en-US');
    this.cards.forEach((card,i)=>{
      const id=stock[i],owned=id==='armor'?m.player.armor>=75:m.player.primary===id;
      const cost=m.cost(id);
      card.disabled=owned||cost>m.credits;
      card.classList.toggle('owned',owned);
      card.querySelector('em').textContent=owned?'已裝備':free?'免費':cost<0?'退 '+(-cost):cost===0?'免費':cost+' 點';
    });
  }
  purchase(id){
    if(!id)return;
    const m=this.match;
    if(m.buy(id)){
      this.refresh();
      el('receipt').textContent=id==='armor'?'重型護甲已裝備':WEAPONS[id].name+'　'+({sniper:'右鍵開鏡，站穩再射擊',smg:'近距離快速連射',marksman:'單發點射，中距離精準瞄準',lmg:'持續壓制，留意換彈時間',rifle:'標準配備，適合中距離'})[id];
    }else if(m.cost(id)>m.credits)el('receipt').textContent='裝備點不足';
  }
  key(code){
    if(code==='KeyB'||code==='Escape')this.close(false);
    else if(code==='Enter'||code==='NumpadEnter')this.close(true);
    else if(/^(Digit|Numpad)[1-6]$/.test(code))this.purchase(stock[Number(code.at(-1))-1]);
  }
}
