import { Ar, Code } from "@/app/lab/_components";
import type { Unit11Content } from "./types";

const content: Unit11Content = {
  intro: (
    <>
      讓單元 10 的 <Ar>دهلي</Ar> 只靠顏色決定顯示：Max 混色下黑色不可見，寫入
      color buffer 就能控制每段的亮度；
      <Code>instanceCount</Code> 決定畫到第幾段；再加一個{" "}
      <Code>&lt;points&gt;</Code>，與線共用同一份點，交叉淡入淡出。課綱原本用
      additive，實作時發現線會自我疊加而偏白，改用 Max。
    </>
  ),
  demoCaption:
    "單元 10 輸出的 دهلي（2048 點）。上方按鈕切換是否隱藏跳線，下方滑桿逐步點亮，以及在線與點之間交叉淡入淡出。",
  demoLabels: {
    reveal: "點亮",
    jumpsHidden: "隱藏跳線",
    crossfade: "線 ↔ 點",
  },
  steps: [
    {
      id: "blending",
      title:
        "把線的材質改成 Max 混色（原本是 additive，見「踩過的坑」），確認背景沒有被遮住、顏色維持金色",
      done: true,
    },
    {
      id: "reveal",
      title: (
        <>
          以 <Code>instanceCount</Code> 依滑桿從頭到尾逐步點亮
        </>
      ),
      done: true,
    },
    {
      id: "dim",
      title: (
        <>
          寫入 <Code>instanceColorStart</Code> / <Code>instanceColorEnd</Code>
          ，讓中間一段（暫時的 <Code>DIMMED_RANGE</Code>，第 5
          步換成跳線）變黑消失，切換時不重建 buffer
        </>
      ),
      done: true,
    },
    {
      id: "points",
      title: (
        <>
          加一個 <Code>&lt;points&gt;</Code>
          ，與線共用同一份點，以滑桿縮放兩者的 <Code>color</Code> 交叉淡入淡出
        </>
      ),
      done: true,
    },
    {
      id: "joins",
      title: (
        <>
          以 <Code>concatPoints</Code> 的 <Code>ends</Code> 在 JSON
          加入每個輪廓的終點，隱藏書法真正的跳線，取代 <Code>DIMMED_RANGE</Code>
        </>
      ),
      done: true,
    },
  ],
  materialTable: {
    title: "材質設定",
    intro: "線與點的材質使用同一組設定。",
    caption: "線與點共用的材質屬性、設定值與理由",
    columns: {
      property: "屬性",
      value: "設定值",
      role: "作用",
      reason: "為什麼",
    },
    rows: {
      blending: {
        role: (
          <>
            選擇混色公式；<Code>CustomBlending</Code> 表示改讀材質自己的{" "}
            <Code>blendEquation</Code> 等設定
          </>
        ),
        reason: "內建的選項沒有 MAX，要自己指定",
      },
      blendEquation: {
        role: "src 與 dst 之間的運算",
        reason: "取比較亮的那個：黑色等於看不見，重疊也不會變白",
      },
      transparent: {
        role: "歸入透明物件，在不透明物件之後才畫",
        reason: "等背景畫好再畫，才有東西可以比",
      },
      depthWrite: {
        role: "是否寫入深度緩衝",
        reason: "不然後畫的線或點會被它擋住",
      },
    },
    terms: [
      {
        title: "src（source，來源）",
        body: "正在畫的這個 fragment 由 shader 算出的顏色，例如線上某個像素的金色。",
      },
      {
        title: "dst（destination，目的地）",
        body: "畫面上同一個像素已經有的顏色：背景，或先畫好的物件。混色的結果會寫回這裡，成為下一個 fragment 的 dst。",
      },
    ],
  },
  blendTable: {
    title: "Normal、Additive 與 Max",
    intro: (
      <>
        混色是 GPU 的固定流程，不在 shader 裡：fragment 的顏色 src
        與畫面上已有的 dst，依 <Code>gl.blendEquation</Code> 與{" "}
        <Code>gl.blendFunc</Code> 合成，結果在一般畫布上每個 channel 截在
        1。three 的 <Code>blending</Code> 常數就是這兩個呼叫的預設組合（
        <Code>WebGLState.setBlending</Code>
        ）。加法與 MAX 可以交換，結果與繪製順序無關；Normal 不行。
      </>
    ),
    caption: "三種混色模式的公式、黑色、自我重疊與淡出方式",
    columns: {
      mode: "設定",
      formula: "公式",
      black: "黑色",
      overlap: "自我重疊",
      fade: "淡出",
    },
    rows: {
      normal: {
        black: "蓋住後面的東西",
        overlap: "不透明時不變",
        fade: "opacity；半透明時接縫變實",
      },
      additive: {
        black: "不可見",
        overlap: "疊加，偏白",
        fade: "opacity",
      },
      max: {
        black: "不可見",
        overlap: "不變",
        fade: (
          <>
            縮放 <Code>color</Code>（忽略 opacity）
          </>
        ),
      },
    },
  },
  concepts: [
    {
      title: "Max 混色：黑色不可見，重疊不變亮",
      body: "每個 channel 取 src 與 dst 中較大的值。黑色永遠比不過背景，看起來就像不存在，顯示與隱藏因此不必另開開關，寫顏色就好；同一條線重疊多少次都一樣亮。代價是不同的線交叉時也不會變亮。",
    },
    {
      title: "Normal 為什麼不行",
      body: (
        <>
          Normal
          的黑色會蓋上去：跳線橫越筆畫時，會在金色上切出黑色缺口。要隱藏只能把 α
          設成 0，但 <Code>LineGeometry.setColors</Code> 只接受 RGB，沒有逐段
          α。淡出時半透明的段在接縫重疊，覆蓋率 1 − 0.5² = 0.75 比單段的 0.5
          更實，接縫變成一串亮點。
        </>
      ),
    },
    {
      title: "color buffer 控制每一段",
      body: (
        <>
          <Code>Line2</Code> 每段有自己的起點與終點顏色（
          <Code>instanceColorStart</Code>、<Code>instanceColorEnd</Code>
          ），寫入它們就能逐段控制顯示、亮度與漸層。
        </>
      ),
    },
    {
      title: "instanceCount 控制畫到第幾段",
      body: (
        <>
          instanced geometry 的 <Code>instanceCount</Code> 只畫前面幾個
          instance，改一個數字就能逐步點亮，不動任何 buffer。
        </>
      ),
    },
    {
      title: "MAX 忽略 opacity，淡出改縮放 color",
      body: (
        <>
          WebGL 規定 MIN、MAX 不使用係數，α 不會進入公式。線的材質{" "}
          <Code>color</Code>{" "}
          是白色、會乘上頂點顏色，縮放它整條線就跟著變暗；點則以{" "}
          <Code>setRGB</Code> 寫入 <Code>LINE_RGB</Code>{" "}
          乘上比例的值，不修改共用的 <Code>LINE_RGB</Code>。<Code>setRGB</Code>{" "}
          預設收線性值，與 <Code>LINE_RGB</Code> 一致。
        </>
      ),
    },
    {
      title: "跳線：上一個輪廓的終點到下一個輪廓的起點",
      body: (
        <>
          JSON 的 <Code>contours</Code> 存每個輪廓在弧長上的 <Code>start</Code>{" "}
          與 <Code>end</Code>，跳線就是 <Code>contours[i − 1].end</Code> 到{" "}
          <Code>contours[i].start</Code>。<Code>concatPoints</Code> 的{" "}
          <Code>ends</Code> 與 <Code>slice</Code> 一樣不含終點，最後一點是{" "}
          <Code>ends[i] − 1</Code>。跳線也佔弧長、會分到點：<Ar>دهلي</Ar>{" "}
          輪廓聯集後剩 4 條跳線，約佔全長的 17%，也就是約 360 個點（聯集前 6
          條、22%）。換算成段時往外擴，少一小段筆畫比多出一截跳線不明顯。
        </>
      ),
    },
    {
      title: "線與點共用點，各自寫 buffer",
      body: (
        <>
          兩者讀同一份 <Code>Float32Array</Code>，但 <Code>Line2</Code>{" "}
          是交錯格式（每段 6 個 float），<Code>&lt;points&gt;</Code> 是一般的
          position 陣列，不能共用同一個
          buffer。這次沒有形變，點直接使用那份陣列；接上形變後再各自每幀寫入。
        </>
      ),
    },
    {
      title: "交叉淡入淡出：接力，不要同時變化",
      body: (
        <>
          MAX 取最大值而非相加，線性交叉時滑到
          0.5，線與點各只有一半亮度，整體變暗。改成接力：點先在{" "}
          <Code>[0, CROSSFADE_HANDOFF]</Code> 淡入，此時線仍全亮；線再於{" "}
          <Code>[CROSSFADE_HANDOFF, 1]</Code>{" "}
          淡出，此時點已全亮。任何時刻至少有一方全亮，兩條曲線的和大於 1。各段以{" "}
          <Code>MathUtils.smoothstep</Code> 的後兩個參數指定範圍，段外固定為 0
          或
          1。反過來（線先淡出、點再淡入）會在中間出現兩者都暗的空檔；交接點兩邊共用同一個常數，避免一邊改了另一邊沒改。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "additive 讓線自我疊加，顏色偏白",
      symptom: "改成 additive 後，線不再是金色，變成淡黃偏白。",
      cause: (
        <>
          <Code>Line2</Code>{" "}
          的每段是獨立的四邊形，兩端有圓形端蓋，相鄰兩段在接縫重疊。2048
          點時線長約 3375 px，每段只有約 1.65 px，比 2 px 的線寬還短，每個像素被
          2 段以上蓋到。金色的線性值 (0.694, 0.445, 0.144) 疊兩次變成 (1, 0.89,
          0.29)：紅色先截在 1，比例被破壞，色相往黃白偏。
        </>
      ),
      fix: (
        <>
          改用 Max 混色（<Code>CustomBlending</Code> 搭配{" "}
          <Code>MaxEquation</Code>），淡出改縮放 <Code>color</Code>。驗證：把{" "}
          <Code>LINE_WIDTH</Code> 調大，筆畫交叉處不再變亮。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "black",
      body: "黑色的段完全看不見，背景沒有被遮住的痕跡。",
    },
    {
      id: "colour",
      body: "線的顏色與一般混色時相同（金色），接縫與筆畫交叉處不變亮。",
    },
    {
      id: "aligned",
      body: "交叉淡入淡出時，線與點的位置完全一致。",
    },
    {
      id: "joins",
      body: "書法的跳線看不見，筆畫本身不受影響。",
    },
  ],
};

export default content;
