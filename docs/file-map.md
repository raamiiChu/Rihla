# 檔案地圖

目錄到用途的速查，只列到目錄層級，**以實際目錄為準**。

## 建置與素材

| 路徑 | 用途 |
|---|---|
| `scripts/` | 建置腳本（`build-glyphs.ts` 產生書法輪廓；`build-globe.ts` 產生點陣地球的陸地點） |
| `scripts/lib/` | 建置腳本共用的純函式：阿拉伯文處理、排版、輪廓聯集、SVG 讀取（皆有測試） |
| `scripts/lab/` | 練習單元用的一次性腳本 |
| `assets/fonts/` | 建置腳本用的阿拉伯文字型與 OFL 授權檔 |
| `assets/calligraphy/` | Figma 手動排版匯出的書法 SVG |

## 資料

| 路徑 | 用途 |
|---|---|
| `src/data/` | 單一來源的資料：時間軸（`timeline.ts`）、站點（`stops.ts`）、路線（`route.ts`）、鏡頭軌道（`rail.ts`）、形狀（`shapes.ts`）、線與 Bloom 設定（`line.ts`、`effects.ts`） |
| `src/data/glyphs/` | 建置產生的書法輪廓 JSON |
| `messages/` | 文案（`en-GB.json`、`zh-TW.json`） |

## 純函式（`src/lib/`）

| 路徑 | 用途 |
|---|---|
| `camera/` | 進度 → 鏡頭狀態、軌道查找表、依視窗比例構圖、減少動態效果的鏡頭（`reduced.ts`） |
| `morph/` | 形變流程：重新取樣、置中縮放、起點對齊、進場線 |
| `shapes/` | 數學曲線與星形多邊形 |
| `line/` | 可見的線：調暗、混合、路徑、擺放、分段 |
| `timeline/` | 時間軸換算：停留段、落點、跳轉、導覽填色、減少動態效果的區間與停留段（`reduced.ts`） |
| `globe/` | 經緯度、大圓弧、地球朝向、點散開（`scatter.ts`） |
| `scroll/` | Lenis 驅動來源與交接（`driver.ts`） |

## 應用程式

| 路徑 | 用途 |
|---|---|
| `src/app/` | 路由與頁面；`_components/` 為首頁元件（`Scene/` 放 Canvas 內的 3D 元件；`ReducedFade` 是減少動態效果時蓋住場景的遮罩），`_utils/` 為首頁的非元件工具（`stationStyle.ts`、`glowTexture.ts`） |
| `src/app/lab/` | 練習場，依單元編號分頁 |
| `src/hooks/` | 共用 hook：`usePrefersReducedMotion`（即時偵測減少動態效果）、`useLineTransition`（依設定選完整版或簡化版的線轉場） |
| `src/components/` | 跨頁面元件：`SmoothScroll`、`ScrollDriverHandoff`、`LocaleSwitcher`、`ui/`（shadcn） |
| `src/stores/` | zustand store（捲動狀態） |
| `src/i18n/` | 語言清單、偵測、請求設定、Server Action |
