---
paths:
  - "src/lib/camera/**"
  - "src/data/rail.ts"
  - "src/app/_components/Scene/RailCamera.tsx"
  - "src/app/lab/**/Scene/*Camera*.tsx"
---

# 鏡頭

紅線在 CLAUDE.md「鏡頭」；改規則時兩邊一起改，細節以這份為準。實測過程見 lab 單元 04 的筆記。

## 純函式與查找表

- 「進度 → 鏡頭狀態」寫成**純函式**（位於 `src/lib/camera/`），輸入 progress，輸出位置、朝向等狀態。
  - **不可依賴 React 與 scene graph 物件**（camera、mesh），**可以**使用 three 的數學類別（`Vector3`、`Curve`、`Quaternion`、`CatmullRomCurve3`）。
- 鏡頭軌道在初始化時預先算成密集的查找表（`Float32Array`），每幀只做線性插值，不在每幀呼叫 `getPointAt`。
- `getCameraState(progress, lut, out)` 把結果寫進呼叫端準備的 `out` 並回傳，**`out` 為必填，不提供預設值**：預設參數每次呼叫都會重新求值，每幀都會配置物件。
- `prefers-reduced-motion` 的簡化版是第二個純函式，不是在原函式裡加旗標：`src/lib/camera/reduced.ts` 的 `getReducedRail(progress, ranges, positions, out)` 取代 `getRailProgress`。
  - 鏡頭不連續飛行：每段飛行在中點對半切，前半留在上一站、`opacity` 從 1 線性降到 0，後半在這一站、`opacity` 升回 1，所以換站一定發生在 `opacity` 為 0 的時候。停留段與長度為 0 的飛行，`opacity` 為 1。
  - 淡入淡出由 `ReducedFade`（`src/app/_components/`）負責：全螢幕 `bg-background` 遮罩，夾在 Canvas 與文字層之間，以 `useScrollStore.subscribe` 直接寫 `1 − opacity` 到 style，不經過 re-render。
  - `RailCamera` 以 ref 讀 `usePrefersReducedMotion` 的值，在 `useFrame` 裡二選一；`out`（`createReducedRail()`）建在模組層級。

## 朝向：parallel transport 與 levelling

鏡頭朝向不可用固定 up 向量 `(0, 1, 0)` 搭配 `lookAt`（軌道接近垂直時會突然翻轉），改用 parallel transport 沿軌道連續傳遞 up 向量，並一併存進查找表。實作與測試在 `src/lib/camera/rail.ts`，實測過程記錄在 lab 單元 04 的筆記：

- 每一步以 `Quaternion.setFromUnitVectors(上一個 tangent, 這個 tangent)` 旋轉 up，再以 Gram–Schmidt 扣掉 up 在 tangent 上的分量並 normalise。
  - 只做投影不旋轉是近似，取樣變稀時結果會漂移。
- 查找表裡的 up 必須與 tangent 垂直。
  - 初始 up 為世界 up 對第一個 tangent 做 Gram–Schmidt；第一個 tangent 不可接近垂直。
- **Levelling**：parallel transport 只保證連續、不保證朝上，路徑不在同一平面時會殘留傾斜（holonomy）。
  - 建表時每一步把 up 往「世界 up 對 tangent 做 Gram–Schmidt」的方向 lerp 一點，比例為三者相乘：
    - 距離 `1 − e^(−rate × 步長)`。
    - 垂直門檻（軌道越陡越少，接近垂直時為 0）。
    - 正立門檻（`up · target` 不夠大時為 0，避免把頭朝下的鏡頭扳正而再翻一次）。
  - `getCameraState` 不需要知道 levelling。
- **速率一律依弧長計算，不依取樣點**：結果不可隨查找表的取樣數改變。
- 測試把純傳遞（`levelingRate: 0`，檢查「up 轉的角度不超過 forward」）與 levelling（出口回正、與取樣數無關、迴圈頂點維持頭朝下）分開。
- 不使用 three 的 `computeFrenetFrames`：它的實作雖是 parallel transport，但初始 normal 依 tangent 最小分量軸選取、可能朝下，且一次算完整組，無法在每一步之間插入 levelling。

## 依視窗比例構圖

- 桌機的形狀偏向文字的另一側，手機直式（`h > w`）在上半部，目標值寫在 `timeline.ts` 的 `SHAPE_FRAMING`，不在文件中重複。個別站可在 `SHAPE_FRAMING_OVERRIDES` 另設（目前有德里、泉州、廷巴克圖的手機直式，以及非斯），原因是形狀在手機上會碰到下方的年份。
- **以偏移投影實作，不搬動世界座標**：形狀放在鏡頭光軸上，`src/lib/camera/framing.ts` 的純函式 `getFraming` 算出中心與 `zoom`、`getViewOffset` 換算 `setViewOffset` 的偏移，`RailCamera` 在畫布尺寸改變時套用。
  - 理由：擺放位置、鏡頭軌道與進場線都不需重算，消失點跟著偏移也符合設計稿的飛行構圖。
  - 代價是飛行段的視野一併縮放。
- **地球沿用同一套，偏移量隨 progress 插值**（`RailCamera` 每幀依 `getGlobeCamera` 的三個比例，在地球自己的構圖、`GLOBE_DIVE_FRAMING`、`GLOBE_ARRIVAL_FRAMING` 與 `SHAPE_FRAMING` 之間 `lerpFraming`；沒變時不重建投影）。
  - 序章地球桌機中心 (0.64w, 0.5h)、半徑 `0.4 × min(w, h)`；終章中心 (0.5w, 0.36h)、半徑 `0.33 × min(w, h)`，來自設計稿。
  - **地球放得小再用 zoom 放大**（`GLOBE_PLACEMENT.heightFraction` 0.25）：球半徑佔視野高度的比例越大，透視越強，球會「鼓向讀者」、特徵被推向邊緣（設計稿是正交投影）；放小再放大，畫面大小相同、透視趨近設計稿。
  - 俯衝（離開地球）：鏡頭先貼近放大的地球（dive）、點散開，點雲成形後才回到形狀構圖。回到地球（終章）是反向：從 arrival 構圖拉遠，點聚攏。
  - 快取要同時看三個比例與 `stationIndex`：一次跳轉可能從一顆全權重的地球直接到另一顆。
- **RTL 鏡像**（阿拉伯文版）：`getFraming` 以 `1 − center.x` 鏡像，形狀與地球移到左側；直式的中心是 0.5，不受影響。
  - 方向從 `<html dir>` 讀（`useDocumentDirection`，MutationObserver），不讀 locale：3D 不可依賴 locale。`RailCamera` 把它存進 ref，`useFrame` 讀 ref，不重建場景。
  - 兩個方向的構圖都預先算好（`buildFramings`），切換語言時以 `MIRROR_RATE` 平滑滑到另一側；減少動態效果時直接切換；第一幀直接採用頁面的方向，不滑動。
  - 只鏡像構圖，不鏡像 3D 本身：書法與地球不可左右翻轉。
