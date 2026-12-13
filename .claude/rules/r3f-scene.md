---
paths:
  - "src/lib/globe/**"
  - "src/app/_components/SceneLoader.tsx"
  - "src/app/_components/Scene/**"
  - "src/app/lab/**/_components/Scene/**"
  - "scripts/build-globe.ts"
  - "scripts/lab/14-*"
---

# 3D 場景（R3F、點陣地球）

紅線在 CLAUDE.md「3D 場景」；改規則時兩邊一起改，細節以這份為準。

## 點陣地球與路線

- 地球模式與抽象模式的轉場，透過同一套點插值形變完成，不做兩個場景的硬切換。
- 點陣地球在**建置時**由 `scripts/build-globe.ts` 計算點並輸出 JSON，前端不做 point-in-polygon 判斷。
  - 以 **Fibonacci sphere** 在球面上均勻取點（經緯網格會讓點擠在兩極）。
  - 以 `d3-geo` 的 `geoContains` 篩選陸地上的點。它在球面上判斷，能正確處理跨越國際換日線的多邊形。
  - 陸地資料使用 `world-atlas` 套件的 `land-110m.json`（由 Natural Earth 轉成、專為 d3 準備的 TopoJSON），以 `topojson-client` 的 `feature()` 轉成 GeoJSON。
  - **不可直接使用一般的 Natural Earth GeoJSON**：d3-geo 的外環繞行方向與 GeoJSON 標準（RFC 7946）相反，每塊陸地都會被解讀成「整個球面減去這塊陸地」；MultiPolygon 取聯集，結果是整個球面長滿點（單元 14 實測）。
- 地球上的路線由站點與中途點組成，相鄰兩點以大圓弧（slerp）連接並抬離球面，**距離越長的弧抬得越高**，避免長弧貼著球面看不出弧度。
- **背面遮擋**：發光線與點使用 `depthWrite: false` 與 Max 混色，地球本體不會遮住背面。須在球體內放一顆略小的**不透明遮擋球**並寫入深度，線與點保持 `depthTest` 開啟，背面半球即被遮住。
  - 遮擋球設 `renderOrder={-1}`：不透明的點（未設 `transparent`）與它同組、依 `renderOrder` 由小到大繪製，點先畫又不寫深度時，正面的點會被遮擋球蓋掉（單元 14 實測）。
  - 半徑取 0.99，與半徑 1 的點保持深度差，避免 z-fighting。
  - 遮擋球使用一般混色（`NormalBlending`），會實際畫出顏色；它比「近黑太空」背景更暗，**刻意保留這個剪影作為地球的暗面**，強化點陣地球的立體感與輪廓。

### 正式版的地球（`Scene/Globe*.tsx`、`FlowHead.tsx`）

- **一個 `<group>`**（`Globe`）依 `stationIndex` 在丹吉爾與非斯兩個鏡頭停留點之間移動（`STATION_GLOBE_PLACEMENTS`）。路線則先依弧長重新取樣成 `POINT_COUNT` 再放進世界座標（`STATION_GLOBE_ROUTES`），所以可見的線不需要 group。
- **朝向**用 `getGlobeFacing(lat, lon)`：丹吉爾 (28°, 12°)、非斯 (20°, 42°)，來自設計稿。
- **陸地點同時是點雲**（`GlobePoints`、`lib/globe/dots.ts`）：同一批點，沒有另一組點雲層。離開地球時，點依距離站點的遠近（漣漪，`createRipple`）一批批散成點雲，再收到線上（路徑段或形狀，多點合一：每個線上的點疊好幾顆）；回到地球是反向。每顆點有自己的延遲，位置在地球自己的座標空間（線的世界座標以 `STATION_GLOBE_PLACEMENTS` 反推）。`getDotMotion` 決定每個步驟的起訖與可見度，每幀只在 `t` 改變時重寫 position。沒有地球的站（麥加等）也用這批點：`getShapeDotMotion` 讓點在路徑段淡出時出現在路徑上、一次散開並收到形狀上（`bulge`），形狀要等點收好（`LINE_HAND_OVER`）才亮起；座標空間用形狀的擺放位置。`GlobePoints` 與 `Globe` 是各自獨立的 group。
- **發光**：地球邊緣的光暈（`GlobeGlow`）、站點標記（`GlobeMarker`）與流光頭（`FlowHead`）都是 sprite，Max 混色、`toneMapped: false`；不用 `<points>`，因為 point 的大小不受 `camera.zoom` 影響。
- **序章不畫路線**（`GLOBE_ROUTE_BRIGHTNESS.tangier = 0`），只有丹吉爾一個亮點；路線留到終章。
- **終章路線**：依捲動逐段點亮（`getLitFraction`，非斯停留段內地球的持續步驟前 75%），沒亮的段落 0.3 倍亮度；全亮後依時間播流光（`getFlowHead`，不跟捲動、減少動態效果時不播）。非斯標記要等點亮到終點才出現。
- 路線依弧長重新取樣，所以第 i 段約在弧長的 `i / 段數`；流光與點亮都靠這一點，不另算累計弧長。

