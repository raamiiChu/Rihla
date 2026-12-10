import { Code } from "@/app/lab/_components";
import type { Unit15Content } from "./types";

const content: Unit15Content = {
  intro: (
    <>
      點雲的飄動在 GPU 上計算：vertex shader 依每個點的位置與 <Code>uTime</Code>{" "}
      算出偏移，CPU 端的座標不變。飄動幅度由 <Code>uDriftAmount</Code>{" "}
      控制，交叉淡入淡出期間為 0，點才會與線完全重疊。
    </>
  ),
  demoCaption: "拖曳旋轉。下方滑桿從線淡入成點；上方切換飄動是否隨淡入淡出。",
  demoLabels: {
    crossfade: "線 → 點",
    driftLinked: "飄動隨淡入淡出",
  },
  steps: [
    {
      id: "shader-material",
      title: (
        <>
          用 <Code>ShaderMaterial</Code> 畫點，傳入 <Code>uTime</Code>
          ，以 noise 讓每個點依位置飄動
        </>
      ),
      done: true,
    },
    {
      id: "drift-amount",
      title: (
        <>
          加入 <Code>uDriftAmount</Code>，與交叉淡入淡出串接
        </>
      ),
      done: true,
    },
    {
      id: "size-attenuation",
      title: "點的大小依距離遠近變化（size attenuation）",
      done: true,
    },
    {
      id: "soft-dot",
      title: "在 fragment shader 把方形的點改成柔和的圓點",
      done: true,
    },
  ],
  concepts: [
    {
      title: "vertex shader 與 fragment shader",
      body: (
        <>
          GPU 畫點分兩個階段。第一階段是 vertex
          shader，每個點跑一次，決定這個點畫在畫面的哪裡、畫多大。第二階段是
          fragment
          shader：每個點其實是一個小正方形，它對正方形裡的每個像素各跑一次，決定這個像素的顏色。它知道自己在正方形裡的位置，所以能把正方形畫成圓。所有點同時處理，CPU
          不用一個一個算。
        </>
      ),
    },
    {
      title: "uniform 與 attribute",
      body: (
        <>
          uniform 是所有點共用的一個值，由 CPU
          在每次繪製前設定，每幀改也很便宜（<Code>uTime</Code>、
          <Code>uDriftAmount</Code>）。attribute 是每個點各自的值，存在 geometry
          的 buffer 裡（<Code>position</Code>），要改就得重寫並上傳
          buffer。每個點速度不同時，速度是 attribute：載入時寫入一次，之後不變。
        </>
      ),
    },
    {
      title: "以 sin 疊加做飄動",
      body: (
        <>
          GLSL 沒有內建 noise。每個軸疊兩個 sin，輸入是位置的不同組合再加上{" "}
          <Code>uTime</Code>
          ，相鄰的點晃法相近、遠處的點各不相同；只用時間的話，所有點會一起移動。頻率決定觀感：3
          時星形像一整條線在彎曲，調高之後相鄰的點才會分開，看起來像點雲。
        </>
      ),
    },
    {
      title: "uDriftAmount 與 damp",
      body: (
        <>
          乘在偏移上的 0–1 倍率，像音量旋鈕：0 時每個點都在 CPU
          給的位置，也就是線上。偏移只存在 GPU 上，這是 CPU
          告訴它「線還在，先別動」的唯一管道。淡入淡出到
          1（或切換鈕關閉）時目標為 1，否則為 0，以{" "}
          <Code>MathUtils.damp(current, target, λ, delta)</Code> 趨近：以{" "}
          <Code>1 − e^(−λ·delta)</Code> 做 <Code>lerp</Code>
          ，速度與幀率無關。它縮放的是偏移而不是時間，所以退回時點會滑回線上，而不是停在原地。
        </>
      ),
    },
    {
      title: "以世界單位做 size attenuation",
      body: (
        <>
          畫面上的大小與深度成反比，深度是 <Code>−mvPosition.z</Code>
          （鏡頭看向 −z）。以{" "}
          <Code>
            gl_PointSize = 直徑 × projectionMatrix[1][1] × (高度 / 2) / 深度
          </Code>{" "}
          計算，點的縮放與同直徑的球體完全相同；<Code>[1][1]</Code> 即{" "}
          <Code>1 / tan(fov / 2)</Code>。高度用 drawing buffer 的像素（CSS 高度
          × 像素比例），與 <Code>gl_PointSize</Code> 的單位一致。three 內建的點
          shader 沒有乘上 fov 這一項，所以它的 <Code>size</Code>{" "}
          沒有直觀的單位。
        </>
      ),
    },
    {
      title: "柔和的圓點",
      body: (
        <>
          <Code>gl_PointCoord</Code> 到中心的距離在四邊中點為 0.5，超過 0.5 就{" "}
          <Code>discard</Code>，剩下的是圓；
          <Code>1 − smoothstep(0.3, 0.5, d)</Code> 讓邊緣變柔和。Max 混色忽略
          alpha，所以用衰減值把顏色調暗。GLSL 的{" "}
          <Code>smoothstep(edge0, edge1, x)</Code> 把值放在最後，
          <Code>MathUtils.smoothstep(x, min, max)</Code> 則放在最前面。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "R3F 會複製 ShaderMaterial 的 uniforms",
      symptom: (
        <>
          淡入淡出正常，但第 1 步的飄動是靜止的，第 2 步則完全不動：
          <Code>uTime</Code> 與 <Code>uDriftAmount</Code>{" "}
          一直是初始值，重新整理也沒用。
        </>
      ),
      cause: (
        <>
          R3F 9.8.2 的 <Code>applyProps</Code> 把每個 <Code>{"{ value }"}</Code>{" "}
          複製進材質自己的 <Code>material.uniforms</Code>。改{" "}
          <Code>useMemo</Code> 那份的 <Code>.value</Code> 只改到自己的副本。
          <Code>uColor</Code> 仍然正常，是因為兩份副本指向同一個{" "}
          <Code>Color</Code>，<Code>.copy()</Code> 改的是這個物件本身。
        </>
      ),
      fix: (
        <>
          以 ref 取得材質，每幀寫入 <Code>material.uniforms</Code>；
          <Code>useMemo</Code> 的物件只提供初始值。
        </>
      ),
    },
    {
      title: "點太密，看起來是一條線",
      symptom: "點雲看起來是一條實線，飄動看起來是這條線慢慢彎曲。",
      cause:
        "2,048 個點分布在總長約 14.8 的星形上，間距約 0.007，畫面上 2–3 px，比 4 px 的點還近，因此連成一片。低頻的飄動又讓相鄰的點一起移動。",
      fix: "拉近才看得到一顆顆的點。想要更鬆散的點雲，調高頻率或給每個點一個隨機種子 attribute。檢查淡入淡出時，線狀反而有幫助：對齊時兩條線合而為一。",
    },
    {
      title: "幅度太小，看不出來",
      symptom: "第 1 步的晃動與第 2 步的漸入看起來都像沒有變化。",
      cause: "幅度 0.03 約是畫面高度的 1%，damp 速率 4 大約一秒就到位。",
      fix: "觀察時先放大（幅度 0.3、速率 1），看完再改回來。",
    },
  ],
  verifications: [
    {
      id: "natural-drift",
      body: "點自然飄動，沒有整團同步移動的感覺。",
    },
    {
      id: "aligned",
      body: "交叉淡入淡出期間，點與線的位置完全一致。",
    },
    {
      id: "uniform-attribute",
      body: "能說明 uniform 與 attribute 的差異。",
    },
  ],
};

export default content;
