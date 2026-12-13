---
paths:
  - "src/data/timeline.ts"
  - "src/lib/timeline/**"
  - "src/lib/scroll/**"
  - "src/app/_components/{SkipButton,StationNav,StationStops,JumpMask,ScrollHint}.tsx"
---

# 時間軸

紅線在 CLAUDE.md「時間軸」；改規則時兩邊一起改，細節以這份為準。

## 資料與區間

- `src/data/timeline.ts` 定義每一站對應的 progress 區間，鏡頭、`stationIndex`、SKIP、導覽、形變節奏都從這裡讀取，**不可在其他模組另寫一份數字**。
- 內容包含：
  - **飛行段**與**停留段**（停留段鏡頭減速或停住，讓形狀完整呈現）。
  - 停留段內「路徑段 → 點雲 → 形狀 → 點雲 → 路徑段」各階段的子區間。
  - 每站形狀在世界座標中的擺放位置與朝向（`normalize` 只負責置中到原點並縮放到單位球，擺到鏡頭前方與各站的大小由這裡決定）。
  - **終章區間**，寫法與各站一致：「地球路線 → 點雲 → 《Rihla》書法」。
    - 書法放在**鏡頭與地球之間**（避免被遮擋球擋住），同時讓地球的點淡出。
    - 書法使用**像素寬**材質（正面朝向鏡頭，筆畫寬度均勻如霓虹燈管，且與地球模式相同，不需切換材質）。
- **資料只寫相對權重** `{ id, flight, dwell }`，各區間的 progress 邊界由純函式換算，資料中不寫邊界。
- 換算函式須正確處理長度為 0 的區間，並有單元測試。
- 每站固定「先飛行、後停留」，progress = 1 為最後一站停留段的結尾。
  - 目前的設計是 progress = 0 時停在第 0 站（第 0 站的 `flight` 為 0），但這只是資料的選擇，不是不變條件：第 0 站的 `flight` 可調成非 0，此時開場即為飛往第 0 站，`stationIndex` 仍為 0。
- 序言與總結是第 0 站與最後一站的停留段內容，不是獨立段落。`stationIndex` 固定為 0 到站數 − 1，沒有「不在任何一站」的情況。
- **站點資料一律用 id 查詢**：站點順序只由 `timeline.ts` 決定；文案（`messages/*.json` 的 key）、配色、形狀、引言一律以站點 id 查詢，不可用 index，插入新站時才不會整排錯開。
  - 以測試檢查 timeline 中每個 id 都能在 `stops.ts` 找到對應資料。

## 減少動態效果的區間

- `src/lib/timeline/reduced.ts` 的 `buildReducedRanges` 與 `compileReducedDwell` 把 `STATION_RANGES` 與各站停留序列**推導**成簡化版（`STATION_REDUCED_RANGES`、`STATION_REDUCED_DWELLS`），**不另寫一份數字**，調整權重或序列時兩種模式一起動。
  - 區間：每站從自己飛行的中點開始，到下一站飛行的中點結束，飛行長度為 0（第一站從自己的 `flightStart` 開始）。中點正是 `getReducedRail` 換站的時刻，所以換站時前一站最後的畫面留到淡出結束，新一站在淡入時已就位。
  - 停留段：只保留序列中的持續步驟，點雲與路徑全部拿掉；兩個不同的持續步驟之間（非斯的地球到書法）以權重 0 的步驟直接切換。
- 場景元件一律經 `useLineTransition`（`src/hooks/`）取得轉場，它依 `usePrefersReducedMotion` 選完整版或簡化版，`getLineTransition` 本身不認識簡化版。簡化版的 `stationIndex` 在飛行中點才換，與 store 的 `stationIndex`（飛行開始就換）不同，場景元件用轉場的值，不用 store 的。

## 敘事文字與成形點

- **敘事文字只在停留段顯示**：到站（`flightEnd`）才逐行淡入，離開停留段（`dwellEnd`）時淡出，飛行期間不顯示。
  - 理由：停留段是形狀完整呈現的時刻，文字與形狀一起出現；飛行中鏡頭在移動，不適合閱讀；也避免還在途中就先看到下一站的內容。
  - SKIP 與導覽的落點是各站的**成形點**（`STATION_LANDINGS`，見下方），文字在此之前已開始進場。
- **成形點**：停留序列中第一個持續步驟（`from === to`）的起點，由 `getSettleFraction` 從序列推導、`getLandingProgress` 換算成 progress，形狀（或地球）此時已完整呈現。
  - 落在 `flightEnd` 時線仍是路徑段，形狀要到停留段約 1/3 才成形。
  - 丹吉爾以持續步驟開場，成形點即 `flightEnd`。
- 停留在某站、尚未到成形點時，SKIP 與導覽點同一站都會前進到該站的成形點；已過成形點時，導覽點同一站不動作（`getJumpMode` 回傳 `none`）。
- `stationIndex` 的範圍是 `[flightStart, dwellEnd)`，**從飛往該站的那一刻就已切換**，因此文字層不可只看 `stationIndex` 決定顯示，必須判斷是否在停留段。
- 判斷由時間軸的純函式提供（例如回傳「停留中的站點 id，飛行中為 `null`」），元件不自行比較邊界。
  - 文字層以 selector 讀取這個值，只在進出停留段時重新渲染；值為 `null` 時不渲染內容，由 `AnimatePresence` 播放退場。

## 文字層的遮罩

`StationStops` 在文字後面放一層由下往上的漸層遮罩（`station-background`），壓暗文字背後的進場線，讓文字好讀。不用 blur：它每幀都要重畫。

- **直式（手機）**：全寬。文字與形狀、進場線上下重疊。
- **橫式（桌機）**：形狀在文字旁邊（`SHAPE_FRAMING.landscape`），全寬遮罩會把形狀下半部壓到約一半亮度（撒馬爾罕下緣 211 → 97）。遮罩以 `mask-*` 在文字欄結尾（`4vw + 36rem`，即容器的 inset 加 `max-w-xl`）之後 6rem 內淡出，形狀維持全亮。
  - 改文字欄的寬度或 inset 時，遮罩的兩個長度要一起改。
  - 代價：桌機的進場線不再被壓暗，會以 `LEAD_IN_BRIGHTNESS` 的亮度穿過底部站點列。
- 終章的遮罩維持全寬：總結置中，壓在地球上。

## 捲動落點的像素偏移

`src/lib/scroll/driver.ts` 的 `scrollToProgress` 是唯一把 progress 換算成像素的地方。瀏覽器把捲動位置對齊到實體像素，落點可能比目標（成形點或 `flightEnd`）少不到 1 px 而停在前一個狀態，因此目標往停留段偏 1 CSS px（`DWELL_SIDE_BIAS_PX`），以 `lenis.limit` 夾住上限，progress 為 0 時不偏移。元件不可自行呼叫 `lenis.scrollTo` 換算像素。
