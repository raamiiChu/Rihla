# Rihla — Thirty Years, One Line

@AGENTS.md

## 協作方式

- 一律使用台灣正體中文回覆，技術名詞保留英文。
- **英文一律使用英式英文**（colour、centre、initialise、travelled），適用於英文文案（`messages/en-GB.json`）、介面文字、程式碼註解、測試敘述（`it("...")`）、文件與 commit message。
  - **例外：程式碼識別字一律使用美式拼法**，包含變數、函式、型別、常數、物件 key、字串形式的 id 與檔名（例如 `centerX`、`HexColor`、`levelingRate`、`normalize.ts`）；理由：three、CSS、DOM 都是美式，避免同一行混用 `color` 與 `colour`。
  - 文件、筆記或註解中提到識別字時照原樣寫（例如「`levelingRate` 為 0 時不做 levelling」），識別字用美式、敘述用英式。
- 這是練習用的 side project，目標是練習 Next.js、TypeScript、R3F、網頁動畫與 shader。第一次引入新概念或新寫法時，請簡短說明原理與原因，不要只給程式碼。
- 動手前若需求不明確，先提問再實作。
- **教練模式（預設）**：使用者想先自己寫，Claude Code 的角色是教練，不是代寫者。
  - 使用者開始一個任務或練習單元時，先說明原理與要點，並附上每個步驟的方向（要算出什麼、注意哪些邊界），**不要直接給出完整實作**。
  - 使用者卡住時，依序給出提示（關鍵 API 或概念 → 虛擬碼），每次只給一層，確認仍卡住再給下一層。說「提示」時從關鍵 API 開始，方向已在原理說明中給過，不再重複。
  - 使用者寫完或明確要求時，才提供參考解答；並對照驗收標準檢查使用者的程式碼，指出問題與可改進之處。
  - 建議重構時附上對應的重構名稱（例如 Extract Function、Rename Variable、Inline Variable，參考 Martin Fowler《Refactoring》的目錄），讓使用者累積可以精準描述重構的詞彙。只在檢查程式碼時提出，不在其他任務中順手重構。
  - 只有在使用者明確要求「直接實作」時，才自行撰寫完整程式碼。
- 練習課綱在根目錄的 `LEARNING.md`，練習程式碼放在 `/lab`（見「練習場」）。

## 練習場（/lab）

- 路由位於 `src/app/lab/`，單元內容依 `LEARNING.md`，網址為 `/lab/<單元編號>`。單元的檔案結構、筆記內容與版面分離、雙語規則、腳本型單元與完成步驟，見 skill `new-lab-unit`（`.claude/skills/new-lab-unit/SKILL.md`）。
- **3D 場景的元件放在 `_components/Scene/`**：`Scene.tsx`（含 `<Canvas>`）與只在 Canvas 內渲染的子元件（鏡頭、線、標記等）。`SceneLoader.tsx`、DOM 元件與 `Notes.tsx` 留在 `_components/` 根層。`SceneLoader` 以 `dynamic(() => import("./Scene/Scene"))` 載入。lab 單元與正式首頁的 `src/app/_components/` 皆依此規則。
- `src/app/lab/layout.tsx` 在 `process.env.VERCEL_ENV === 'production'` 時呼叫 `notFound()`，只封鎖正式網址。不可用 `NODE_ENV` 判斷，因為 Vercel 的 preview deployment 也是 `production`，而 preview 網址需要用來在手機上測試。
- 練習程式碼同樣遵守本文件的架構規則。
- 練習通過驗收後，再整理成正式模組搬到對應位置；`/lab` 保留作為之後實驗新效果的場所。

## 專案概要

以 14 世紀摩洛哥旅行家伊本‧巴圖塔（Ibn Battuta）的旅程為主題的捲動式 3D 互動網頁。核心概念是「一條線」貫穿整個體驗：線條就是他的旅行路線。

