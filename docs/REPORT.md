# 第 15 組｜簡報與原始碼對照

在專案根目錄執行 `node demo.mjs`，可直接檢查簡報中的彈藥、切槍、護甲和冷卻範例。以下行號以本次整理版本為準，後續如有異動可用方法名稱搜尋。

## 張家綸｜第 1–5 頁

| 頁碼 | 主題 | 導讀 |
| --- | --- | --- |
| 1 | 專題入口 | [main.js](../src/main.js#L1) 引入遊戲規則、輸入控制和畫面渲染。 |
| 2 | 五對五 | [Match.beginRound](../src/engine.js#L35) 建立玩家、隊友和敵人。[tickObjective](../src/engine.js#L136) 更新核心計時。 |
| 3 | 類別分工 | [Match](../src/engine.js#L15) 管理整場對戰，[ArenaRenderer](../src/renderer.js#L12) 負責 3D 畫面。 |
| 4 | 類別與實例 | [Weapon](../src/weapons.js#L11) 依設定建立武器。同種步槍的兩個實例各自保存 ammo。 |
| 5 | 繼承 | [Bot extends Player](../src/actors.js#L15) 透過 super() 初始化共同狀態，並加入 path 和 memory。 |

## 楊翔宇｜第 6–10 頁

| 頁碼 | 主題 | 導讀 |
| --- | --- | --- |
| 6 | 組合 | [Player.weapon](../src/actors.js#L9) 依 equipped 取回武器，切換時沿用原物件。 |
| 7 | 封裝 | [Weapon.fire](../src/weapons.js#L14) 集中檢查彈藥、冷卻與換彈。這是方法層級的封裝，欄位仍可公開存取。 |
| 8 | 主迴圈 | [frame](../src/main.js#L218) 用經過的時間更新遊戲狀態，再交給渲染器。 |
| 9 | 物件協作 | [Match.fire](../src/engine.js#L70) 委派給 [combat.fire](../src/combat.js#L11) 比較掩體和角色距離，命中敵人後交給 [dealDamage](../src/combat.js#L38)。 |
| 10 | 邊界條件 | [Player.damage](../src/actors.js#L12) 呼叫 [applyDamage](../src/combat.js#L3)，取現有護甲與傷害六成中較小的值。受到 30 點傷害時，50 點護甲可吸收 18 點，5 點護甲只能吸收 5 點。 |

## 胡帝凡｜第 11–15 頁

| 頁碼 | 主題 | 導讀 |
| --- | --- | --- |
| 11 | 擴充性 | [WEAPONS](../src/weapons.js#L1) 定義彈量與射速。[slash](../src/combat.js#L32) 另行處理近戰範圍。 |
| 12 | 單元測試 | [手槍冷卻測試](../tests/engine.test.mjs#L10) 驗證連續開槍會失敗，推進 0.3 秒後能再次射擊。 |
| 13 | BFS 尋路 | [findPath](../src/map.js#L141) 用 queue 依序走訪相鄰格，以 previous 回推路線。[tickBots](../src/bot-ai.js#L36) 使用路徑。 |
| 14 | 除錯 | [applyMouseLook](../src/mouse-look.js#L7) 轉換滑鼠位移並限制垂直角度。[滑鼠測試](../tests/mouse-look.test.mjs) 檢查轉向。 |
| 15 | 整合測試 | [五對五模擬](../tests/teams.test.mjs#L27) 檢查對戰能否結束、雙方能否施放技能，以及玩家倒下後隊友能否安裝核心。 |
