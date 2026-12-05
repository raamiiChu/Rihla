import { Ar, Code } from "@/app/lab/_components";
import type { Unit12Content } from "./types";

const content: Unit12Content = {
  intro: (
    <>
      讓單元 11 的線真正發光：場景先畫到離屏的 render target，再由 Bloom
      把亮度超過門檻的部分暈開。只讓線發光的做法是讓線的顏色超過 1.0，門檻設在 1
      附近，背景與其他元素就不受影響。
    </>
  ),
  demoCaption:
    "دهلي（已隱藏跳線）與 {8/3} 星形交疊。上方切換 Bloom 與 toneMapped，下方調整線的亮度倍數與 Bloom 的三個參數。",
  demoLabels: {
    bloom: "Bloom",
    toneMapped: "toneMapped",
    toneMapping: "Tone mapping",
    brightness: "亮度倍數",
    threshold: "門檻",
    intensity: "強度",
    radius: "半徑",
  },
  steps: [
    {
      id: "effects",
      title: (
        <>
          加上 <Code>EffectComposer</Code> 與 <Code>Bloom</Code>，確認{" "}
          <Code>frameBufferType</Code> 是 HalfFloat
        </>
      ),
      done: true,
    },
    {
      id: "hdr",
      title: "把線的顏色乘上亮度倍數。門檻為 1 時，金色約在 2.1 倍開始發光",
      done: true,
    },
    {
      id: "params",
      title: (
        <>
          用滑桿調整門檻、強度、半徑，<strong>不重建</strong> Bloom
        </>
      ),
      done: true,
    },
    {
      id: "overlap",
      title: (
        <>
          觀察 <Ar>دهلي</Ar> 與星形交疊處的亮度與顏色
        </>
      ),
      done: true,
    },
    {
      id: "tone-mapped",
      title: (
        <>
          切換材質的 <Code>toneMapped</Code>，觀察有沒有差別並說明原因
        </>
      ),
      done: true,
    },
  ],
  apiTable: {
    title: "新的 API",
    intro: (
      <>
        Bloom 分三步：挑出亮的像素 → 模糊 → 加回原圖。預設值以已安裝的{" "}
        <Code>@react-three/postprocessing</Code> 3.2.2 與{" "}
        <Code>postprocessing</Code> 6.39.6 為準。
      </>
    ),
    caption: "EffectComposer 與 Bloom 的參數、作用與預設值",
    columns: { api: "API", role: "作用", fallback: "預設" },
    rows: {
      effectComposer:
        "接管這個 Canvas 的 render：場景先畫到離屏 render target，套用裡面的效果後輸出到螢幕。掛載期間把 renderer 的 toneMapping 設成 NoToneMapping",
      frameBufferType:
        "離屏 render target 的格式。8-bit 存到 1 就截斷；HalfFloat 能存大於 1 的值",
      luminanceThreshold: "挑選：亮度超過這個值的像素才發光",
      luminanceSmoothing: "挑選：門檻附近漸變，不是一刀切",
      intensity: "加回：光暈的倍數，不影響哪些像素發光",
      radius: "模糊：光暈擴散的範圍（0–1）",
      mipmapBlur:
        "模糊的方法：一層層縮小再放大疊回去，快且自然。關閉時，調整 radius 沒有效果",
    },
  },
  toneMapping: {
    title: "Tone mapping",
    intro: (
      <>
        shader 算出的是沒有上限的線性亮度：被太陽照到的白牆可能是
        5，燈泡的核心可能是 50，這個單元的線是 2–4。螢幕每個 channel 卻只能顯示
        0–1。tone mapping 用一條平滑的曲線把 0–∞ 壓進
        0–1：暗部幾乎不變，亮部逐漸逼近 1。直接截斷時，白牆與燈泡都變成
        1，看不出差別，且每個 channel 各自截斷會破壞比例、色相偏白。
      </>
    ),
    caption: "three 0.187 提供的 tone mapping 曲線與特性",
    columns: { constant: "常數", character: "特性" },
    rows: {
      none: "不做，等於直接截斷",
      linear: "乘上曝光值後截斷",
      reinhard: "x / (1 + x)，平緩，整體偏灰",
      aces: "對比強，很亮的顏色會變淡、偏白，像照片過曝。R3F 的預設值",
      agx: "較新，亮部的色相保持得比 ACES 好。整條曲線都會調整、對比較低，強光自然褪成白色，像底片。常用於寫實場景（Blender 的預設）",
      neutral:
        "Khronos PBR Neutral，盡量不改變色相：被白光照亮時，顯示出來的顏色要盡量等於原色。常用於電商的 3D 商品展示設計，大部分顏色原樣保留，只壓縮很亮的部分",
    },
    terms: [
      {
        title: "three 什麼時候套用",
        body: (
          <>
            在材質自己的 fragment shader 裡，要同時符合：材質的{" "}
            <Code>toneMapped</Code> 為 <Code>true</Code>、正在畫到螢幕（不是
            render target）、<Code>renderer.toneMapping</Code> 不是{" "}
            <Code>NoToneMapping</Code>（<Code>WebGLPrograms.js</Code> 第 178–188
            行）。
          </>
        ),
      },
      {
        title: "不是色彩空間轉換",
        body: "順序是：線性 HDR → tone mapping → 0–1 線性 → sRGB 編碼 → 螢幕。sRGB 編碼是另一個步驟。",
      },
      {
        title: "為什麼要在 Bloom 之後",
        body: "Bloom 靠亮度大於 1 挑出發光的部分。材質先把顏色壓進 0–1，就沒有像素大於 1，Bloom 什麼都挑不到。所以 tone mapping 要在 Bloom 之後、對整張畫面做一次，不在每個材質裡做。",
      },
    ],
    cases: {
      intro: (
        <>
          切換材質的 <Code>toneMapped</Code>
          只改變第一個條件。亮度倍數 3 時實測四種組合：Bloom
          開時切換沒有差別，composer 讓另外兩個條件都不成立，Bloom 拿到 HDR
          值靠的是 composer，不是材質的設定。
        </>
      ),
      caption: "Bloom 與 toneMapped 的四種組合，以及 three 的另外兩個條件",
      columns: {
        screen: "畫到螢幕",
        renderer: "renderer.toneMapping",
        result: "結果",
      },
      rows: {
        bloomOnTrue: "不做 tone mapping，HDR 原值進入 Bloom",
        bloomOnFalse: "同上，畫面沒有差別",
        bloomOffTrue: "ACES：很亮的顏色褪色，偏白",
        bloomOffFalse:
          "直接截斷：(2.08, 1.34, 0.43) 截成 (1, 1, 0.43)，金色變淡黃",
      },
    },
  },
  overlap: {
    title: "交疊處",
    intro: (
      <>
        亮度以 Rec.709 加權計算：
        <Code>0.2126 R + 0.7152 G + 0.0722 B</Code>
        。亮度倍數乘上去後，亮度超過門檻 1 才發光，所以開始發光的倍數是 1 ÷
        亮度。Max 混色下，交疊處每個 channel 各取兩條線中較大的值。
      </>
    ),
    caption: "亮度倍數為 1 時的線性值，以及門檻為 1 時開始發光的倍數",
    columns: { line: "線", luminance: "亮度", multiplier: "開始發光" },
    rows: {
      gold: (
        <>
          金色（<Ar>دهلي</Ar>）
        </>
      ),
      teal: "青色（星形）",
      max: "交疊處（Max）",
      additive: "交疊處（若用 additive）",
    },
    terms: [
      {
        title: "交疊處比兩條線都亮",
        body: "交疊處湊到金色的 R 與青色的 B，亮度比兩條線都高。門檻為 1、亮度倍數由小往大拉時：1.88 倍以下都不發光；1.88–2.10 只有交疊處發光；2.10–2.53 加上金色；2.53 以上星形也發光。實測與預測一致。",
      },
      {
        title: "顏色是淡粉紫，發光時卻是白色",
        body: "線性值換成 sRGB 約為 (0.86, 0.72, 0.79)，是帶紫的粉色，亮度倍數為 1 時放大可以看到。1.88 倍時交疊處是 (1.30, 0.90, 1.10)，composer 沒有 tone mapping，輸出時 R、B 截在 1，再加上 Bloom 疊回的光暈，看起來接近白色。",
      },
      {
        title: "其他混色模式",
        body: (
          <>
            Additive blending 會把兩條線相加，亮度 0.872，1.15 倍就發光，比 Max
            早很多。Normal 只顯示最後畫的青色那條線：three
            會把透明物件由遠到近排序，深度相同時才照建立順序，這裡星形在後，所以是青色（p.s.
            要明確控制順序要用 <Code>renderOrder</Code>）。
          </>
        ),
      },
      {
        title: "對正式網站的意義",
        body: "同一站的線同色，交疊不會變亮（max(金, 金) = 金）。不同顏色交疊時（例如換站交叉淡入淡出的瞬間），交疊處會比兩條線都亮，可能先冒出亮點，設定門檻時要留意。",
      },
    ],
  },
  concepts: [
    {
      title: "Postprocessing：先畫到離屏，再加效果",
      body: (
        <>
          <Code>EffectComposer</Code> 先把場景畫到一張離屏的 render
          target（不是螢幕），再讓效果讀這張圖、輸出到螢幕。
        </>
      ),
    },
    {
      title: "離屏的 render target",
      body: (
        <>
          GPU
          上的一張圖（texture），用來代替螢幕當畫布。場景先畫在這張看不見的圖上，效果再把它當成輸入讀取、加工，最後才輸出到螢幕。「離屏」就是不直接顯示在螢幕上。
          <Code>frameBufferType</Code> 決定這張圖每個像素用什麼格式儲存。
        </>
      ),
    },
    {
      title: "HDR（High Dynamic Range）",
      body: "亮度範圍超過 0–1 的顏色。螢幕能顯示的是 LDR（0–1），HDR 的值要先存在浮點格式裡，經過 tone mapping 或截斷才能顯示。這個單元把線的顏色乘到 2–4，就是在製造 HDR 的值，讓 Bloom 能把它挑出來。",
    },
    {
      title: "為什麼顏色要超過 1.0",
      body: "門檻設在 1 附近時，只有亮度超過 1 的像素會被取出來暈開。背景、文字與其他元素都不超過 1，就不受影響；要發光的線則把顏色乘上大於 1 的倍數。8-bit 的 render target 存到 1 就截斷，所以要用 HalfFloat。",
    },
    {
      title: "亮度以 Rec.709 加權計算",
      body: (
        <>
          門檻比的是亮度 <Code>0.2126 R + 0.7152 G + 0.0722 B</Code>
          ，不是單一 channel。金色的線性值 (0.694, 0.445, 0.144) 亮度
          0.476，要乘上 1 ÷ 0.476 = 2.10 倍才跨過門檻 1，與實測的約 2.1
          一致；青色的星形亮度 0.396，要 2.53 倍。
        </>
      ),
    },
    {
      title: "門檻與半徑是建構子參數",
      body: (
        <>
          <Code>&lt;Bloom&gt;</Code> 把 <Code>luminanceThreshold</Code>、
          <Code>radius</Code>、<Code>mipmapBlur</Code> 等包成建構子的{" "}
          <Code>args</Code>，值一變就重建整個 effect、重新編譯 shader；只有{" "}
          <Code>intensity</Code> 是即時屬性。滑桿不可直接綁在這些 props 上。
        </>
      ),
    },
    {
      title: "EffectComposer 不改變混色",
      body: "Max 混色在每個 draw call 都照常運作，composer 只改變畫到哪裡（HalfFloat 的 render target）與最後怎麼輸出。證據：跳線橫越筆畫時沒有切出缺口，表示仍是 max(黑, 金) = 金。",
    },
    {
      title: "關掉 Bloom 變白：輸出階段的截斷",
      body: "沒有 composer 時線直接畫到畫布。toneMapped 為 true 時經過 R3F 預設的 ACES，很亮的顏色褪色、偏白；為 false 時每個 channel 各自截在 1，比例破壞，金色變淡黃。兩者都不是金色，症狀與單元 11 的 additive 相似，但發生在輸出階段，不是混色。",
    },
    {
      title: "黑色乘上倍數還是 0",
      body: "跳線寫成黑色後，亮度乘上任何倍數都是 0，門檻挑不到，開了 Bloom 也完全看不見。用顏色隱藏在 HDR 下仍然成立。",
    },
    {
      title: "待決定：保留金色",
      body: (
        <>
          有 composer 時沒有 tone mapping，線的核心輸出到螢幕時仍會截在
          1、偏白（像霓虹燈管最亮的中心）。若想保留金色，在效果鏈最後加{" "}
          <Code>&lt;ToneMapping&gt;</Code>，對 Bloom
          之後的整張畫面套用。上方的下拉選單實測：Neutral
          保留金色，交疊處也回到粉紫，因為 R、G、B 乘上同一個比例；AgX
          連暗部與中間調都會調整，線整體變淡。光暈外圈同樣被映射。傾向
          Neutral，各站的帶色背景上了畫面後再確認。
        </>
      ),
    },
  ],
  pitfalls: [],
  verifications: [
    {
      id: "params",
      body: "能說明門檻、強度、半徑各自的作用，以及為什麼顏色要超過 1.0。",
    },
    {
      id: "half-float",
      body: (
        <>
          <Code>EffectComposer</Code> 的 <Code>frameBufferType</Code> 為
          HalfFloat。
        </>
      ),
    },
    {
      id: "background",
      body: "背景保持深色，不被光暈整片染亮。",
    },
    {
      id: "tone-mapped",
      body: (
        <>
          能說明 composer 掛載時切換 <Code>toneMapped</Code> 為什麼沒有差別。
        </>
      ),
    },
  ],
};

export default content;
