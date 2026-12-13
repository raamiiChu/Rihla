# Rihla 技術練習課綱

這份文件是練習用的課綱，搭配專案內的 `/lab` 練習場使用。每個單元都先在 `/lab` 用最小範例練熟，再把成果搬進正式專案。

## 使用方式

1. 依單元順序進行，後面的單元會用到前面的成果。
2. 每個單元在 `src/app/lab/(details)/<單元編號>/page.tsx` 建立一個練習頁，例如 `src/app/lab/(details)/02/page.tsx`（網址為 `/lab/02`），並用 `src/app/lab/_components/` 的共用元件記錄知識點、踩過的坑與驗證方式。不需要示範頁的單元（例如建置腳本）在 `scripts/lab/` 下練習，但同樣建立筆記頁。完成後更新 `src/app/lab/const.ts` 中該單元的 `status`。
3. 先讀「原理重點」，再自己寫「練習」，寫完對照「驗收標準」自我檢查。
4. 卡住時請 Claude Code 給提示；寫完後請它檢查程式碼並提供參考解答。
5. 驗收通過後，依「搬進正式專案」的說明整理成正式模組。

單元測試使用 Vitest（`pnpm test`）。標示「必做」的測試是驗收的一部分，不可省略。

練習範圍是 3D、動畫，以及之前沒用過的技術。Next.js、TypeScript、Tailwind、next-intl 會在正式實作時順帶練到，不另外設單元。

## 單元總覽

| 單元 | 主題                         | 對應開發階段                 |
| ---- | ---------------------------- | ---------------------------- |
| 00   | 建立練習場                   | 1 基礎                       |
| 01   | fontkit 書法腳本（風險驗證） | 1 基礎                       |
| 02   | zustand 與 Lenis             | 1 基礎                       |
| 03   | R3F 更新迴圈與 Lenis 交接    | 1 基礎                       |
| 04   | 曲線與鏡頭軌道               | 1 基礎                       |
| 05   | 迷你時間軸與 SKIP            | 1 基礎                       |
| 06   | 文字層動畫（Motion）         | 1（先練，第 3 階段正式使用） |
| 07   | 依弧長重新取樣               | 1 基礎                       |
| 08   | 形變與起點對齊               | 1 基礎                       |
| 09   | Line2 與手動寫入 buffer      | 2 繪製與發光                 |
| 10   | 書法取點與形變               | 2 繪製與發光                 |
| 11   | Max 混色、頂點顏色與點       | 2 繪製與發光                 |
| 12   | Postprocessing 與 Bloom      | 2 繪製與發光                 |
| 13   | 線寬模式與 shader 預熱       | 2 繪製與發光                 |
| 14   | 點陣地球與大圓弧             | 2 繪製與發光                 |
| 15   | 點雲：陸地點變成點雲         | 2 繪製與發光                 |
| 16   | 減少動態效果                 | 4 完成                       |

---

## 單元 00：建立練習場

**目標**：建立 `/lab` 路由，只在正式網址封鎖。

**原理重點**

- Vercel 的 preview deployment 中 `NODE_ENV` 也是 `production`，用它判斷會連 preview 一起擋掉。改用 `process.env.VERCEL_ENV === 'production'`，只封鎖正式網址，preview 網址仍可在手機上測試。
- 本機開發時也可以用 `pnpm dev -H 0.0.0.0`，讓同一個網路上的手機直接連到開發伺服器。

**練習**

- 建立 `src/app/lab/layout.tsx`，在 `VERCEL_ENV === 'production'` 時呼叫 `notFound()`。
- 建立 `src/app/lab/page.tsx`，列出所有單元的連結。
- 建立一個 `'use client'` 包裝元件，在其中用 `dynamic(..., { ssr: false })` 載入一個空的 `<Canvas>`。
- 設定 Vitest（Node 環境），在 `package.json` 加入 `test`（`vitest run`）與 `test:watch`（`vitest`），寫一個最簡單的測試確認能跑。
- 在 `CLAUDE.md` 的「版本」表填入實際安裝的版本。

**驗收標準**

