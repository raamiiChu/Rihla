# 紅線背後的完整理由

想知道 CLAUDE.md 某條規則的原因，或要調整規則時讀這份。規則的簡短版在 CLAUDE.md 對應章節；改規則時兩邊一起改，細節以這份為準。

## 多語系：不開啟 cacheComponents

- **不開啟 `cacheComponents`**（`next.config.ts` 中不設定 `cacheComponents` 與 `partialPrefetching`）。在 Cache Components 模式下，`cookies()` 必須在 `<Suspense>` 內讀取，但根 layout 的 `<html lang>` 依 cookie 決定，而 `<html>` 無法包進 `<Suspense>`；不使用語言路由時，語言無法在建置時決定，靜態外殼也就沒有內容可放。另一個考量是 Cache Components 以 React `<Activity>` 保留離開過的路由，可能讓 R3F 的 Canvas 與 WebGL context 留在背景，增加不確定性。若日後想練習 `"use cache"`，另開實驗分支，以根 layout 宣告 `export const instant = false` 的方式嘗試。

## DOM 動畫：逐行淡入

- **逐行淡入**：「行」指文案裡自己斷好的句子，不偵測畫面上的實際折行。翻譯檔中每段文案寫成**物件加固定 key**（例如 `{ "l1": "...", "l2": "..." }`），元件中逐一呼叫 `t.rich()`，搭配 `variants` 與父元素 transition 的 `delayChildren: stagger(interval)` 依序進場。不使用 `staggerChildren`：Motion 14 已標為 deprecated，且父元素保留、子元素換新時（換站），新掛載的子元素只讀 `delayChildren`，不會依序進場（見 lab 單元 06）。**不可用 `t.raw()` 取陣列顯示**：它不解析 rich text，含 `<i lang="en">` 的句子會直接顯示標籤文字。key 清單以 `Object.keys(useMessages().home.stops[id].lines)` 取得：next-intl 4.15 的型別只允許 `t.raw` 接收單一訊息的 key，傳入整個物件的 key 無法通過型別檢查。

## 樣式：配色 token、深色與 shadcn/ui

- **配色 token**：`globals.css` 的 `@theme static` 定義品牌色 `night`、`parchment`、`gold`；shadcn/ui 的語意變數（`--background`、`--primary`、`--muted-foreground` 等）在 `:root` 中對應到品牌色。
- **網站永遠是深色**：`<html>` 固定帶有 `dark` class，讓 shadcn/ui 元件的 `dark:` 樣式生效。
- **shadcn/ui**：`components.json` 設定 `base`（Base UI）與 `rtl: true`（產生的元件使用邏輯屬性）。

## 樣式：每站配色進入 DOM

- `getStationStyle(id)`（`src/app/_utils/stationStyle.ts`）把該站 `palette` 設成 `--station-line`、`--station-background` 兩個 CSS 變數，搭配 `globals.css` 的 `station-line`、`station-background` 顏色與 `text-halo` utility。
- 文字層用**自己那一站**的配色（設在以站點為 key 的元素上），不可用 `stationIndex`：離開停留段即開始下一段飛行，`stationIndex` 在舊文字淡出期間就已切換。站點列則跟隨 `stationIndex`。

## 樣式：pointer-events

- 文字層容器設 `pointer-events-none`，互動元素與**需要讓讀者選取的文字區塊**（各站敘事、終章總結）設 `pointer-events-auto`。`pointer-events: none` 會讓滑鼠的命中判斷跳過該元素，文字因此無法選取；`auto` 只設在文字實際佔的區塊上，不設在撐滿寬度的容器上，避免擋住底下 canvas 的範圍超過需要。滾輪由 Lenis 在 `window` 上監聽、觸控捲動是原生行為，文字區塊接收事件不影響捲動。

## 字型：字型堆疊與斜體

