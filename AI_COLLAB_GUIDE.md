# 封王決鬥（Fengwang Duel）— 多 AI 協作開發基準指南

> 本資料夾為最新整合基準版（含 137 張卡、觀戰模式、Three.js 3D 發動演出、V2.0 3D 立體決鬥場與程序化攻擊衝擊幀）。
> **所有 AI（Codex / Claude Code / Gemini）後續延伸開發，請一律直接以本資料夾（或 `git pull --rebase origin main`）為基底，切勿拿舊版壓縮包整檔覆蓋 `app.js`、`engine.js`、`index.html`！**

## 1. 專案結構與核心檔案職責

| 檔案 | 職責說明 |
|---|---|
| `engine.js` | 純規則引擎（137 張卡、連鎖、戰鬥、手動選格 `zone`、確定性 PRNG） |
| `cards.js` | 全部 137 張卡資料與定稿文字（`1–122`＋12 月新增 `123–137`，`137` 為班次表衍生物） |
| `ai.js` | 三階電腦 AI（`easy`／`normal`／`hard`）、戰鬥求解器、老機台與 12 月牌組 |
| `deck.js` | 牌組管理、`FW4-` 牌組碼編解碼（相容舊版 `FW`／`FW2`／`FW3`）、「12月新增牌組」分類 |
| `replay.js` | 對戰回放錄製與觀戰串流重播（`createSyncStream`、`runStreamDuel`） |
| `cloud.js` | Supabase 登入、排行榜、對戰紀錄（含雙方牌組）、公開房間與觀戰 Broadcast/Presence |
| `app.js` | 主 UI、對戰流程、演出排程、觀戰模式（10 秒延遲、不寫戰績）、`Field3D` 與 `Cinematic` 接點 |
| `field.js` / `field.css` | **V2.0 Three.js 3D 立體決鬥場**（支援 12 套主題、對手半場外觀、11 套卡套、3D 卡片與牌堆、攻宣／交鋒鏡頭縮放、`3D 精緻／3D 省電／經典` 切換與 WebGL 失敗自動回退） |
| `cinematic.js` / `cinematic.css` / `profiles.js` | Three.js 3D 卡牌發動演出（覆蓋全部 137 張卡，直接取代舊版發動展示；保留原版「出勤／反轉」演出，並以 `RECENT_3D` 防重複播放） |
| `duelfx.js` / `duelfx.css` / `fxcanvas.js` | 攻擊衝擊幀（`.imp-post`／`.imp-spikes`／`.imp-x`）、召喚門、鎖鏈、00GameDevs 程序化 Canvas 動效 |
| `theme.js` / `theme.css` | 12 套場景主題、11 套卡套與對手半場外觀切換 |
| `gallery.js` / `preview.html` | 卡片圖鑑與 3D 演出預覽頁 |
| `index.html` / `style.css` | 主入口 HTML 與基礎樣式（部署版不載入 `local-*.js` 超大內嵌檔） |
| `sw.js` / `tools/build_sw.py` | PWA Service Worker 快取清單（推送前必重建） |
| `tools/test_engine.js` | 引擎回歸測試（目前 25 項，推送前必全數通過） |

## 2. 上線前必做檢查清單

1. **同步最新基底**：`git pull --rebase origin main`
2. **語法檢查**：`node --check app.js`、`node --check field.js`、`node --check engine.js`（及所有修改的 JS）
3. **執行回歸測試**：`node tools/test_engine.js`（須全部 PASS）
4. **更新快取版本**：修改 JS/CSS 時更新 `index.html` 的 `?v=` 參數，並執行 `python3 tools/build_sw.py`（若環境無 Python，需同步更新 `sw.js` 的 `FILES` MD5 清單）
5. **禁止提交**：請勿將離線專用的 `local-art.js`、`local-audio.js`、`local-field.js`（數十 MB）提交至 GitHub Pages 倉庫。