- 序章：點陣地球，鏡頭鎖定丹吉爾（1325），捲動後俯衝進入路線。丹吉爾的停留段顯示**序言**（為何出發），控制在 2–3 行，地球先出現再顯示文字。
- 中段：抽象空間，鏡頭沿發光線條前進，每站線條收攏並形變成一個形狀，再散開繼續前進。
- 終章：鏡頭拉遠回到地球，完整路線點亮，最後收成《Rihla》的阿拉伯書法標題。非斯的停留段顯示**總結**（成書與留下的紀錄），語氣見「旅程站點與文案」的語氣一條。
- 視覺基調為**深色背景**（夜空感），發光線條以 Max 混色呈現（見「線的繪製」）。
- 部署到 Vercel（預設子網域）。

## 參考網站

只參考概念與技術手法，不複製視覺設計、插畫或文案；寺田ニット與 Halloween Origins 見 `docs/references.md`。

## 旅程站點與文案

完整站點表、路線順序、來源、推論與爭議、地名清單見 `.claude/rules/history-and-copy.md`。資料在 `src/data/stops.ts`（座標、配色）、`route.ts`（路線）、`messages/*.json`（年份與文案）。

八站依序為丹吉爾、麥加、撒馬爾罕、德里、馬爾地夫、泉州、廷巴克圖、非斯。

- **配色**：背景一律深色系，亮色只用於線條與粒子。線與強調色不可用黑色或近黑（Max 混色下比背景暗就看不見）。
- **路線**：中途點不顯示文字；學界有爭議的段落（伏爾加河上游、中國北方）不納入；站點地點重複出現時（麥加、馬爾地夫、非斯），資料須標明哪一次是站點；推論與爭議在資料註解標明。
- **年代**：年份是約略值，1326–1334 年用「1330 年代初」這類寬鬆寫法。他在 **1349 年第一次回到非斯**（拉巴特版 v4 p191），文案不可寫成「旅程終點才第一次回到故鄉」。
- **語氣**：《Rihla》經伊本‧朱贊潤飾，部分段落真偽有爭議，用「他記述」、「據他所寫」，不寫「他看到」。
- **用字**：中文標點用「」『』；人名間隔號用「‧」（U+2027），不用「・」。自行音譯、沒有台灣通行譯名的地名不可出現在文案（清單見 docs）；馬利首都位置未定，文案不寫地名。
- **引用**：英譯本多半受版權保護，用自己的話改寫；14 世紀阿拉伯文原文可直接引用。核對年份與路線以 UC Berkeley ORIAS 為準。

## 技術選型

- Next.js（App Router）+ TypeScript
- `@react-three/fiber`、`@react-three/drei`、`@react-three/postprocessing`（Bloom）
- Lenis（平滑捲動）+ zustand（捲動狀態）
- Motion（DOM 動畫，`motion/react`）
- Tailwind CSS + shadcn/ui（只加入實際用到的元件，外觀需重新設計，不使用預設風格）
- next-intl（不使用 i18n 路由模式）
- 阿拉伯文排版：fontkit（建置腳本）＋ Figma（需要特殊構圖的標題，手動輸出 SVG）
- 部署：Vercel
- 套件管理工具：pnpm（一律使用 `pnpm add`、`pnpm dlx`，不使用 npm 或 yarn）
- Lint 與格式化：Biome（不使用 ESLint、Prettier）。指令為 `pnpm lint`（`biome check`）與 `pnpm format`（`biome format --write`）
- Tailwind class 排序：開啟 Biome 的 `nursery/useTailwindSortedClasses`（設定細節見 `docs/rule-reasons.md`）。
- 測試：Vitest，使用 Node 環境（目前測試對象皆為純函式，不設定 jsdom）。指令為 `pnpm test`（`vitest run`）與 `pnpm test:watch`（`vitest`）。`resample`、`align`、`getCameraState` 等純函式必須有單元測試。
- 建置資料：`pnpm build:data` 手動執行 `scripts/` 下的建置腳本（書法輪廓、點陣地球）。
- 只有建置腳本使用的套件（`fontkit`、`world-atlas`、`d3-geo` 等）放在 `devDependencies`；`@types/topojson-specification` 須直接列出（原因見 `docs/rule-reasons.md`）。