- 本機與 preview 網址都能開啟 `/lab`；正式網址開啟 `/lab` 會得到 404。
- 用手機連到本機開發伺服器，能開啟 `/lab`。
- 頁面沒有 SSR 相關的錯誤。
- `pnpm test` 能執行並通過。
- `CLAUDE.md` 的版本表已填寫完整。

---

## 單元 01：fontkit 書法腳本（風險驗證）

**目標**：盡早確認 fontkit 能正確排出阿拉伯文。這是整個專案最大的技術風險，若行不通，越早知道越好。

**原理重點**

- 阿拉伯文要經過 shaping 才能正確連寫與由右到左排列，fontkit 的 `font.layout(text)` 會處理。
- 字型座標 Y 軸朝上，SVG 朝下，輸出時要翻轉。
- 標音符號（harakat）要在**排版前的文字層**移除：先 `text.normalize('NFC')`，再移除 U+064B–U+0650、U+0652、U+0656–U+065E、U+0670。字母的點要保留，以下組合字元也要保留：U+0651（shadda）、U+0653（maddah）、U+0654 與 U+0655（組合式 hamza）、U+065F（波浪形下方 hamza）。詳見 `.claude/rules/arabic-calligraphy.md`。
- 書法素材取自原典，城市名使用原典拼法，例如德里寫作 **دهلي**（Dihlī），不是現代寫法 دلهي。

**練習**

- 下載 Amiri 與 Noto Naskh Arabic 字型檔，連同 OFL 授權檔放進 `assets/fonts/`（`next/font` 只在網頁端使用，腳本無法取得）。
- 用 `pnpm tsx` 寫腳本：讀取 Amiri，把 `دهلي` 排版後輸出成 SVG 檔，用瀏覽器打開。
- 換成 Noto Naskh Arabic 再跑一次，比較兩者。
- 實測 RTL 排版後 glyphs 與 positions 是邏輯順序還是視覺順序。
- 產生比對頁：以 base64 嵌入同一套字型，讓瀏覽器（HarfBuzz）的排版結果與 fontkit 輸出的 SVG 上下對齊比較。
- 加入 NFC 與標音符號移除（`scripts/lib/arabic.ts` 的 `stripHarakat`），用一段帶標音符號的文字測試。

**驗收標準**

- 輸出的字形與瀏覽器用同一字型排出的結果一致，連寫正確。
- `stripHarakat` 有 Vitest 測試，帶標音符號的文字移除後，排出的輪廓與不帶標音符號的相同。
- 能說明 fontkit 的字形順序是邏輯還是視覺順序。
- 決定要採用 Amiri 還是 Noto Naskh Arabic。

**搬進正式專案**：`scripts/build-glyphs.ts`（排版部分；取點在單元 10 完成）

---

## 單元 02：zustand 與 Lenis

**目標**：捲動進度寫入 store，高頻與低頻資料分開讀取。

**原理重點**

- zustand 的 `getState()` 可以在 React 之外讀寫，不觸發重渲染；selector 訂閱只在選中的值改變時重渲染。
- `progress` 每幀更新，只能用 `getState()` 讀；`stationIndex` 跨站才變，可以用 selector 訂閱。
- 本單元的 `stationIndex` 暫時用寫死的 3 個區間計算，單元 05 再改成從時間軸讀取。

**練習**

- 建立 `useScrollStore`，包含 `progress`、`stationIndex`、`setProgress`。
- 頁面放一段很長的內容，用 Lenis 平滑捲動，把進度寫進 store。
- 畫面上顯示兩個數字：`stationIndex`（用 selector 訂閱）和 `progress`（用 `requestAnimationFrame` 讀 `getState()` 後直接寫進 DOM 的 `textContent`）。

**驗收標準**

- 開啟 React DevTools 的「Highlight updates」，捲動時只有在 `stationIndex` 改變的瞬間，元件才會閃爍重渲染。
- 寫一個錯誤示範：用 selector 訂閱 `progress`，觀察重渲染頻率的差異。

**搬進正式專案**：`src/stores/scroll.ts`

