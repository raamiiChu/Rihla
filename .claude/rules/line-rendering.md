---
paths:
  - "src/lib/line/**"
  - "src/lib/morph/leadIn.ts"
  - "src/data/line.ts"
  - "src/data/shapes.ts"
  - "src/data/effects.ts"
  - "src/app/_components/Scene/{VisibleLine,Effects,StationBackground}.tsx"
  - "src/app/lab/**/Scene/*Line*.tsx"
  - "src/app/lab/**/Scene/RouteArcs.tsx"
---

# 線的結構與繪製

紅線在 CLAUDE.md「線的結構」與「線的繪製」；改規則時兩邊一起改，細節以這份為準。

## 線的結構

### 兩層

分成兩層：

- **鏡頭軌道**：一條看不見的曲線（`CatmullRomCurve3`），只負責決定鏡頭位置與方向。
  - 方向依真實經緯度決定（先往東、最後折返往西南），距離與起伏為美感重新設計，即「方向對、比例不必對」。
- **可見的線**：固定 `POINT_COUNT` 個點的單一物件，有三種狀態，在狀態間形變：
  1. **路徑段**：每幀從鏡頭軌道上取「鏡頭前方一段範圍」的點，形成延伸到遠方的光線。
     - 範圍是 `PATH_AHEAD`（`src/data/line.ts`：從前方 1 單位起、長 80、沿軌道的 up 下沉 1.5）。**軌道在某站之後急轉或下降時，整段線會落到畫面外**，停留段開頭（path → cloud 的淡出）就是空白畫面。撒馬爾罕的控制點高度 35 就發生過（512 點中 0 點在畫面內），降到 24 後有 115 點。
     - 調軌道後，用探針檢查各站抵達時有幾點在畫面內：拋棄式腳本，用 `getRailProgress` 與 `getCameraState` 取鏡頭、`samplePathAhead` 取點，以 `PerspectiveCamera`（`CAMERA_FOV`、`SHAPE_FRAMING` 的 `setViewOffset`）投影到 1400×900 計數。
     - 修法優先調軌道控制點的高度（只動一個數字）；縮短或不下沉 `PATH_AHEAD` 也能讓線進畫面，但近端起點在螢幕上是一顆偏粗的亮頭（彗星狀，實測 20 單位、不下沉），已棄用。
  2. **形狀**：到站時收攏成該站的形變目標，前面接一段進場線（見下方）。
  3. **點雲**：路徑段與形狀之間的散開過渡。它不是線上的點，而是地球的陸地點（`GlobePoints`），線在點雲步驟是暗的。
- 每站的節奏：路徑段 → 點雲 → 形狀 → 點雲 → 路徑段。
- 地球模式時，可見的線是地球上的完整路線。
  - 序章俯衝走「地球路線 → 點雲 → 路徑段」，終章拉遠走「路徑段 → 點雲 → 地球路線」，呈現「地圖上的線鬆開，化成旅途」的意象，也讓線寬切換有點雲狀態可以掩護。

### 進場線

依設計稿 `tail()`：停留段中，從畫面下方（靠鏡頭端）升到形狀接點的一段曲線，表現「形狀就是這條線的盡頭」。實作在 `src/lib/morph/leadIn.ts` 的 `prepareShapeWithLeadIn`。

- **佔用點數**：作為形狀的**第一段**，與形狀一起佔用 `POINT_COUNT`，不另開一條 `Line2`（維持單一可見的線）。索引 0 在鏡頭端，與路徑段的方向一致。
- **點數依固定比例分配，不依弧長**：`LEAD_IN_FRACTION`（`constants.ts`）。
  - 形狀以剩下的點數**單獨** `prepareShape` 與 `normalize`，再在正規化座標中接上進場線，進場線不影響形狀的置中與大小。
  - 書法 JSON 仍以 `POINT_COUNT` 建置，點數不同時由 `prepareShape` 在前端重新取樣（輪廓點等距，contours 的弧長比例不變），調整比例不需重跑 `pnpm build:data`。