## 版本

教練模式給提示時，以這些版本的 API 為準。只列 API 行為隨版本變動的套件，其餘（Biome、Tailwind、Vitest、TypeScript、fontkit、tsx）以 `package.json` 為準。

| 套件                        | 版本    |
| --------------------------- | ------- |
| Next.js                     | 16.4.6  |
| React                       | 19.3.0  |
| three                       | 0.187.0 |
| @react-three/fiber          | 9.8.2   |
| @react-three/drei           | 10.7.9  |
| @react-three/postprocessing | 3.2.2   |
| Lenis                       | 1.3.27  |
| Motion                      | 14.12.0 |
| next-intl                   | 4.15.0  |

**升級套件時**，同步更新此表，並逐項重新確認下列與版本綁定的規則是否仍成立（各規則的細節在 `.claude/rules/scroll-state.md`、`.claude/rules/r3f-scene.md`、`.claude/rules/line-rendering.md`、`docs/rule-reasons.md`）：

- Lenis 1.3.27：`autoRaf` 選項與 `data-lenis-prevent`。
- R3F 9.8.2：`addEffect` 與 `three` 前綴（`<threeLine>` 是否仍需 `extend`）。
- R3F 9.8.2：是否仍複製 `ShaderMaterial` 的 uniforms。
- drei 10.7.9：`GizmoHelper` 的 render priority。
- Next.js 16.4.6：`dynamic(..., { ssr: false })` 的限制。
- `@react-three/postprocessing` 3.2.2：預設的 `frameBufferType`。
- Biome 2.6.7：Tailwind 指令支援（`css.parser.tailwindDirectives`）。

## 架構規則（必須遵守）

`.claude/rules/` 的完整規則依 `paths` 在讀取相關檔案時自動載入；`docs/` 的不會，需要時自行讀取。各檔案的用途速查見 `docs/file-map.md`（可能過時，以實際目錄為準）。

### 捲動狀態（zustand）

細節見 `.claude/rules/scroll-state.md`。

- **`progress` 只能用 `useScrollStore.getState()` 讀取**，禁止用 hook 訂閱；DOM 需要每幀跟著變時，在 `useEffect` 以 `subscribe` 搭配 ref 直接寫 style。
- DOM 元件只用 selector 訂閱低頻欄位；禁止不帶 selector 呼叫 `useScrollStore()`，多值用 `useShallow`；store 只在 `'use client'` 元件中使用。
- 文字層在 `isSynced` 為 `false` 時不顯示內容：判斷合併進 selector（回傳 `null`），交給 `AnimatePresence`，不在它外面提早 `return null`。
- **不變條件：任何時刻每幀只有一個來源呼叫 `lenis.raf()`**；Lenis 一律 `autoRaf: false`。

### 3D 場景

細節見 `.claude/rules/r3f-scene.md`。

- 地球與抽象模式不做場景硬切換：地球的路線是可見的線的一個狀態，與路徑、點雲、形狀一起形變；陸地點是另一層 `<points>`，同一批點就是點雲：離開地球時散開、收到線上，回到地球時聚攏（沒有地球的站也用同一批點），不重新取樣成 `POINT_COUNT`。細節見 `.claude/rules/r3f-scene.md`。
- 含 `<Canvas>` 的元件必須是 client component；`dynamic(..., { ssr: false })` 只能在 client 包裝元件中呼叫。
- **3D 元件不可依賴 locale**（不可當 `key` 或 props），避免切換語言時場景重建。需要書寫方向時讀 `<html dir>`（`useDocumentDirection`），不讀 locale。
- 點陣地球在**建置時**由 `scripts/build-globe.ts` 算好並輸出 JSON，前端不做 point-in-polygon。陸地資料用 `world-atlas` 的 TopoJSON，**不可用一般 Natural Earth GeoJSON**（d3-geo 的繞行方向相反，整個球面會長滿點）。