- 三者以 `next/font/google` 載入並輸出 `--font-latin`、`--font-tc`、`--font-arabic`，掛在根 layout 的 `<body>`（參數見 `layout.tsx`）。
- 在 `globals.css` 的 `@theme inline` 中設定 `--font-serif: var(--font-latin), var(--font-tc), var(--font-arabic), serif;`，`<body>` 套用 `font-serif`。瀏覽器依字元自動選用：拉丁字母用 Source Serif 4，中文退到思源宋體，阿拉伯文退到 Amiri。
- **全站設定 `font-synthesis-style: none`**：拉丁字母照常使用 Source Serif 4 的真斜體；中文與阿拉伯文沒有斜體字檔，會自動維持正體，避免瀏覽器硬拉成假斜體，不需依語言另寫判斷。
- 作為保險，`globals.css` 已把 `--font-sans` 與 `--font-heading`（shadcn/ui 元件會用到）也指向同一組襯線字型堆疊。

## 字型：:lang() 規則

- **中文頁面的字型順序**：在 `globals.css` 以 `:lang(zh-TW)` 把 `--font-tc` 排到字型堆疊第一順位，讓破折號「——」、刪節號「……」使用全形寬度的字形。思源宋體的拉丁字母源自 Source Serif，中文段落裡的英文外觀幾乎不變（採用前須實際並排比較兩者的英文字母確認）。
- **中文段落裡的英文書名**：在標籤上標注 `lang="en"`，例如 `<i lang="en">Rihla</i>`，並在 `globals.css` 另寫一條 `:lang(en)` 規則，明確把 `--font-latin` 排回第一順位（CSS 的 `:lang(en)` 也會匹配 `en-GB`，英文版頁面同樣適用）。只寫 `:lang(zh-TW)` 規則的話，`<i>` 會從父元素繼承中文的字型順序。翻譯檔中以 next-intl 的 rich text 標籤實作。
- **阿拉伯文 DOM 文字**：在 `globals.css` 以 `:lang(ar)` 把 `--font-arabic` 排到字型堆疊最前面，並設定適合阿拉伯文的 `line-height`，避免 Amiri 上下延伸被裁切或行距不一。
- **阿拉伯文頁的小字放大**：Amiri 在與拉丁字母相同的字級下顯得偏小，`globals.css` 以 `:root:lang(ar)` 覆寫 Tailwind 的 `--text-xs` 與 `--text-sm`（數值見該檔），語言選單、副標、年份、按鈕、站點列標籤一起放大。Tailwind 的行高是比例，會跟著調整；其他語言不受影響。
- **阿拉伯文不加寬字距**：字距拉寬會讓連寫的字母斷開。用了 `tracking-*` 的元素在阿拉伯文版加上 `rtl:tracking-normal`（目前只有阿拉伯文是 rtl）。

## 協作方式：識別字使用美式拼法的理由

- **例外：程式碼識別字一律使用美式拼法**，包含變數、函式、型別、常數、物件 key、字串形式的 id 與檔名（例如 `centerX`、`HexColor`、`levelingRate`、`normalize.ts`）。理由：three、CSS、DOM 等函式庫都是美式（`color`、`center`、`normalize()`），自己的名稱也用美式，才不會在同一行混用 `color` 與 `colour`，搜尋與自動補全也只需記一種拼法。

## 技術選型：Biome 與 Tailwind、devDependencies

- Tailwind class 排序：開啟 Biome 的 `nursery/useTailwindSortedClasses`，設定 `"fix": "safe"`（存檔或 `biome check --write` 時自動排序）。最上層的 `tailwind.stylesheet` 指向 `src/app/globals.css`，讓 Biome 讀取 `@theme` 中的自訂值，自訂 class 也能排到正確位置。`cn`、`clsx`、`cva` 已包含在 `tailwind.mergeFunctions` 與 `tailwind.variantFunctions` 的預設值中，不需另外設定。
- 設定 `tailwind.stylesheet` 會自動開啟 CSS 解析器的 Tailwind 指令支援（`css.parser.tailwindDirectives`），Biome 才能解析 `@theme` 等 Tailwind v4 語法。以上寫法以 Biome 2.6 為準，升級時以安裝版本的 schema 為準。
- `@types/topojson-specification` 另外直接列在 `devDependencies`：它只是 `@types/topojson-client` 的間接依賴，pnpm 不會把它放到最上層，不直接安裝就無法 `import type { Topology }`。JSON import 推斷出的 `type: string` 須以 `Topology` 宣告後才能傳給 `feature()`。