---

## 單元 03：R3F 更新迴圈與 Lenis 交接

**目標**：理解 R3F 的每幀更新，並讓 Lenis 和 R3F 依固定順序執行。

**原理重點**

- `useFrame` 每幀在 render 前執行，適合讀 `getState()` 更新物件，不經過 React。
- Lenis 和 R3F 若各自跑 rAF，順序不固定，鏡頭可能讀到上一幀的進度。
- `addEffect` 註冊的函式在每幀 render 前執行；`<Canvas onCreated>` 是 Canvas 就緒的訊號。
- 真正要守住的不變條件是：**任何時刻只有一個來源呼叫 `lenis.raf()`**。

**練習**

- 放一個方塊，在 `useFrame` 裡依 `progress` 移動和旋轉。
- 實作 Lenis 的兩種驅動來源：Canvas 就緒前由可取消的 fallback rAF 驅動，`onCreated` 後改由 `addEffect` 驅動。
- 處理 WebGL context 遺失：切回 fallback 迴圈；context 恢復後交還 `addEffect`。
- 加一個計數器，記錄每幀呼叫 `lenis.raf()` 的次數與來源。

**驗收標準**

- 捲動時方塊平順移動，元件不重渲染。
- 故意讓 Canvas 延遲 3 秒掛載，掛載前頁面仍可捲動。
- 在 console 執行 `renderer.getContext().getExtension('WEBGL_lose_context').loseContext()` 觸發 context 遺失，頁面仍可捲動。
- 計數器顯示：任何時刻每幀都只有一次 `lenis.raf()` 呼叫，包括 context 遺失期間（context 遺失後 R3F 的迴圈是否停止需實測）。

**搬進正式專案**：Lenis 初始化與交接邏輯

---

## 單元 04：曲線與鏡頭軌道

**目標**：鏡頭沿曲線前進，並把鏡頭邏輯寫成純函式。

**原理重點**

- `CatmullRomCurve3` 會平滑穿過所有控制點；`getPointAt(t)` 依弧長取點，`getPoint(t)` 則不是，兩者速度感不同。
- `getPointAt` 每次都要搜尋弧長表，因此預先算成查找表（`Float32Array`），每幀只做線性插值。
- 純函式只依賴輸入，不碰 React 和 scene graph，容易測試，也方便替換（減少動態效果版）。
- 用固定的 up 向量 `(0, 1, 0)` 搭配 `lookAt` 時，軌道接近垂直處鏡頭會突然翻轉。軌道有起伏時，可參考 `computeFrenetFrames` 或 parallel transport 的做法，沿曲線連續地傳遞 up 向量。

**練習**

- 用 8 個控制點建立有上下起伏的曲線，並用細線畫出來。
- 寫 `buildRailLUT(curve, samples)` 產生查找表。
- 寫 `getCameraState(progress, lut, out)`，把位置與朝向寫進呼叫端準備的 `out` 並回傳它（每幀不配置記憶體），在 `useFrame` 套用到鏡頭。
- 故意讓一段軌道接近垂直，觀察翻轉，再用 parallel transport 修正。

**驗收標準**

- 捲動時鏡頭沿曲線平順前進，速度均勻，不會突然翻轉。
- `getCameraState` 不 import 任何 React 或 R3F 的東西。
- **必做測試**：用 Vitest 為 `getCameraState` 寫單元測試，例如 progress 為 0 時位置等於曲線起點、progress 為 1 時位置等於曲線終點、相鄰 progress 的 up 向量不會突然反轉。

**搬進正式專案**：`src/lib/camera/`

---

## 單元 05：迷你時間軸與 SKIP

**目標**：建立唯一的時間軸資料來源，讓其他模組都從它讀取。

**原理重點**

- 時間軸定義每一站的飛行段、停留段，以及停留段內的形變子區間。
- `stationIndex`、鏡頭、SKIP、導覽都從同一份資料讀取，不在各處另寫數字。
- SKIP 只跳一站，用 `lenis.scrollTo` 平滑捲動；跳兩站以上改為淡出 → `immediate: true` 跳轉 → 淡入（淡出淡入的動畫在單元 06 完成）。

