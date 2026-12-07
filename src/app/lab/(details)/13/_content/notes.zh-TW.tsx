import { Code } from "@/app/lab/_components";
import type { Unit13Content } from "./types";

const content: Unit13Content = {
  intro: (
    <>
      <Code>LineMaterial</Code> 的線寬有兩種單位：像素寬遠近一樣粗，
      <Code>worldUnits</Code> 近粗遠細。正式網站在地球模式用像素寬、抽象空間用
      world units，切換時不能卡頓。這個單元比較兩種切換做法，並以 warm-up render
      預熱 shader。
    </>
  ),
  demoCaption:
    "一條從鏡頭前方延伸到遠方的線，已套用單元 12 的 Max 混色與 Bloom。上方切換像素寬與 world units。",
  demoLabels: {
    pixel: "像素寬",
    world: "World units",
  },
  steps: [
    {
      id: "compare",
      title: "觀察兩種線寬模式在遠近的差別",
      done: true,
    },
    {
      id: "one-material",
      title: (
        <>
          做法一：同一個材質直接改 <Code>worldUnits</Code>，用 Performance
          面板記錄切換瞬間
        </>
      ),
      done: true,
    },
    {
      id: "two-materials",
      title: (
        <>
          做法二：準備兩個材質，切換時只換 <Code>line.material</Code>
        </>
      ),
      done: true,
    },
    {
      id: "warm-up",
      title: "在遮罩蓋住畫面時，透過 composer 讓兩個材質各畫一幀",
      done: true,
    },
    {
      id: "resize",
      title: "縮放視窗，確認兩個材質的線寬都正確",
      done: true,
    },
  ],
  concepts: [
    {
      title: "兩種線寬的意思",
      body: (
        <>
          像素寬的 <Code>linewidth</Code> 是 CSS
          像素，在螢幕空間推開，遠近一樣粗；
          <Code>worldUnits</Code> 的 <Code>linewidth</Code>{" "}
          是場景長度，在相機空間推開後才投影，近粗遠細。同一個數字意思不同，所以切換時{" "}
          <Code>linewidth</Code> 也要換。
        </>
      ),
    },
    {
      title: "worldUnits 是 #define",
      body: (
        <>
          setter 會加上或刪掉 <Code>defines.WORLD_UNITS</Code>，並自己設定{" "}
          <Code>needsUpdate</Code>（LineMaterial.js 524–542）。define
          不同就是另一個 shader program，要重新編譯、連結。
        </>
      ),
    },
    {
      title: "program 依材質快取",
      body: (
        <>
          每個材質有自己的 <Code>programs</Code> Map，key 是{" "}
          <Code>programCacheKey</Code>（WebGLRenderer.js 2241–2275），只在材質
          dispose
          時釋放。所以「做法一」只有在第一次切到別的模式會卡，之後來回切換直接拿現成的
          program。
        </>
      ),
    },
    {
      title: "等待集中在 getProgramInfoLog",
      body: (
        <>
          three 把 shader 交給瀏覽器編譯後不會等，瀏覽器在背景慢慢編。直到 three
          第一次問「編好了沒、有沒有錯」，也就是呼叫{" "}
          <Code>getProgramInfoLog</Code>，主執行緒才非停下來等不可。所以
          Performance 裡卡住的時間都算在這個函式上；接著再問{" "}
          <Code>getProgramParameter</Code> 時已經編好了，只要 0.6 ms。
        </>
      ),
    },
    {
      title: "warm-up 的時序",
      body: (
        <>
          每一幀裡，我們的 <Code>useFrame</Code> 先跑，composer
          才把畫面畫出來（它的 priority 是 1，排在預設的 0
          後面）。所以這一幀換上的材質，這一幀就會被畫到；下一幀我們的{" "}
          <Code>useFrame</Code> 再跑時，它已經畫過，shader 也編好了。流程是：第
          1 幀換 pixel、第 2 幀換 world、第 3
          幀換回目前選的模式，並通知拿掉遮罩。
        </>
      ),
    },
    {
      title: "遮罩只負責藏",
      body: (
        <>
          編譯成本沒有消失，只是從第一次按按鈕移到載入期間。材質必須真的被畫到，
          <Code>visible = false</Code>{" "}
          的物件會被略過、不會編譯，所以照常畫，用遮罩擋住。遮罩也擋住按鈕，warm-up
          期間不會被切換打斷。
        </>
      ),
    },
    {
      title: "world units 不用 resolution",
      body: (
        <>
          像素寬用 <Code>offset /= resolution.y</Code> 把像素換成 clip
          space，一定要更新。world units 的頂點與 fragment
          分支都只用相機空間的距離，只更新 pixel 材質時 world
          的畫面沒有差別。兩個材質仍然都更新：成本很低，也不依賴 shader
          的內部寫法。
        </>
      ),
    },
    {
      title: "實測數字",
      body: "CPU 4x slowdown 下：「做法一」第一次切到 world，getProgramInfoLog 47.5 ms；「做法二」修正後第一次 11 ms，之後為 0；warm-up 後載入期間共 27.9 ms（含 Bloom），遮罩消失後的切換為 0。47.5 與 11 的差距可能來自 Chrome 的 shader 磁碟快取，所以桌機重複測量會偏低，手機首次載入的數字留到單元 16 再量。",
    },
  ],
  pitfalls: [
    {
      title: "Bottom-up 搜不到 compileShader",
      symptom: (
        <>
          在 Bottom-up 搜 <Code>compileShader</Code>、<Code>linkProgram</Code>{" "}
          都沒有結果，或只看到一列 Pointer。
        </>
      ),
      cause:
        "選到的是 Interactions 軌道的項目，Bottom-up 只列出它本身；而且 Chrome 預設不單獨列出 WebGL 原生函式，時間算在呼叫它的 JS 函式上。",
      fix: (
        <>
          在 Main 軌道拖選範圍，搜 three 的函式（<Code>getProgram</Code>、
          <Code>getUniforms</Code>）或第一個同步查詢{" "}
          <Code>getProgramInfoLog</Code>
          。只選要比較的那一段，否則是整段錄影的總和。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "no-long-task",
      body: "切換時 Performance 面板沒有 shader 編譯造成的長任務。",
    },
    {
      id: "resize",
      body: "縮放視窗後，兩個材質的線寬都正確。",
    },
  ],
};

export default content;
