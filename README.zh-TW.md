# Rihla

繁體中文 | [English](README.md)

以伊本‧巴圖塔的旅程為主題、一條線貫穿全程的捲動式 3D 互動網頁。

狀態：練習專案，已完成

## 線上展示

[Rihla（Vercel）](https://rihla-ibn-battuta.vercel.app/)

## 畫面

![第一站丹吉爾：點陣地球上的丹吉爾亮著光點，左側是該站文案，底部是站點列](docs/images/tangier.png)

旅程從點陣地球開始，鏡頭鎖定 1325 年的丹吉爾。

![撒馬爾罕：線條收攏成發光的八角伊斯蘭幾何星紋](docs/images/samarkand.png)

每一站線條都會收攏成一個形狀，撒馬爾罕是八角星紋。

![終章非斯：完整路線以金色亮在地球上，下方是《Rihla》的阿拉伯文原典全名](docs/images/finale.png)

鏡頭拉遠回到地球，整條路線點亮。

## 功能

- 從點陣地球上的丹吉爾出發，捲動後鏡頭沿發光線條依序經過八個站點，最後回到地球，線條收成《Rihla》的阿拉伯書法標題
- 每站線條收攏成一個形狀，再散開繼續前進
- 在各站的停留段顯示當站的文案與阿拉伯文原文引言
- 以 SKIP 按鈕跳到下一站，或用底部站點列直接跳到任一站
- 支援英式英文（`en-GB`）、繁體中文（`zh-TW`）與阿拉伯文（`ar`，由右至左），可即時切換
- 支援系統的「減少動態效果」設定

## 我負責的部分

- [設計稿](docs/design-draft.html)（HTML 原始檔，用瀏覽器開啟）由 Claude artifact 產出；開發、設計與資料考證都是我與 AI 協作完成
- 這是練習專案，以「教練模式」進行：我先自己寫，Claude 負責說明原理、給提示與檢查程式碼（見 `CLAUDE.md` 的「協作方式」）

## 使用技術

- Next.js 16（App Router）、React 19、TypeScript 5
- three、React Three Fiber 9、drei 10、`@react-three/postprocessing`（Bloom）
- Lenis 1（平滑捲動）、zustand 5（捲動狀態）、Motion 14（DOM 動畫）
- Tailwind CSS 4、shadcn/ui
- next-intl 4
- Vitest 5、Biome 2
- fontkit、world-atlas、d3-geo（只在建置腳本中使用）

## 為什麼這樣做

- 一條線貫穿：地球上的路線、旅行路徑、各站形狀與點雲，是同一條固定點數的線在形變，不在地球與抽象空間之間做場景硬切換
- 捲動狀態不走 React 訂閱：`progress` 只用 `useScrollStore.getState()` 讀取，需要每幀跟著變的 DOM 以 `subscribe` 搭配 ref 直接寫入 style，不經過 React re-render
- 時間軸單一資料來源：鏡頭、站點切換、導覽與形變節奏都從 `src/data/timeline.ts` 讀取各站的 progress 區間，不在其他模組另寫一份數字
- 建置時算好點陣地球與書法輪廓：`pnpm build:data` 產出 JSON 並 commit 進 repo，前端不做點是否落在陸地的判斷，也不在執行時排版阿拉伯文
- 更細的設計模式整理在練習場的 `/lab/patterns` 頁面，只能在本機執行 `pnpm dev` 後開啟，部署到正式網址時不會開放

## 專案文件

以下文件以中文撰寫，記錄這個專案的規則、練習過程與設計取捨：

- [`CLAUDE.md`](CLAUDE.md)：架構規則與協作方式，也是 Claude Code 讀取的專案指令
- [`LEARNING.md`](LEARNING.md)：練習課綱，依單元整理原理、練習與驗收標準
- [`docs/`](docs)：規則的理由（`rule-reasons.md`）、開發階段（`roadmap.md`）、參考網站與檔案速查
- [`.claude/rules/`](.claude/rules)：依檔案路徑載入的詳細規則，包含站點與文案的查證紀錄

## 安裝與執行

### 環境需求

- Node.js 22（`@types/node` 為 22 版；專案沒有 `.nvmrc` 或 `engines` 欄位）
- pnpm 10（`package.json` 的 `packageManager` 為 pnpm 10.28.0）

### 安裝步驟

```bash
git clone https://github.com/raamiiChu/Rihla.git
cd Rihla
pnpm install
pnpm dev
```

打開 http://localhost:3000 ，看到點陣地球與標題就成功了。

### 執行測試

```bash
pnpm test
```

### 重新產生建置資料

點陣地球與書法輪廓的 JSON 已經在 repo 中，只有調整建置腳本時才需要重跑：

```bash
pnpm build:data
```

## 資料夾結構

```text
src/app/          頁面、版面與首頁的 DOM 與 3D 場景元件
src/app/lab/      練習場，依單元整理的練習與參考頁（只能在本機執行 `pnpm dev` 後開啟）
src/components/   跨頁共用元件（語言切換、平滑捲動、shadcn/ui）
src/data/         站點、路線、時間軸等資料
src/lib/          純函式：鏡頭、時間軸、線的形變、地球與形狀
src/stores/       捲動狀態（zustand）
src/hooks/        自訂 hooks
src/i18n/         語言偵測與 next-intl 設定
messages/         en-GB、zh-TW 與 ar 的文案
scripts/          建置資料與練習用腳本
assets/           建置腳本使用的字型與書法測試檔
```

## 作者與聯絡

[raamiiChu](https://github.com/raamiiChu)

## 授權

MIT，詳見 [LICENSE](LICENSE)。

阿拉伯文書法輪廓由 [Amiri](https://github.com/aliftype/amiri) 字型排版計算而來；練習單元 01 另以 [Noto Naskh Arabic](https://github.com/notofonts/arabic) 做比較。兩者皆為 SIL Open Font License 1.1，授權檔與字型檔一起放在 `assets/fonts/`。