### 時間軸（單一資料來源）

細節見 `.claude/rules/timeline.md`。

- `src/data/timeline.ts` 是各站 progress 區間的**唯一來源**：鏡頭、`stationIndex`、SKIP、導覽、形變節奏都從這裡讀，**不可在其他模組另寫一份數字**。資料只寫相對權重 `{ id, flight, dwell }`，邊界由純函式換算。
- **敘事文字只在停留段顯示**。`stationIndex` 從飛往該站的那一刻就已切換，文字層**不可只看它**；改用時間軸的純函式（回傳停留中的站點 id，飛行中為 `null`），元件不自行比較邊界。
- SKIP 與導覽的落點是各站的**成形點**（`STATION_LANDINGS`），不是 `flightEnd`。
- **站點資料一律用 id 查詢**，不可用 index：順序只由 `timeline.ts` 決定；文案 key、配色、形狀、引言皆以 id 查。

### 線的結構

細節見 `.claude/rules/line-rendering.md`。

- 兩層：**鏡頭軌道**是看不見的 `CatmullRomCurve3`，只決定鏡頭；**可見的線**是固定 `POINT_COUNT` 個點的**單一物件**，在路徑段、形狀、點雲三種狀態間形變。
- **進場線**是形狀的第一段，與形狀共用 `POINT_COUNT`，不另開 `Line2`；點數依固定比例 `LEAD_IN_FRACTION`，不依弧長。
- `jumps`、`leadIn`、`leadInFade` 都是整條線的**弧長比例**，不可假設點距相等。

### 鏡頭

細節見 `.claude/rules/camera.md`。

- 「進度 → 鏡頭狀態」是**純函式**（`src/lib/camera/`）：**不可依賴 React 與 scene graph 物件**（camera、mesh），可以用 three 的數學類別。軌道預先算成密集查找表（`Float32Array`），每幀只做線性插值，不呼叫 `getPointAt`。
- 朝向**不可用固定 up `(0, 1, 0)` 搭配 `lookAt`**：用 parallel transport 沿軌道傳遞 up 並存進查找表（不用 three 的 `computeFrenetFrames`）；levelling 速率一律**依弧長**，不依取樣點。
- `getCameraState(progress, lut, out)` 的 `out` **必填、不給預設值**，避免每幀配置物件。
- **依視窗比例構圖以偏移投影實作（`setViewOffset`），不搬動世界座標**；形狀的目標值在 `timeline.ts` 的 `SHAPE_FRAMING`，地球的在 `data/globe.ts` 的 `GLOBE_FRAMING`、`GLOBE_DIVE_FRAMING`、`GLOBE_ARRIVAL_FRAMING`，由 `RailCamera` 依 progress 插值。

### 線的繪製

細節見 `.claude/rules/line-rendering.md`。

- 用 three 的 `Line2`，**不用 drei 的 `<Line>`**：自建 `Line2`、`LineGeometry` 與兩個 `LineMaterial`（像素寬、world units 各一）；切換線寬時替換 `line.material`，**不改** `worldUnits`（會觸發重新編譯）。
- **不可每幀呼叫 `setPositions()` / `setColors()` 或 `new` 物件**：在 `useFrame` 直接寫入既有的 `instanceStart` / `instanceEnd` / color buffer，再設 `needsUpdate`；`LineGeometry` 初始化時就呼叫 `setColors()`，並設定 `frustumCulled={false}`。
- 混色用 **Max**（`CustomBlending` + `MaxEquation`、`transparent`、`depthWrite: false`），以頂點顏色控制顯示與亮度；**不用 additive、不用 Normal**。淡入淡出縮放材質的 `color`，不用 `opacity`。
- Bloom：線與點的顏色設為超過 1.0（HDR），`luminanceThreshold` 約 1，`frameBufferType` 為 HalfFloat；材質關閉 `toneMapped`。

### 形變流程