**練習**

- 設計一個 3 站的迷你 `timeline`，包含飛行段與停留段。
- 把單元 02 寫死的 `stationIndex` 計算改成從 timeline 讀取。
- 讓單元 04 的鏡頭在停留段減速或停住。
- 實作 SKIP 按鈕與一個可跳到任一站的導覽，跳兩站以上時先直接用 `immediate: true`。

**驗收標準**

- 修改 timeline 的一個數字，鏡頭、`stationIndex`、SKIP 目標都跟著改變，沒有其他地方需要同步修改。

**搬進正式專案**：`src/data/timeline.ts`

---

## 單元 06：文字層動畫（Motion）

**目標**：用 Motion 做出逐行淡入、語言切換與跳轉時的淡出淡入。

**原理重點**

- Motion 的 `variants` 搭配 `staggerChildren`，可以讓子元素依序進場。
- `AnimatePresence` 會讓被移除的元素先播完退場動畫；以 key 區分內容（例如語言），切換時舊內容退場、新內容進場。`mode="wait"` 會等退場結束才進場。
- 「逐行」指文案裡自己斷好的句子。翻譯檔中每段文案寫成**物件加固定 key**（例如 `{ "l1": "...", "l2": "..." }`），元件中逐一呼叫 `t.rich()`。不可用 `t.raw()` 取陣列：`t.raw()` 會原樣回傳字串，不解析 rich text，含有 `<i lang="en">` 的句子會直接顯示標籤文字。key 清單可放在站點資料中，或用 `Object.keys(t.raw(section))` 取得。
- **退場跳字問題**：`AnimatePresence` 退場時舊元件仍掛在元件樹上。若子元件自己呼叫 `useTranslations()`，語言 context 一換，退場中的舊文字會先瞬間變成新語言才淡出。解法是**在父層取好字串，以 props 傳給以語言為 key 的子元件**，退場的元件保留舊 props，就不會跳字。
- `<MotionConfig reducedMotion="user">` 會遵循系統的減少動態效果設定，停用位移類動畫、保留透明度變化。

**練習**

- 在單元 05 的頁面上加文字層：`stationIndex` 改變時，該站的句子逐行淡入。
- 建立一個 context 模擬語言（提供 `locale` 與取字串的函式），用按鈕切換。先讓子元件自己從 context 取字串，以語言作為 key 套用 `AnimatePresence`，重現退場跳字的問題；再改成父層取字串、以 props 傳入，確認問題消失。
- 實作全畫面的淡出淡入遮罩，串起長距離跳轉：遮罩淡入 → `lenis.scrollTo(..., { immediate: true })` → 遮罩淡出。
- 確認文字層容器為 `pointer-events-none`，按鈕為 `pointer-events-auto`。

**驗收標準**

- 句子依序進場，間隔自然。
- 語言切換時，退場中的文字保持舊語言直到完全淡出。
- 長距離跳轉時，看不到鏡頭高速飛過中間各站。
- 在 DevTools 模擬減少動態效果後，位移動畫停止，透明度變化仍然保留。

**搬進正式專案**：文字層元件、跳轉遮罩

---

## 單元 07：依弧長重新取樣

**目標**：把任意折線轉成固定點數、沿線均勻分布的點。

**原理重點**

- 不同形狀的原始點數與間距不同，必須先重新取樣，形變時第 i 點才能對應第 i 點。
- 先算每一點的累積長度，再依等距的目標長度插值。
- **開放與封閉曲線的間距不同**：開放曲線間距為 `L / (count - 1)`，首尾點各自固定；封閉曲線要把「最後一點回到起點」那段也算進總長，間距為 `L / count`，且最後一個取樣點不與起點重複。旋轉起始索引的對齊（單元 08）只在封閉取樣下成立。
- 等距取樣的點一般不會剛好落在原始頂點上，因此回傳每個原始頂點的**弧長比例**（0 到 1 的精確值），需要索引時再換算。

**練習**