### 繁星（`Scene/StarField.tsx`）

- 設計稿 `backdrop()` 的星點：固定種子（`STAR_FIELD`）撒在螢幕上的 180 顆，亮度壓在 Bloom 門檻下。是**螢幕空間**的靜態層（頂點 shader 直接寫 clip space），不受鏡頭、zoom、偏移投影影響，也不隨捲動變化，所以減少動態效果時不需處理。
- Max 混色、不寫深度、**深度測試保留**（`renderOrder` −2）：地球的遮擋球會擋住它背後的星。
- 每站背景色相同的星色，不隨站點換色（設計稿也是）。

## R3F 與 Next.js 的陷阱

- 含 `<Canvas>` 的元件必須是 client component。
  - `dynamic(..., { ssr: false })` 只能在 client component 中呼叫（Next.js 15 起在 Server Component 中會報錯）：建立一個 `'use client'` 包裝元件，在其中呼叫 `dynamic` 載入場景，`page.tsx` 再引入這個包裝元件。
- **3D 元件不可依賴 locale**：不可把 locale 當作 `<Canvas>` 或場景元件的 `key` 或 props，避免切換語言時場景重建。需要書寫方向時用 `useDocumentDirection`（讀 `<html dir>`），見 `camera.md`。
- **`<threeLine>` 必須先 `extend({ ThreeLine: Line })`**：R3F 9.8.2 只在建立物件時去掉 `three` 前綴，更新時（`commitUpdate`）直接以 `threeLine` 查 catalogue，第一次 render 正常，元件一 re-render 就丟出「ThreeLine is not part of the THREE namespace」，並連鎖引發 `removeChild` 等錯誤。
  - `extend` 寫在使用 `<threeLine>` 的檔案的模組層級，不可寫在 `page.tsx`（Server Component 的程式碼不會進入瀏覽器）。
- **`<shaderMaterial uniforms={…}>` 的 uniforms 會被複製**：R3F 9.8.2 的 `applyProps` 對 `ShaderMaterial` 的 `uniforms` 特別處理，把每個 uniform 以 `Object.assign` 或 `{ ...uniform }` 複製進材質自己的 `material.uniforms`，不沿用傳入的物件。
  - 每幀改 `.value = …` 必須寫進 `material.uniforms`（以 ref 取得材質），寫進 `useMemo` 的那份不會進到 shader。
  - `Color`、`Vector3` 這類物件被兩邊共用，原地修改（`.copy()`）碰巧有效，所以顏色正常、數值不動時很難察覺（早期的單元 15（GPU 飄動版）實測：`uColor` 正常淡入淡出，`uTime`、`uDriftAmount` 一直是初始值）。
  - 代價是 `material.uniforms.xxx.value` 的型別為 `any`。
- **改了 GLSL 字串不會重新編譯**：Fast Refresh 只把新字串指派給 `material.vertexShader`，R3F 不設 `needsUpdate`，three 只在 `material.version` 改變時換 program（讀原始碼的推論，未實測）。lab 中改 shader 後重新整理頁面。
- **drei 的 `GizmoHelper`（以及 `<Hud>`）會接管 render**：它以 `useFrame(..., 1)` 自行呼叫 `gl.render`，priority 大於 0 也會停止 R3F 的自動 render。
  - 只用於 lab 除錯，**不可與 `EffectComposer` 同時使用**，否則場景會繞過 postprocessing 直接畫到螢幕上。
- 依賴資料的幾何需要在執行中整組替換時（例如切換軌道），以 `key` 重新掛載子樹，讓 R3F 釋放舊的 geometry，不在原處更新 buffer。逐幀變化的資料（例如可見的線）則依「線的繪製」直接寫入既有 buffer。
- 頁面上需要自行處理滾輪的區域（例如 lab 的 OrbitControls）加上 `data-lenis-prevent`，Lenis 會忽略該元素發出的事件。
  - Lenis 以 `hasAttribute` 判斷，React 對 `data-*` 屬性傳 `false` 會輸出成字串 `"false"`（屬性仍存在），不需要時必須傳 `undefined`。