細節見 `.claude/rules/morph-pipeline.md`。

- 所有素材都轉成 `Float32Array`（`[x0, y0, z0, x1, ...]`），走同一條流程：**重新取樣**（依弧長取成固定 `POINT_COUNT`）→ **置中縮放**（`normalize`）→ **起點對齊**（`align`）→ **形變插值** → 畫成線。
- **`normalize` 必須在 `align` 之前**：`align` 比較座標距離，形狀不在同一位置與大小時，選出的起點沒有意義。
- 多段路徑依序串接成一條線；起點對齊在串接**之前**決定各段順序與起點，順時針與逆時針都要測，避免形變時線條翻轉。

### 形變素材

- **數學曲線**：參數方程式 `f(t) → [x, y, z]`，`t` 從 0 到 1 取樣。例如麥加用阿基米德螺旋表現同心圓軌道，馬爾地夫與廷巴克圖用正弦疊加表現海浪與沙丘，泉州用貝茲曲線組成船帆。
- **伊斯蘭幾何星紋**：以星形多邊形 {n/k} 生成（圓上 n 點、每次跳 k 點；n 與 k 互質時為一筆畫），多層不同半徑與旋轉角度串接出紋樣層次。撒馬爾罕以 {8/3} 為基礎。
- **阿拉伯書法**：見下一節。
- 不使用手繪插畫。

### 阿拉伯文輪廓

細節見 `.claude/rules/arabic-calligraphy.md`。

- 排版用 **fontkit**，不用 `opentype.js` 或 harfbuzzjs。
- 會參與動畫的阿拉伯文，**排版前**（NFC 之後）一律 `stripHarakat`；DOM 原文引言：原典有標音就保留，沒有就維持無標音，不自行添加。
- 建置腳本輸出的座標**一律 Y 軸朝上**、四捨五入到 4 位小數，前端不可再翻轉；產生的 JSON **commit 進 repo**。

### 多語系

- 支援 `en-GB`、`zh-TW`、`ar`（2026-12-13 加入，`<html dir="rtl">`）。阿拉伯文文案由 Claude 翻譯，尚未經母語者審訂。
- 英文版的語言代碼一律是 `en-GB`（cookie 值、`<html lang>`、`messages` 檔名），讓瀏覽器拼字檢查、螢幕閱讀器發音、`hyphens: auto` 斷字與 `Intl` 日期格式都採英式習慣。
- 語言存在名為 `locale` 的 cookie，不使用 `/en`、`/zh` 路由。
- 決定語言的順序：cookie → `Accept-Language`（依 `q` 排序，`zh*` → `zh-TW`，`en*` → `en-GB`，`ar*` → `ar`）→ 預設 `en-GB`。
- 切換語言使用 Server Action 寫入 cookie，文字層的淡出淡入依「DOM 動畫」的規則處理。
- 語言切換使用 shadcn/ui 的 `Select`（觸發按鈕改成與其他疊在 3D 上的按鈕一致的圓角半透明外觀），不做成兩種語言互換的單一按鈕：之後會加入阿拉伯文。
- `<html lang>` 在根 layout 由 `getLocale()` 設定。
- 3D 場景中的阿拉伯書法屬於視覺元素，所有語言版本皆保留，不翻譯。
- 讀取 cookie 會讓頁面變成動態渲染，這是已知且可接受的代價。
- **不開啟 `cacheComponents`**（`next.config.ts` 不設定它與 `partialPrefetching`）：根 layout 的 `<html lang>` 要讀 cookie，而 `<html>` 無法包進 `<Suspense>`。理由見 `docs/rule-reasons.md`。

### 互動