- 寫 `resample(src, count, { closed })`，回傳 `{ points, sourceT }`，`sourceT` 為各原始頂點的弧長比例。
- 寫一個輔助函式，把弧長比例換算成最近的取樣點索引。
- 用一條「點很不均勻」的折線測試，開放與封閉各一次。
- 用 `<points>` 畫出結果，並標出原始頂點對應的取樣點。

**驗收標準**

- 輸出的點沿線等距分布，不會在短邊擠成一團。
- 封閉曲線的最後一點到起點的距離，與其他相鄰點的間距相同。
- 原始頂點與其最近取樣點的距離小於半個取樣間距。
- **必做測試**：把上述驗收寫成 Vitest 測試，包括點數正確、相鄰點間距相等（容許微小誤差）、封閉曲線尾端回到起點的間距與其他間距相同、開放曲線首尾點與原始首尾相同、原始頂點與最近取樣點的距離小於半個取樣間距。

**搬進正式專案**：`src/lib/morph/resample.ts`

---

## 單元 08：形變與起點對齊

**目標**：圓形形變成星形，不扭轉、不翻轉。

**原理重點**

- 形變就是兩組點逐點線性插值，搭配 easing 讓節奏自然。
- 星形多邊形 {n/k}：圓上 n 點、每次跳 k 點，n 與 k 互質時為一筆畫。
- 封閉形狀的起點可任意選；起點或方向不一致時，形變過程會扭轉或翻轉。單一封閉輪廓用旋轉起始索引對齊，多段形狀在串接前決定順序與起點。

**練習**

- 寫 `starPolygon(n, k)`，畫出 {8/3}。
- 把圓形和星形都以封閉模式重新取樣成相同點數，用一個滑桿控制插值比例。
- 先不做對齊，觀察扭轉；再實作 `align(a, b)`，比較順時針與逆時針，選總距離最小的。
- 加入中間的「散開成雜訊點雲」階段。

**驗收標準**

- 對齊後，形變過程線條不扭轉、不翻轉。
- 能說明為什麼 {8/2} 不是一筆畫。
- **必做測試**：`starPolygon` 的點數與首尾閉合；`align` 對齊後與目標的對應點總距離，不大於對齊前，且不大於反向比對的結果。

**搬進正式專案**：`src/lib/shapes/star.ts`、`src/lib/morph/align.ts`

---

## 單元 09：Line2 與手動寫入 buffer

**目標**：用 `Line2` 畫粗線，每幀更新而不重建 buffer。

**原理重點**

- WebGL 原生線寬在多數平台固定為 1px，粗線要用 `Line2`：每段畫成一個面向螢幕的四邊形。
- `LineGeometry` 是交錯格式：每段存 start 與 end，共 6 個 float，存在 `instanceStart` / `instanceEnd`。
- `setPositions()` 每次都會建立新 buffer，每幀呼叫會造成 GC 壓力。
- 線的形狀持續變化，邊界球不會更新，要設 `frustumCulled = false`。

**練習**

- 在 `useMemo` 建立 `Line2`、`LineGeometry`、`LineMaterial`，用 `<primitive>` 掛進場景。初始化時呼叫 `setColors()`。
- 在 `useFrame` 把單元 08 的形變結果寫進既有 buffer，設定 `needsUpdate`。
- 視窗縮放時更新材質的 `resolution`。

**驗收標準**

- 用 DevTools 的 Performance 面板錄製 10 秒，記憶體曲線沒有明顯的鋸齒狀（頻繁 GC 的特徵）。
- 縮放視窗後線寬正確。
- 錯誤示範：每幀呼叫 `setPositions()`，比較兩者的記憶體曲線。

**搬進正式專案**：可見的線元件

---

## 單元 10：書法取點與形變

**目標**：把單元 01 的書法輪廓轉成點，與其他形狀互相形變。

**原理重點**