- **曲線**：進場線是三次貝茲，參數寫在 `src/data/shapes.ts` 的 `LEAD_IN`（形狀座標，+Z 朝鏡頭），以接點為基準。
  - 起點在接點左側、畫面下緣之外（固定的 y、z），從右下方接入，不穿過形狀。
  - 進場線的最後一點**等於**形狀起點，兩者之間是長度 0 的一段，不算 `jumps`。
- **接點規則**（+Y 朝上）：
  - 封閉曲線旋轉到最低點。
  - 開放曲線從較低的一端開始，兩端等高時選離中心較遠的一端。
  - 多段形狀把含最低點的那一段移到最前面（頭尾相連的段落從最低點開始，否則從較低的一端），其他段維持資料順序。
  - 書法依閱讀方向從最右邊輪廓的起點開始。
  - 因此資料中其他段的順序要配合（例如泉州的帆從船頭往後列）。接上進場線後一律 `closed: false`。
- **弧長比例**：`jumps`、`leadIn` 與 `leadInFade` 都是**整條線的弧長比例**。
  - 進場線與形狀的點距不同，`getSegmentDimming` 以實際累計弧長換算各段的位置，不可假設等距。
- **亮度**：
  - 進場線整段乘上 `LEAD_IN_BRIGHTNESS`（`src/data/line.ts`，經 `getSegmentDimming` 的 `dimmed`），壓到 Bloom 門檻附近，只呈現純 `line` 色、沒有形狀的光暈與白芯（依設計稿：引線比形狀暗、色調較「原色」）。
  - 前段維持這個亮度（鏡頭端本來就在畫面外）。
  - 最後 `LEAD_IN_FADE_FRACTION`（`constants.ts`）的長度以 `fadeOut`（1 − smoothstep）淡到 0，碰到形狀時已看不見，形狀從起點就是正常亮度。
  - 不用 `jumps` 做淡出：那是整段直接調暗，引線會看起來突然斷掉。
- 世界座標在載入時依形狀的擺放位置算出。依視窗比例的構圖以 `setViewOffset` 偏移投影處理，不動世界座標，進場線不需重算（見 CLAUDE.md「鏡頭」）。
- **點雲步驟線是暗的**：點先收到線上，形狀要等點收齊才亮起（`getLineMix`，與 `LINE_HAND_OVER` 同一個交接點）；離開時反過來，形狀先暗，點再散開。曾試過讓線依點的進度逐段消失／出現（點雲移動與線交錯），看過畫面後回復，沒有採用。

## 線的繪製

### Line2 與每幀寫入

- 發光粗線使用 three 的 `Line2`，因為 WebGL 原生線寬在多數平台固定為 1px。
- **不使用 drei 的 `<Line>`**：它只會為自己建立的材質更新 `resolution`，自行替換的第二個材質在視窗縮放時不會更新，線寬會算錯。
  - 改為在 `useMemo` 中自行建立 `Line2`、`LineGeometry` 與兩個 `LineMaterial`，以 `<primitive>` 掛進場景。
  - 視窗縮放時（從 `useThree` 取得 `size`）自行更新**兩個**材質的 `resolution`。
  - three 0.187 的 world units 分支其實不讀 `resolution`（單元 13 實測），只有像素寬需要；兩個都更新是保險，不依賴 shader 的內部寫法。
- `LineGeometry` 初始化時就要呼叫 `setColors()` 帶入顏色，`instanceColorStart` / `instanceColorEnd` 這些 attribute 才會存在，之後才能逐幀寫入。
- **每幀呼叫的方法，先看 three 原始碼是否建立新物件或新 buffer**：
  - 只寫入既有物件欄位的方法可以每幀呼叫（`Color.setRGB`、`setScalar`、`Vector3.set`、`Color.toArray(array, offset)`）。
  - 會 `new` 的不行（`setPositions`、`setAttribute(new …)`、`new Color()`）。
  - `color.set("#hex")` 要解析字串，也避免每幀使用。
  - 正確做法：在 `useFrame` 中直接寫入既有的 `instanceStart` / `instanceEnd`（及 color）buffer，再設定 `needsUpdate`。
