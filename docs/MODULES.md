# 第 15 組｜模組整合清單

此表記錄現有專案的分包與驗收範圍。部分程式跨組呼叫，完整執行需要三份檔案。

## A　張家綸｜對戰架構、角色繼承、特務與畫面渲染

核對 Player、Bot、Match 的關係，測試回合初始化與角色生成。

- [.gitignore](../.gitignore)
- [README.md](../README.md)
- [Start.cmd](../Start.cmd)
- [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)
- [agents.html](../agents.html)
- [docs/REPORT.md](../docs/REPORT.md)
- [docs/operators-range.jpg](../docs/operators-range.jpg)
- [index.html](../index.html)
- [package.json](../package.json)
- [server.mjs](../server.mjs)
- [src/actors.js](../src/actors.js)
- [src/agents.js](../src/agents.js)
- [src/engine.js](../src/engine.js)
- [src/renderer.js](../src/renderer.js)
- [src/skill-effects.js](../src/skill-effects.js)
- [style.css](../style.css)
- [vendor/THREE-LICENSE.txt](../vendor/THREE-LICENSE.txt)
- [vendor/three.module.js](../vendor/three.module.js)
- [docs/MODULES.md](../docs/MODULES.md)

## B　楊翔宇｜武器、射擊判定、商店與輸入主迴圈

在靶場切換步槍及手槍，檢查彈藥保留，核對護甲吸收公式。

- [docs/armory.jpg](../docs/armory.jpg)
- [src/armory.js](../src/armory.js)
- [src/audio.js](../src/audio.js)
- [src/combat.js](../src/combat.js)
- [src/geometry.js](../src/geometry.js)
- [src/main.js](../src/main.js)
- [src/models.js](../src/models.js)
- [src/weapons.js](../src/weapons.js)
- [操作說明.txt](../操作說明.txt)

## C　胡帝凡｜AI、地圖、移動、除錯與自動測試

執行完整測試和離線建置，檢查路徑搜尋、視角與 AI 行為。

- [Test.cmd](../Test.cmd)
- [build-offline.mjs](../build-offline.mjs)
- [demo.mjs](../demo.mjs)
- [docs/city-map.jpg](../docs/city-map.jpg)
- [src/bot-ai.js](../src/bot-ai.js)
- [src/city.js](../src/city.js)
- [src/facility.js](../src/facility.js)
- [src/map.js](../src/map.js)
- [src/mouse-look.js](../src/mouse-look.js)
- [src/movement.js](../src/movement.js)
- [tests/engine.test.mjs](../tests/engine.test.mjs)
- [tests/knife.test.mjs](../tests/knife.test.mjs)
- [tests/map.test.mjs](../tests/map.test.mjs)
- [tests/mouse-look.test.mjs](../tests/mouse-look.test.mjs)
- [tests/mouse-tracker.test.mjs](../tests/mouse-tracker.test.mjs)
- [tests/server.test.mjs](../tests/server.test.mjs)
- [tests/tactical.test.mjs](../tests/tactical.test.mjs)
- [tests/teams.test.mjs](../tests/teams.test.mjs)