- 排版前先以 `stripHarakat` 移除標音符號，字型使用 Amiri（單元 01 的結論）。
- 路徑依 `M` 指令切成獨立輪廓，每個輪廓以封閉模式取點。
- 輪廓**由右往左**排列後串接，線條描繪方向才會與閱讀方向一致。排序依據是**每個輪廓實際的 x 座標**（例如 bbox 中心），不可依 glyph 陣列的順序：單元 01 發現字母的點可能是獨立的 glyph，它在陣列中的位置與實際畫在哪個字母上無關。
- 單元 01 輸出 SVG 時把 Y 軸翻成朝下；three.js 是 Y 軸朝上。**輸出的 JSON 一律 Y 軸朝上**，翻轉只在建置腳本中處理一次，前端直接使用、不再翻轉。
- 多段形狀在串接前決定各段順序與起點，串接後只比較正向與反向。
- `POINT_COUNT` 需實測：書法細節（尖角、字母的點）在 1024 點下可能被磨平。（實測後定為 2048。）

**練習**

- 擴充單元 01 的腳本：切開輪廓、取點、串接，座標四捨五入到小數點後 4 位，輸出 JSON 並 commit 進 repo。
- 在 `package.json` 加入 `build:data` 指令，執行所有建置腳本。
- 在 `/lab` 用單元 09 的線畫出來，比較 1024 與 2048 點的細節差異。
- 讓書法與單元 08 的星形互相形變。
- 可選：在 Figma 打一段阿拉伯文並匯出 SVG，以 `readSvgPaths`（XML parser 走過整棵樹、合成各層 transform、`svgpath` 烘焙）讀取後接進同一條流程取點。巢狀 transform 的合成以單元測試驗證（Figma 匯出時通常已烘焙）。終章的《Rihla》標題會走這個流程。

**驗收標準**

- 線條描繪方向是由右往左。
- 在 three.js 中畫出的書法不上下顛倒，前端程式碼沒有任何 Y 軸翻轉。
- 書法與星形之間形變時不扭轉。
- 決定 `POINT_COUNT` 的值。
- 可選練習：Figma SVG 取出的點位置與連寫，與在 Figma 中看到的一致。

**搬進正式專案**：`scripts/build-glyphs.ts`

---

## 單元 11：Max 混色、頂點顏色與點

**目標**：用顏色控制每段線的顯示，並與點交叉淡入淡出。

**原理重點**

- 混色是 GPU 的固定流程：fragment 的顏色 src 與畫面上已有的 dst 依 `gl.blendEquation` 與 `gl.blendFunc` 合成，three 的 `blending` 常數是這兩者的預設組合。
- 使用 Max 混色（`CustomBlending` + `MaxEquation`）：每個 channel 取較亮的值，黑色等於不可見，重疊不變亮。
  - additive 也讓黑色不可見，但 `Line2` 相鄰段在接縫重疊，密集取樣時線會自我疊加，顏色偏白。
  - Normal 的黑色會蓋住後面的東西，`setColors` 也沒有逐段 α。
- MAX 忽略混色係數，`opacity` 無效，淡入淡出改縮放材質的 `color`。
- 寫 color buffer 就能控制每段的顯示、亮度、漸層。
- `instanceCount` 控制畫到第幾段，適合做逐步點亮。
- 線與點共用同一份形變結果，但各自寫入自己的 buffer（`Line2` 是交錯格式，`<points>` 是一般 position 陣列）。

**練習**

- 先用 additive 畫，觀察線的顏色，再改成 Max 比較。
- 深色背景上，讓一條線從頭到尾逐步點亮。
- 讓線的中間一段變黑消失，模擬「段與段之間的連接線調暗」。
- 加一個 `<points>`，用一個滑桿讓線和點交叉淡入淡出。

**驗收標準**

- 黑色的段完全看不見，背景沒有被遮住的痕跡。
- 線的顏色與一般混色時相同，接縫與筆畫交叉處不變亮。
- 交叉淡入淡出時，線與點的位置完全一致。

**搬進正式專案**：可見的線元件、點雲

---

## 單元 12：Postprocessing 與 Bloom

**目標**：讓發光線條真正「發光」，背景不泛白。

**原理重點**