- 線的形狀持續變化，邊界球不會自動更新，需設定 `frustumCulled={false}`。

### 混色與顯示控制

- **顯示控制**：使用 Max 混色（`blending: CustomBlending`、`blendEquation: MaxEquation`，搭配 `transparent: true`、`depthWrite: false`），加上每段線的頂點顏色（`instanceColorStart` / `instanceColorEnd`）。
  - Max 下每個 channel 取較亮的值，黑色等於不可見，因此只要寫入 color buffer，就能控制每段的顯示、亮度、漸層，以及調暗段與段之間的連接線。
  - color buffer 同樣直接寫入既有 buffer，不可每幀重建。
- **不用 additive**：`Line2` 每段是獨立的四邊形，相鄰兩段在接縫重疊；密集取樣時每段比線寬還短，additive 會讓線自我疊加，顏色截在 1 之後色相偏白（單元 11 實測：2048 點的 دهلي 每段約 1.65 px，線寬 2 px）。
- **不用 Normal**：黑色會蓋住後面的筆畫（跳線會在筆畫上切出缺口），`LineGeometry.setColors` 沒有逐段 α，半透明淡出時接縫也會變實。
- **淡入淡出縮放材質的 `color`，不用 `opacity`**：WebGL 的 MIN、MAX 忽略混色係數，α 不進入公式。
  - 線的材質 `color` 設為白色（與頂點顏色相乘），縮放它即可；共用的 `Color` 常數只讀不改。
- MAX 與加法一樣可交換，結果與繪製順序無關，線、點與點雲交叉淡入淡出時不需要排序。
- 同色交疊不會變亮；**不同顏色交疊**時每個 channel 各取最大值，亮度可能比兩條線都高（單元 12：金與青的交疊處在 1.88 倍就跨過門檻 1，金色要 2.10 倍）。
  - 換站交叉淡入淡出時，交疊處可能先冒出亮點，設定門檻時要留意。

### 逐步點亮、點與點雲

- **逐步點亮**（例如終章路線點亮）：以 instanced geometry 的 `instanceCount` 控制目前畫到第幾段，再搭配顏色控制亮度。
- **點的呈現**（點雲狀態、馬爾地夫的點狀島嶼）：另加一個 `<points>`，兩者交叉淡入淡出。點雲狀態用的是地球的陸地點，不另開一組點，細節見 `r3f-scene.md`；馬爾地夫的點狀島嶼是 `ShapeDots`：中心與半徑跟著波浪一起套用 `getNormalization`（`STATION_SHAPE_DOTS`），世界座標在 `STATION_WORLD_DOTS`；自訂 shader 的軟點，以世界單位定大小，亮度直接用 `getLineMix` 的形狀亮度，所以與形狀同時亮起、同時熄滅。
  - 線與點**共用同一份形變結果 `Float32Array`**，但各自每幀寫入自己既有的 buffer。
  - `Line2` 是交錯格式（每段 start、end 共 6 個 float），`<points>` 是一般的 position 陣列，兩者不能共用同一個 buffer。
- **目前沒有 GPU 飄動**：點雲的位置由 CPU 的 `moveDots` 每幀寫進 position buffer，不用自訂 shader。若之後要加緩慢飄動（單元 15 早期做過的 GPU 版），需遵守下一條。
- **點雲飄動**若以自訂 shader 在 GPU 上計算，CPU 端的形變座標不知道這個偏移。
  - 飄動幅度必須用 uniform（`uDriftAmount`）控制：線與點交叉淡入淡出期間設為 0，完全進入點雲狀態後才漸漸增加；減少動態效果模式下固定為 0。
- **減少動態效果不畫進場線**：每個形狀另存一份 `dimmingWithoutLeadIn`（`data/line.ts`），進場線範圍的亮度係數為 0（Max 混色下黑色看不見），`VisibleLine` 依設定從兩份陣列選一份，不重建形狀；同時略過飛行中的站與站線色混合。

