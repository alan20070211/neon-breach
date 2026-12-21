export const AGENTS = Object.freeze({
  volt:{id:'volt',name:'疾電',role:'突擊',color:0x58e3c1,description:'快速突破，掃描轉角，超頻連續交火。',skills:{q:{name:'脈衝偵察',kind:'scan',cooldown:22,description:'揭露 24 公尺內敵人 5 秒'},e:{name:'瞬步',kind:'dash',cooldown:8,description:'沿移動方向快速位移'},x:{name:'超頻',kind:'overdrive',cost:6,description:'10 秒加速、提升射速並持續偵察'}}},
  mist:{id:'mist',name:'暮霧',role:'控場',color:0xa996ff,description:'煙幕切斷視線，緩速封路，修復維持戰線。',skills:{q:{name:'暮色煙幕',kind:'smoke',cooldown:20,description:'前方投放 10 秒煙幕，遮蔽雙方視線，子彈可穿透'},e:{name:'修復協定',kind:'heal',cooldown:25,description:'5 秒回復 40 生命，最高 100'},x:{name:'靜滯領域',kind:'stasis',cost:6,description:'周圍 20 公尺敵人減速並停止射擊 7 秒'}}},
  ember:{id:'ember',name:'燼火',role:'突破',color:0xffa45c,description:'灼燒迫使敵人移位，護盾支援正面攻堅。',skills:{q:{name:'熔火震擊',kind:'blast',cooldown:18,description:'前方爆破，對半徑 5 公尺且可見敵人造成 65 傷害'},e:{name:'熱能護盾',kind:'shield',cooldown:24,description:'回復 35 護甲，最高 75'},x:{name:'烈焰封鎖',kind:'firezone',cost:6,description:'前方建立 10 秒灼燒區，每秒 35 傷害'}}}
});
export { SITES } from './map.js';
export function getAgent(id){return AGENTS[id]||AGENTS.volt;}