- postprocessing 先把場景畫到離屏的 render target，再套用效果輸出到螢幕。
- 「只讓線發光」的常見做法：線的顏色設成超過 1.0（HDR），再把 Bloom 的 `luminanceThreshold` 設在 1 附近。這樣只有超過 1.0 的線會發光，背景與其他元素不受影響。門檻比的是 Rec.709 亮度，不是單一 channel。
- 材質的 `toneMapped`：composer 掛載時把 renderer 的 tone mapping 關掉、場景畫到 render target，切換 `toneMapped` 沒有差別。材質仍關閉它，讓 tone mapping 只在效果鏈最後做一次。
- Max 混色下同色重疊不會變亮（單元 11）；不同顏色交疊時每個 channel 各取最大值，亮度可能比兩條線都高，交疊處會比線先發光。

**練習**

- 在單元 11 的場景加上 `@react-three/postprocessing` 的 Bloom。
- 把線的顏色乘上大於 1 的倍數，切換 `toneMapped` 觀察有沒有差別，調整 `luminanceThreshold`、`intensity`、`radius`。
- 讓兩條線交疊，觀察交疊處的亮度。

**驗收標準**

- 能說明三個參數各自的作用，以及為什麼顏色要超過 1.0。
- 確認 `EffectComposer` 的 `frameBufferType` 為 HalfFloat（浮點 frame buffer），否則超過 1.0 的顏色會被截斷在 1，threshold 的做法就會失效。
- 背景保持深色，不被光暈整片染亮。

**搬進正式專案**：場景的 postprocessing 設定

---

## 單元 13：線寬模式與 shader 預熱

**目標**：理解像素寬與 world units 的差異，切換時不卡頓。

**原理重點**

- 像素寬：遠近都一樣粗。`worldUnits: true`：近粗遠細，有透視感。
- `worldUnits` 以 shader `#define` 實作，切換會重新編譯 shader，手機上會卡頓。
- 準備兩個材質，切換時只換 `line.material`。
- `gl.compile()` 不會編譯閒置的材質；且有 postprocessing 時場景畫到離屏 render target，在 composer 外編譯的 program 可能對不上。因此用 warm-up render：在載入畫面遮住時，透過正常的 postprocessing 流程實際渲染一幀。

**練習**

- 在單元 12 的場景中，同一條延伸到遠方的線，用按鈕切換兩種材質，觀察差異。
- 先直接改 `worldUnits` 並設 `needsUpdate`，用 Performance 面板觀察切換瞬間的長任務。
- 再改成兩個材質加 warm-up render，比較結果。

**驗收標準**

- 切換時 Performance 面板沒有 shader 編譯造成的長任務。
- 縮放視窗後，兩個材質的線寬都正確。

**搬進正式專案**：可見的線元件、載入流程

---

## 單元 14：點陣地球與大圓弧

**目標**：畫出點陣地球、路線，並遮住背面。

**原理重點**

- 經緯度轉 3D：緯度決定高度，經度決定繞軸的角度。
- 用經緯網格取點，點會擠在兩極；改用 **Fibonacci sphere** 在球面上均勻取點。
- 判斷點是否在陸地上，用 `d3-geo` 的 `geoContains`：它在球面上判斷，能正確處理跨越國際換日線的多邊形（例如俄羅斯）。這些計算都在建置腳本完成，前端只讀 JSON。
- **繞行方向陷阱**：d3-geo 的球面多邊形外環繞行方向與 GeoJSON 標準（RFC 7946）相反。直接使用一般的 Natural Earth GeoJSON，每塊陸地都會被解讀成「整個球面減去這塊陸地」。MultiPolygon 只要落在任一多邊形內就算包含，結果是**整個球面長滿點**（單元 14 實測：20000 點全部留下）；只有單一多邊形時才是「海洋長滿點、該陸地空白」。因此改用 `world-atlas` 套件的 `land-110m.json`（由 Natural Earth 轉成、專為 d3 準備的 TopoJSON），再用 `topojson-client` 的 `feature()` 轉回 GeoJSON。
- 兩點之間的大圓弧可用球面線性插值（slerp）取得，再乘上略大於 1 的半徑抬離球面。**距離越長的弧抬得越高**，否則長弧會貼著球面，看不出弧度。
- 發光線與點不寫入深度，地球背面會透出來；在球內放一顆略小的不透明球寫入深度，就能遮住，球體剪影也成為地球的暗面。