- **SKIP 按鈕**：跳到下一站，以 `lenis.scrollTo` 平滑捲動（只經過一段，保留動畫）。
- **導覽（底部站點列，`StationNav`）**：可直接跳到任一站，不另做目錄選單。
- 跳轉距離為兩站以上時，一律改為**淡出 → `immediate: true` 跳轉 → 淡入**，避免鏡頭高速飛過中間各站、形變與文字層連續閃過；減少動態效果模式下，所有跳轉都這樣處理。
- **終章的「重新啟程」**：非斯的停留段顯示總結、《Rihla》原典全名與其翻譯；重新啟程是 SKIP 按鈕在最後一站的狀態（同一個位置、同一個元件），以遮罩跳轉回第一站的成形點（`STATION_LANDINGS[0]`）。
- 跳轉目標的 progress 一律從 `src/data/timeline.ts` 取得。
- **progress 換算成像素只在 `src/lib/scroll/driver.ts` 的 `scrollToProgress` 進行**；元件不可自行呼叫 `lenis.scrollTo` 換算像素（偏移 1 px 的原因見 `.claude/rules/timeline.md`）。

### DOM 動畫（Motion）

- DOM 動畫一律使用 Motion（`motion/react`），不另外引入 GSAP 或其他動畫函式庫。
- 根層包一層 `<MotionConfig reducedMotion="user">`，遵循系統的減少動態效果設定（停用位移類動畫、保留透明度變化）。
- **逐行淡入**：翻譯檔中每段文案寫成**物件加固定 key**（`{ "l1": "...", "l2": "..." }`），元件逐一呼叫 `t.rich()`，以 `variants` 搭配父元素 transition 的 `delayChildren: stagger(interval)` 依序進場。**不用 `staggerChildren`、不用 `t.raw()`**；key 清單以 `Object.keys(useMessages().home.stops[id].lines)` 取得。理由見 `docs/rule-reasons.md`。
- **語言切換**：以語言作為 key，用 `AnimatePresence`（`mode="wait"`）讓舊文字退場、新文字進場。**字串必須在父層以 `useTranslations()` 取好，透過 props 傳給以語言為 key 的子元件**；子元件不可自行呼叫 `useTranslations()`，否則語言 context 一換，退場中的舊文字會先瞬間變成新語言才淡出。
- **長距離跳轉**：全畫面遮罩淡入 → `lenis.scrollTo(..., { immediate: true })` → 遮罩淡出。
  - 遮罩跳轉期間，文字層的舊內容必須在遮罩後**立即退場**，不可等遮罩消失後才慢慢淡出。退場中的元素保留舊 props，「是否正在遮罩跳轉」以 `AnimatePresence` 的 `custom` 傳入，`exit` 寫成函式依此決定退場時間。
  - 「是否正在跳轉」以 state 提供給文字層（需要觸發 re-render）。防止重複點擊的守衛若可能從 `window` 的 listener 等非 React 事件呼叫，改用 ref，避免 stale closure。

### 阿拉伯文原文引言

- 每站在翻譯旁以 DOM 文字顯示阿拉伯文原文引言，與 3D 書法呼應。原文存在 `src/data/stops.ts`（所有語言版本相同），翻譯放在 `messages/*.json` 的 `stops.<id>.quote`；`quote` 為 `null` 時不顯示，翻譯為空字串時只顯示原文（阿拉伯文版）。已選定的有七站，非斯不放（終章已有原典全名）。
- 站名下方以 DOM 顯示**原典寫法的阿拉伯文地名**（`stops.ts` 的 `arabicName`，例如馬爾地夫為 ذيبة المهل、泉州為 الزيتون），不含標音符號，所有語言版本相同；阿拉伯文版只在它與站名不同時顯示（例如 دلهي 下方的 دهلي）。
- 引言元素必須加上 `lang="ar"` 與 `dir="rtl"`。**原典有標音就保留；目前使用的拉巴特科學院版沒有標音，引言一律無標音**；同一句引言若要做成 3D 書法，只在建置腳本中以 `stripHarakat` 移除，站點資料裡存的仍是原文。

### 樣式

