import { Code } from "@/app/lab/_components";
import type { Unit16Content } from "./types";

const content: Unit16Content = {
  intro: (
    <>
      系統開啟減少動態效果時，網站不需重新整理就切成簡化版：沒有慣性、沒有連續的鏡頭飛行、所有跳轉都用遮罩。這個單元寫偵測並監聽{" "}
      <Code>prefers-reduced-motion</Code> 的 hook、第二個鏡頭函式，以及重建
      Lenis 並維持每幀只有一個 <Code>lenis.raf()</Code> 呼叫者。
    </>
  ),
  demoCaption:
    "在 DevTools 的 Rendering 面板切換「Emulate CSS media feature prefers-reduced-motion」。讀數顯示目前由誰驅動 Lenis，以及各來源呼叫 raf 的次數。",
  demoLabels: {
    reducedMotion: "減少動態效果",
    on: "開啟",
    off: "關閉",
    driver: "驅動來源",
    fallback: "fallback",
    r3f: "r3f",
    duplicates: "重複呼叫",
  },
  steps: [
    { id: "hook", title: "偵測並監聽系統設定的 hook", done: true },
    {
      id: "camera",
      title: "第二個鏡頭函式：停在站上，站與站之間淡入淡出",
      done: true,
    },
    { id: "lenis", title: "重建 Lenis，即時切換驅動來源", done: true },
    {
      id: "rest",
      title: "不形變、不畫進場線、跳轉用遮罩：同一個函式，換一組參數",
      done: true,
    },
  ],
  concepts: [
    {
      title: "hook：useSyncExternalStore 搭配 matchMedia",
      body: (
        <>
          <Code>matchMedia</Code> 在 React 之外，所以{" "}
          <Code>usePrefersReducedMotion</Code> 用{" "}
          <Code>useSyncExternalStore</Code> 訂閱：<Code>subscribe</Code> 加上{" "}
          <Code>change</Code> 監聽，<Code>getSnapshot</Code> 讀{" "}
          <Code>matches</Code>。兩者都寫在模組層級讓函式身分穩定，伺服器端的值是{" "}
          <Code>false</Code>。
        </>
      ),
    },
    {
      title: "鏡頭：第二個純函式，不是在原函式裡加旗標",
      body: (
        <>
          <Code>getReducedRail</Code> 取代 <Code>getRailProgress</Code>
          。每段飛行在中點對半切：前半鏡頭留在上一站，<Code>opacity</Code> 從 1
          降到 0；後半鏡頭在這一站，<Code>opacity</Code> 升回 1
          。所以換站一定發生在 opacity 為 0 的時候。它與{" "}
          <Code>getCameraState</Code> 一樣寫進 <Code>out</Code>。
        </>
      ),
    },
    {
      title: "一片遮罩，由捲動 store 寫入",
      body: (
        <>
          <Code>ReducedFade</Code> 是夾在 Canvas 與文字層之間的全螢幕{" "}
          <Code>bg-background</Code>。它訂閱 store，把 <Code>1 − opacity</Code>{" "}
          直接寫進自己的 style，每幀不經過 re-render
          。文字層在飛行中本來就隱藏，所以遮罩只需要蓋住場景。
        </>
      ),
    },
    {
      title: "Lenis 不能切換，只能重建",
      body: (
        <>
          <Code>autoRaf</Code> 是建構時選項。<Code>SmoothScroll</Code>{" "}
          因此把設定放進 effect 的依賴：開啟時不建 Lenis，改用原生捲動（progress
          為 <Code>scrollY / (scrollHeight − innerHeight)</Code>
          ，夾在 0 到 1，頁面不能捲動時為 0）；關閉時建新的 Lenis。cleanup
          的順序不變：detach、取消訂閱、重設 store、destroy。
        </>
      ),
    },
    {
      title: "driver 記住交接",
      body: (
        <>
          原本的交接只在 Canvas 掛載時發生一次。重建的 Lenis 呼叫{" "}
          <Code>attachLenis</Code>，它固定選 fallback
          迴圈，之後沒有人再交接。現在 driver 保存收到的 <Code>addEffect</Code>
          （<Code>handoff</Code>），
          <Code>attachLenis</Code> 有它就選 R3F；Canvas 卸載時{" "}
          <Code>releaseR3f</Code> 把它清掉。原生模式沒有任何來源在跑，所以{" "}
          <Code>getDriver()</Code> 是 <Code>"none"</Code>，沒有人呼叫{" "}
          <Code>raf</Code>。
        </>
      ),
    },
    {
      title: "不形變：同一個函式，換一組區間與停留段",
      body: (
        <>
          <Code>getLineTransition</Code> 完全沒改。減少動態效果時傳給它{" "}
          <Code>STATION_REDUCED_RANGES</Code>
          （每站從一段飛行的中點到下一段的中點，沒有飛行）與{" "}
          <Code>STATION_REDUCED_DWELLS</Code>
          （每個序列只留持續步驟；非斯的地球到書法是權重 0
          的步驟，直接切換）。八個場景元件透過 <Code>useLineTransition</Code>{" "}
          讀取，它用 ref 保存設定。
        </>
      ),
    },
    {
      title: "不畫進場線：亮度係數 0",
      body: (
        <>
          Max 混色下係數 0 是黑色，看不見。每個形狀多存一份{" "}
          <Code>dimmingWithoutLeadIn</Code>，進場線範圍為 0，不需要重建形狀：
          <Code>VisibleLine</Code> 從兩份陣列選一份。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "重建的 Lenis 停在 fallback 迴圈",
      symptom: "關閉減少動態效果後，讀數顯示 fallback，r3f 的次數不再增加。",
      cause: (
        <>
          <Code>attachLenis</Code> 固定呼叫 <Code>driveWithFallback</Code>
          ，已經掛載的 Canvas 不會再交接一次。
        </>
      ),
      fix: (
        <>
          在 driver 保存 <Code>addEffect</Code>，<Code>attachLenis</Code>{" "}
          依它選擇。
        </>
      ),
    },
    {
      title: "Canvas 卸載後殘留的交接",
      symptom: "（推論，未實際看到）Canvas 消失後重建 Lenis，頁面會捲不動。",
      cause: (
        <>
          R3F 的迴圈隨最後一個 Canvas 停止，保存下來的 <Code>addEffect</Code>{" "}
          會接到一個永遠不會跑的迴圈。
        </>
      ),
      fix: (
        <>
          <Code>ScrollDriverHandoff</Code> 的 cleanup 呼叫{" "}
          <Code>releaseR3f</Code>，清掉交接並切回 fallback。
        </>
      ),
    },
    {
      title: "原生模式下 SKIP 沒反應",
      symptom: "開啟減少動態效果後，SKIP 與站點列不會捲動。",
      cause: (
        <>
          <Code>scrollToProgress</Code> 在沒有 Lenis 時直接
          return，而原生模式永遠沒有 Lenis。
        </>
      ),
      fix: (
        <>
          原生模式改呼叫 <Code>window.scrollTo</Code>（
          <Code>behavior: "instant"</Code>），維持往停留段偏 1
          px。減少動態效果下所有跳轉都是遮罩，不需要平滑捲動。
        </>
      ),
    },
    {
      title: "store 的站與線的站不同",
      symptom: "減少動態效果下，形狀旁的點會比形狀早出現。",
      cause: (
        <>
          <Code>ShapeDots</Code> 拿自己的 id 與 store 的{" "}
          <Code>stationIndex</Code>{" "}
          比，它在飛行開始時就換了；簡化版的區間在中點才換。
        </>
      ),
      fix: (
        <>
          改從 transition 讀站（<Code>_transition.stationIndex</Code>
          ），與線用同一個值。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "live",
      body: "在 DevTools 切換模擬：頁面不需重新整理就切換，讀數是 r3f → none → r3f，不會停在 fallback。",
    },
    {
      id: "one-source",
      body: "每次切換後「重複呼叫」都是 0；原生模式下 raf 次數不再增加。",
    },
    {
      id: "no-flight",
      body: "開啟 reduce 在網站上慢慢捲動：鏡頭在站與站之間完全不動，場景淡出、換站、淡入。",
    },
    {
      id: "finished",
      body: "每個停留段直接顯示完成的形狀（終章是地球，再切成書法），沒有點雲、沒有進場線；關掉模擬後全部恢復。",
    },
  ],
};

export default content;