**練習**

- 寫 `latLonToVector3(lat, lon, radius)`。
- 寫建置腳本：用 Fibonacci sphere 取點，以 `geoContains` 對照 `world-atlas` 的 `land-110m.json` 篩選，輸出 JSON。
- 錯誤示範：反轉 `land-110m.json` 每個環的繞行方向（模擬一般的 Natural Earth GeoJSON）再跑一次，先預測再觀察。
- 用丹吉爾、麥加、德里、泉州畫出大圓弧路線，弧高依距離調整。
- 加入遮擋球，比較有無遮擋的差異。

**驗收標準**

- 陸地輪廓清楚，**海洋沒有點**，兩極沒有點擠成一團。
- 俄羅斯跨越換日線的區域正確顯示。
- 城市位置正確（可對照真實地圖），長弧的弧度清楚可見。
- 旋轉地球時，背面的路線和點被遮住。

**搬進正式專案**：`scripts/build-globe.ts`、地球元件

---

## 單元 15：點雲：陸地點變成點雲

**目標**：理解並拆解正式版的點雲：地球的陸地點自己就是點雲，離開地球時散開、收到線上。（原本是「GPU shader 飄動的點雲」，改版後以正式版的做法為準；shader 飄動留待之後需要時再做。）

**原理重點**

- 同一批點有三種位置：陸地、點雲（陸地加固定隨機偏移）、線；離開地球只是換目標，沒有第二組點。
- 漣漪：依與站點的距離排序出延遲，每顆點用 `getDrift(t, delay)` 走自己的進度。
- 多點合一：點比線上的點多，每個線上的點疊好幾顆；跳線（`dimming ≤ 0`）的點要略過。
- 點與線交接：點在步驟最後一段淡出，線同時亮起，Max 混色讓兩者重疊不變白。

**練習**

- 用滑桿代替捲動，呼叫正式的 `getDotMotion`、`moveDots`、`getLineMix`。
- 切換「依距離延遲」，比較漣漪與整團同時動。

**驗收標準**

- 前半：點從站點向外一圈圈散開。
- 後半：點先收齊成形狀，線才亮起，沒有點落在線外。
- 能說明為什麼點雲與地球是同一批點。

**搬進正式專案**：已是正式模組（`src/lib/globe/dots.ts`、`GlobePoints`），此頁作為說明。

---

## 單元 16：減少動態效果

**目標**：系統開啟減少動態效果時，切換成簡化版體驗。

**原理重點**

- 減少動態效果的版本，只要換一個「進度 → 鏡頭狀態」的純函式。
- `matchMedia('(prefers-reduced-motion: reduce)')` 可以讀取系統設定，也能監聽設定變更。
- Chrome DevTools 的 Rendering 面板可以模擬 `prefers-reduced-motion`，比切換系統設定方便。

**練習**

- 寫一個 hook 偵測並監聽系統設定。
- 寫第二個鏡頭純函式：各站之間淡入淡出切換，依 hook 選擇要用哪一個。
- 簡化版的其餘行為：關閉 Lenis 慣性改用原生捲動、形變直接顯示完成形狀、所有跳轉改為淡出淡入。

**驗收標準**

- 在 DevTools 模擬減少動態效果，頁面即時切換成簡化版，不需重新整理。即時切換需要 destroy 或重建 Lenis，並同步切換驅動來源。
- 沿用單元 03 的計數器：切換前後，`lenis.raf()` 每幀最多只被呼叫一次（原生捲動模式下為零次）。
- 簡化版中沒有任何連續的鏡頭飛行。

**搬進正式專案**：已是正式模組（`src/lib/camera/reduced.ts`、`src/lib/timeline/reduced.ts`、`src/hooks/`、`SmoothScroll` 與 `driver.ts`），此頁作為說明。