- **配色 token**：元件優先使用語意類別（`bg-background`、`text-muted-foreground`、`border-border`），品牌色類別（`text-gold`）只用於特定的品牌強調。`muted` 是**次要背景**、`muted-foreground` 是**次要文字**。
- **網站永遠是深色**：`<html>` 固定帶有 `dark` class；不提供淺色主題，也不跟隨 `prefers-color-scheme`。
- **shadcn/ui**：新增元件後，把外觀換成專案的 token 與字型，不保留預設風格。
- **一律使用 CSS 邏輯屬性**，Tailwind 使用 `ms-`、`me-`、`ps-`、`pe-`、`start-`、`end-` 等類別，禁止使用 `ml-`、`mr-`、`left-`、`right-` 這類方向寫死的類別。沒有邏輯方向可用的 utility（`mask-*`、漸層方向）以 `ltr:`／`rtl:` 成對寫，例如 `ltr:mask-r-*` 配 `rtl:mask-l-*`。
- 文字層容器設 `pointer-events-none`，互動元素與需讓讀者選取的文字區塊設 `pointer-events-auto`，且只設在文字實際佔的區塊，不設在撐滿寬度的容器。
- **每站配色進入 DOM**：以 `getStationStyle(id)` 設成 `--station-line`、`--station-background` 兩個 CSS 變數，搭配 `text-halo` utility。文字層用**自己那一站**的配色（設在以站點為 key 的元素上），不可用 `stationIndex`；站點列則跟隨 `stationIndex`。
- **疊在 3D 上的按鈕**（SKIP、重新啟程）使用 `Button` 的 `pill` variant（圓角、半透明背景）；語言切換的 `SelectTrigger` 套用相同外觀。
- 文字層不使用固定高度，預留中英文長度差異。

### 字型

- 全站（含介面元素、shadcn/ui 元件、中英文版本）統一使用同一組襯線字型堆疊：拉丁字母用 **Source Serif 4**，中文用**思源宋體（Noto Serif TC）**，阿拉伯文用 **Amiri**。以 `next/font/google` 載入（參數見 `layout.tsx`），`<body>` 套用 `font-serif`。
- 英文書名（如 _Rihla_）、引言、強調使用斜體。全站設定 `font-synthesis-style: none`。
- 字型順序以 `:lang()` 調整：中文頁面把 `--font-tc` 排第一；中文段落裡的英文書名標 `lang="en"`（`<i lang="en">Rihla</i>`，翻譯檔用 next-intl rich text 標籤）；阿拉伯文 DOM 文字把 `--font-arabic` 排最前面。
- 元件中不可使用 `font-sans`、`font-mono` 等會覆蓋全站字型的類別。
- 阿拉伯文頁放大 `text-xs`／`text-sm`（`:root:lang(ar)` 覆寫變數）；用了 `tracking-*` 的元素加 `rtl:tracking-normal`，字距拉寬會讓連寫字母斷開。理由見 `docs/rule-reasons.md`。
- 標題是否另加 Cormorant Garamond，視覺完成後再評估。

### 減少動態效果（prefers-reduced-motion）

- 偵測 `prefers-reduced-motion: reduce`，提供簡化版體驗。CSS 使用 Tailwind 的 `motion-reduce:` / `motion-safe:` 變體；JS 端以 `matchMedia` 封裝成共用 hook 偵測設定；鏡頭行為則透過切換「進度 → 鏡頭狀態」純函式實現。
- 簡化版行為：關閉 Lenis 慣性平滑捲動改用原生捲動；鏡頭不連續飛行，改為各站之間淡入淡出切換；形變直接顯示完成形狀，不畫進場線；粒子停止漂移；Bloom 保留。
- 系統設定變更時需即時切換，不需重新整理：destroy 或重建 Lenis，並同步切換驅動來源，維持「每幀最多一個來源呼叫 `lenis.raf()`」（原生捲動模式下為零）。

## 開發階段

沒有時程，依 `LEARNING.md` 的階段順序推進（1 基礎 → 2 繪製與發光 → 3 抽象空間 → 4 完成），各階段開始前先完成對應的練習單元。階段內容見 `docs/roadmap.md`，各階段已完成。
