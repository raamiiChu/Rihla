---
paths:
  - "src/stores/**"
  - "src/lib/scroll/**"
  - "src/components/{SmoothScroll,ScrollDriverHandoff}.tsx"
---

# 捲動狀態（zustand 與 Lenis）

紅線在 CLAUDE.md「捲動狀態」；改規則時兩邊一起改，細節以這份為準。

## store 與 `isSynced`

- store 位於 `src/stores/scroll.ts`，包含 `progress`（0–1，每幀更新）與 `stationIndex`（跨站時才更新）。
  - `stationIndex` 依 `src/data/timeline.ts` 的區間計算，不可用 `progress × 站數` 粗略切分。
- **`isSynced` 區分「在開頭」與「還不知道」**：store 的初始 `progress` 是 0，在 Lenis 寫入實際位置之前（伺服器渲染、第一次 render、在中間重新整理時），0 不代表真的在開頭。
  - `isSynced` 初始為 `false`，由 `setProgress` 一併設為 `true`，不另寫 action。`progress` 維持是 `number`，不改成 `number | null`，每幀讀取的 `useFrame` 不需要處理這個狀態。
  - **文字層在同步之前不顯示內容**：判斷合併進 selector（未同步時回傳 `null`），與「飛行中」走同一條路徑，交給 `AnimatePresence` 處理，不在 `AnimatePresence` 外面提早 `return null`。
  - store 是模組層級的單例，client 端導覽不會重設。
    - `SmoothScroll` 的 cleanup 先取消訂閱，再以 `useScrollStore.setState(useScrollStore.getInitialState())` 重設，最後 `lenis.destroy()`。
    - 順序顛倒時，最後一次 `scroll` 事件可能把 `isSynced` 改回 `true`。
  - 重新整理時保留瀏覽器還原的捲動位置（不設定 `history.scrollRestoration = "manual"`），讓手機回收分頁後重新載入時不失去閱讀進度。

## Lenis 與 R3F 的驅動來源

- **Lenis 與 R3F 必須同步**：Canvas 就緒後，由 R3F 的 `addEffect` 呼叫 `lenis.raf(time)`，確保每幀固定依「更新捲動 → 寫入 store → 鏡頭讀取」的順序執行。
  - 驅動來源的切換集中在 `src/lib/scroll/driver.ts`，Lenis 的建立與寫入 store 在 `src/components/SmoothScroll.tsx`。
- **Lenis 的驅動來源有兩種，由 Canvas 狀態決定**：
  - Lenis 一律設定 `autoRaf: false`（此為建構時選項，無法在執行中切換）。
  - 自行實作一個**可取消的 fallback rAF 迴圈**負責呼叫 `lenis.raf()`。Canvas 掛載前（`dynamic` 延遲載入期間）或 WebGL 不可用時由它驅動，避免頁面無法捲動。
  - **交接由 `src/components/ScrollDriverHandoff.tsx` 負責**：每個場景的 `<Canvas>` 裡放一個 `<ScrollDriverHandoff />`。
    - 它不渲染任何東西，以 `useThree` 取得 canvas，在 `useEffect` 中取消 fallback 迴圈、改由 `addEffect` 驅動，cleanup 時切回 fallback。
    - 交接訊號是「Canvas 內的交接元件掛載」：它在 Canvas 與 renderer 建立後才掛載，連接與斷開寫在同一個 `useEffect`，React 保證卸載時一定執行 cleanup，不需要 `onCreated` 搭配 ref 保存斷開的函式。
    - 各場景的 `onCreated` 保留給其他用途。
  - WebGL context 遺失時（`webglcontextlost`，常見於手機切到背景過久），切回 fallback 迴圈；context 恢復後再交還 `addEffect`。這兩個監聽也由 `ScrollDriverHandoff` 註冊與移除。
  - `ScrollDriverHandoff` 與 `SmoothScroll` 都必須 import **同一個** driver 模組 `src/lib/scroll/driver.ts`。
    - driver 以模組層級變數保存 Lenis 實例，import 到另一份 driver（例如 lab 單元 03 的 `_utils/scrollDriver.ts`）時，該份的 Lenis 為 `null`，交接會無聲地失效。
    - 正式程式碼不可依賴 `/lab` 下的模組。
    - lab 單元 03 **刻意保留**自己的 driver、`SmoothScroll` 與 `onCreated` 交接寫法，用來展示完整邏輯並重現重複呼叫的案例，不要整併成正式模組；其他 lab 單元一律使用正式的 driver。
  - `ScrollDriverHandoff.tsx` 開頭必須有 `"use client"`：它經由 `src/components/index.ts` 被 Server Component 引入，Next.js 依 import 關係判斷邊界，沒有這個指令 `pnpm build` 會失敗。
  - **driver 記住交接**：`driveWithR3f` 保存收到的 `addEffect`（`handoff`），重建 Lenis 後 `attachLenis` 有它就回到 R3F，沒有才用 fallback；Canvas 卸載時 `ScrollDriverHandoff` 的 cleanup 呼叫 `releaseR3f()` 清掉它並切回 fallback（R3F 的迴圈隨最後一個 Canvas 停止，殘留的 `addEffect` 會接到不會跑的迴圈，頁面捲不動）。
  - 減少動態效果模式改用原生捲動：`SmoothScroll` 以 `usePrefersReducedMotion()` 為 effect 的依賴，值改變就重建。開啟時 `attachNativeScroll()`（沒有 Lenis、沒有任何驅動來源，`getDriver()` 為 `"none"`），以 `scroll` 與 `resize` 事件計算 `scrollY / (scrollHeight − innerHeight)` 寫入 store（夾在 0–1，不能捲動時為 0）；瀏覽器在 rAF 之前派發 `scroll`，執行順序不變。此模式下 `scrollToProgress` 改用 `window.scrollTo({ behavior: "instant" })`，仍偏 1 px。
  - **不變條件：任何時刻每幀只有一個來源呼叫 `lenis.raf()`**。
    - context 遺失後 R3F 迴圈是否停止需實測，切換時必須確保不會兩個來源同時呼叫。

## 讀取 store 的規則

- **`progress` 只能用 `useScrollStore.getState()` 讀取**（例如在 `useFrame` 或事件回呼中），禁止用 hook 訂閱 `progress`。
  - DOM 需要每幀跟著 `progress` 變化時（例如站點列的填色），在 `useEffect` 中以 `useScrollStore.subscribe` 訂閱，透過 ref 直接寫入 style（transient update），不經過 React re-render。cleanup 時回傳 `subscribe` 給的取消函式。
- DOM 元件只用 selector 訂閱低頻欄位，例如 `useScrollStore((s) => s.stationIndex)`。
- 禁止不帶 selector 呼叫 `useScrollStore()`；selector 需回傳多個值時使用 `useShallow`。
- store 只在 `'use client'` 元件中使用。
