# 霓虹突襲 Neon Breach

**AOOP 物件導向程式設計期末專題｜第 15 組**

一名玩家與四名 AI 隊友對抗五名 AI 敵人。攻方在 A 或 B 點安裝核心，守方有 45 秒拆除。另有戰術對抗和自由靶場。這是單機遊戲，所有角色都在本機模擬。

![自由靶場中的三種特務與武器介面](docs/operators-range.jpg)

## A 包六週工作規劃

這次將既有程式依工作主題分成六批匯入，表中的週次是規劃順序。Git 紀錄保留實際提交日期。

| 週次 | 工作範圍 | 驗收重點 |
| --- | --- | --- |
| 1 | 專題範圍與模組分工 | 確認 A、B、C 的檔案邊界與相依關係 |
| 2 | 本機伺服器與啟動設定 | 確認能在本機啟動，健康檢查有回應 |
| 3 | 玩家、AI 角色與特務 | 核對 Bot 繼承 Player，角色各自保有狀態 |
| 4 | 對戰管理 | 驗證回合初始化、攻守切換與核心倒數 |
| 5 | 3D 渲染與技能特效 | 確認場景和技能正確顯示，保留套件授權 |
| 6 | 操作介面與整合驗收 | 合併三包後執行測試，核對簡報與程式位置 |

**執行前請先確認三包已合併。** A 包需搭配 B 包的 `src/main.js`、武器與射擊模組，以及 C 包的地圖、AI、測試和離線建置工具。下列操作適用於完整專案。

## 執行方式

使用支援 WebGL 2 的桌面版 Chrome 或 Edge。開啟原始碼版需要 Node.js 20 以上，專案已附 Three.js，不需安裝其他套件。

1. 下載並完整解壓專案，進入包含 `package.json` 的資料夾。
2. Windows 可雙擊 `Start.cmd`。其他系統或使用終端機時，執行 `node server.mjs`。
3. 開啟終端機顯示的本機網址，預設為 `http://127.0.0.1:8787`。遊玩期間保留視窗，結束時按 Ctrl+C。

也可執行 `node build-offline.mjs`，將程式、樣式與 Three.js 合併為 `dist/NeonBreach.html`。可將該檔複製到其他電腦，直接用瀏覽器開啟。原始碼中的 `index.html` 需要本機伺服器。

## 報告分工與程式導讀

下表列出報告與模組整合分工。既有程式由全組共同整理，提交者負責該批檔案的匯入與檢查。詳見[模組清單](docs/MODULES.md)。

| 組員 | 頁次 | 報告主題 | 對應程式 |
| --- | --- | --- | --- |
| 張家綸 | 1–5 | 系統架構、類別與物件、角色繼承 | [Player、Bot](src/actors.js#L6)、[Match](src/engine.js#L15)、[3D 渲染](src/renderer.js#L12) |
| 楊翔宇 | 6–10 | 武器組合與封裝、主迴圈、命中與傷害判定 | [Weapon](src/weapons.js#L11)、[Match.fire](src/engine.js#L70)、[frame](src/main.js#L218) |
| 胡帝凡 | 11–15 | 武器擴充、BFS、AI 行為、除錯與測試 | [武器設定](src/weapons.js#L1)、[尋路](src/map.js#L141)、[AI 決策](src/bot-ai.js#L36)、[測試](tests/) |

[逐頁程式位置與驗證方法](docs/REPORT.md) · [完整操作說明](操作說明.txt) · [第三方元件授權](THIRD_PARTY_NOTICES.md)

## 系統架構

```mermaid
classDiagram
    Player <|-- Bot
    Player "1" *-- "1..*" Weapon : 持有
    Match "1" --> "1" Player : 玩家
    Match "1" --> "*" Bot : 管理隊友與對手
    ArenaRenderer ..> Match : 讀取對戰狀態
    class Match {
        beginRound()
        tick(dt, input)
        fire()
        dealDamage()
    }
    class Player {
        health
        armor
        equip(id)
        damage(amount)
    }
    class Bot {
        path
        memory
    }
    class Weapon {
        ammo
        cooldown
        fire()
        reload()
    }
```

主迴圈讀取鍵盤與滑鼠輸入，呼叫 `Match.tick()` 更新對戰，再由 `ArenaRenderer` 繪製畫面。以一次射擊為例，`Match.fire()` 先請 `Weapon.fire()` 檢查彈藥與冷卻，再比較掩體與角色的命中距離。確認命中敵方後，`Match.dealDamage()` 呼叫角色的 `damage()` 扣除護甲與生命值。

## 三個可以重現的示範

1. **物件組合**：進自由靶場，步槍點射一發，按 2 再按 1。切回步槍時彈匣仍為 24 發。
2. **路徑搜尋**：按 M 打開[戰術地圖](docs/city-map.jpg)。AI 從起點以佇列向四周搜尋，避開不可通行的格子。同樣步數成本下，第一次抵達目標可得到最少步數的路徑。
3. **武器設定**：按 B 打開[商店](docs/armory.jpg)，比較衝鋒槍和狙擊槍的彈量與射速。兩者共用射擊與換彈方法。

## 自動化測試

在專案根目錄執行 `npm test`，或在 Windows 雙擊 `Test.cmd`。測試以 Node.js 內建的測試工具執行，涵蓋射擊冷卻、換彈、技能、地圖、近戰、滑鼠視角、完整回合與本機伺服器。三包合併後共 104 項測試。

## AI 工具使用

開發過程大量使用 ChatGPT 與 Codex 協助架構設計、產生程式碼、撰寫測試與除錯。開發需求來自玩法規劃和試玩回饋，例如大角度轉身時視角偏移、開鏡遮住目標，以及武器切換時的彈藥狀態。