### Bloom

- **Bloom 只作用於發光元素**：線與點的顏色設為超過 1.0（HDR），Bloom 的 `luminanceThreshold` 設在 1 附近，背景與文字不受光暈影響。
  - 前提是 `EffectComposer` 使用浮點 frame buffer（`frameBufferType` 為 HalfFloat），否則超過 1.0 的顏色會被截斷。
  - 門檻比的是 Rec.709 亮度（`0.2126 R + 0.7152 G + 0.0722 B`，線性值），不是單一 channel。
- **材質關閉 `toneMapped`**：讓材質一律輸出原始 HDR 值，tone mapping 只在效果鏈最後做一次，畫面不因 composer 是否掛載而改變。
  - 這**不是** Bloom 拿到 HDR 值的前提：composer 掛載時把 `renderer.toneMapping` 設成 `NoToneMapping`，場景又畫到 render target，three 本來就不在材質中套用 tone mapping（單元 12 實測：composer 掛載時切換 `toneMapped` 畫面沒有差別）。
  - 切換 `toneMapped` 不需要 `material.needsUpdate`：renderer 每次 draw 都重新判斷 tone mapping，值不同時自動換用對應的 program variant。
- **光暈維持單色**（2026-12-13 定案）：Bloom 用線本身的顏色暈開；不做設計稿 `glowStroke` 的 `accent` 外圈（需要第二條線或改寫 `LineMaterial` 的 shader）。`accent` 只用在站點標記、流光頭與馬爾地夫的島嶼點。
- **不加 tone mapping**（2026-12-13 定案）：沒有 tone mapping 時，超過 1 的金色 R、G 都截在 1，色相偏向檸檬黃（實測麥加最亮處 rgb(255, 255, 141)）。Neutral `<ToneMapping>` 能保留金色（rgb(252, 209, 143)），但線與光暈整體變暗，加上 `StationStops` 的遮罩後更明顯，看過對照圖後決定不加。若之後要調金色，改線的顏色，不改效果鏈。

### 線寬與 shader 預熱

- **線寬**：抽象空間使用 `worldUnits: true`（近粗遠細的透視感）；地球模式使用像素寬（避免拉遠時線細到看不見）。
  - 兩者的切換時機放在「點雲」狀態，此時線已淡出，切換不會被察覺。
- `worldUnits` 以 shader `#define` 實作，切換會觸發 shader 重新編譯，手機上可能卡頓。
  - 因此準備**兩個 `LineMaterial`**（像素寬、world units 各一），切換時只替換 `line.material`，不修改既有材質的 `worldUnits`。
  - three 依材質快取 program（每個材質一個 `programs` Map，dispose 時才釋放），所以只有**第一次**畫某個材質時會卡：單元 13 在 CPU 4x slowdown 下約 11–47 ms，等待集中在 `getProgramInfoLog`（Chrome 在背景編譯，第一次查詢狀態時才同步等待）。
- **以 warm-up render 預熱 shader**，不使用 `gl.compile()`：`compile` 只走訪場景中可見的物件，閒置的材質不會被編譯；且有 postprocessing 時場景畫到離屏 render target，tone mapping 與色彩空間設定不同，在 composer 外編譯的 program 可能對不上。
  - 做法是在載入動畫遮住畫面期間，透過正常的 postprocessing 流程，讓每種材質（兩個 `LineMaterial`、`<points>` 材質等）實際渲染一幀。
  - 時序：composer 的 `useFrame` priority 是 1，比預設的 0 晚。在 priority 0 的回呼裡第 N 幀換上材質，同一個 tick 就被畫出，第 N+1 幀即可視為已編譯。結束時換回目前的模式，不寫死。
  - 材質必須真的被畫到，`visible = false` 的物件會被略過、不會編譯，所以照常畫、由遮罩擋住。遮罩同時擋住互動，避免 warm-up 期間被切換打斷。
