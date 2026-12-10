import { Code } from "@/app/lab/_components";
import type { Unit14Content } from "./types";

const content: Unit14Content = {
  intro: (
    <>
      點陣地球的點在建置時算好：以 Fibonacci sphere 均勻取點，再用{" "}
      <Code>geoContains</Code> 留下陸地上的點，前端只讀
      JSON。站點之間以大圓弧相連，並用一顆不透明的遮擋球擋住背面。
    </>
  ),
  demoCaption:
    "拖曳旋轉地球。上方切換陸地資料（反轉繞行方向為錯誤示範）與遮擋球。",
  demoLabels: {
    land: "world-atlas",
    reversed: "反轉繞行方向",
    occluder: "遮擋球",
  },
  steps: [
    {
      id: "lat-lon",
      title: (
        <>
          寫 <Code>latLonToVector3(lat, lon, radius)</Code>，附單元測試
        </>
      ),
      done: true,
    },
    {
      id: "points-script",
      title: (
        <>
          寫建置腳本：Fibonacci sphere 取點，以 <Code>geoContains</Code> 對照{" "}
          <Code>land-110m.json</Code> 篩選，輸出 JSON
        </>
      ),
      done: true,
    },
    {
      id: "reversed",
      title: "錯誤示範：反轉外環的繞行方向再跑一次，先預測再觀察",
      done: true,
    },
    {
      id: "arcs",
      title: "畫出丹吉爾、麥加、德里、泉州之間的大圓弧，弧高依距離調整",
      done: true,
    },
    {
      id: "occluder",
      title: "加入遮擋球，比較有無遮擋的差異",
      done: true,
    },
  ],
  concepts: [
    {
      title: "經緯度轉 3D",
      body: (
        <>
          緯度把半徑拆成高度 <Code>y = r·sin(lat)</Code> 與緯線圈半徑{" "}
          <Code>r·cos(lat)</Code>；經度在緯線圈上決定方向。經度 0 朝 +z，所以{" "}
          <Code>z</Code> 取 cos、<Code>x</Code> 取 sin，往東就是畫面右邊。
          <Code>Math.sin</Code> 吃弧度，度數要先用{" "}
          <Code>MathUtils.degToRad</Code> 換算。
        </>
      ),
    },
    {
      title: "Fibonacci sphere",
      body: (
        <>
          第 i 點的高度 <Code>y = 1 − 2(i + 0.5)/n</Code> 等距，緯度為{" "}
          <Code>asin(y)</Code>，經度每點多轉一個黃金角（約
          137.5°）。球面上等高的帶狀面積只跟高度有關，所以 y
          等距就代表每圈面積相同；黃金角讓點不會排成直線。20000 點篩完剩 5792
          點，約 29%，與陸地佔地表的比例一致。
        </>
      ),
    },
    {
      title: "geoContains 與繞行方向",
      body: (
        <>
          <Code>geoContains</Code> 吃 <Code>[lon, lat]</Code>
          ，經度在前，並會自行正規化超過 ±180°
          的經度。球面上每個環都把球面分成兩塊，由繞行方向決定哪一塊是內部；d3
          的外環是順時針，與 RFC 7946 相反。
        </>
      ),
    },
    {
      title: "slerp 與抬高",
      body: (
        <>
          <Code>p(t) = a·sin((1 − t)θ)/sin θ + b·sin(tθ)/sin θ</Code>{" "}
          每步轉相同角度；lerp 會穿過球內，先 lerp 再 normalize
          則間距不均。再乘上 <Code>1 + liftPerRadian·θ·sin(πt)</Code>
          ，兩端貼在球面，長弧抬得更高。兩點重合時避開 0 / 0，對蹠時丟出{" "}
          <Code>RangeError</Code>。
        </>
      ),
    },
    {
      title: "遮擋球",
      body: (
        <>
          點與線不寫入深度，背面會透出來。球內放一顆不透明、寫入深度的黑球（半徑
          0.99），點與線保持深度測試即被擋住。半徑略小於 1
          是為了讓點與球面有明確的深度差，避免 z-fighting。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "反轉繞行方向後，整個球面長滿點",
      symptom:
        "每個環都反轉後，20000 個點全部留下，陸地和海洋都有點，看不出輪廓。",
      cause:
        "球面上每個環都把球面分成兩塊，繞行方向決定哪一塊是內部。反轉後，每塊陸地的內部變成「整個球面減去這塊陸地」。MultiPolygon 只要點落在任一個多邊形內就算包含，而沒有一個點同時位在每一塊陸地上，所以每個點都會被某個反轉後的多邊形包含。",
      fix: (
        <>
          使用專為 d3 準備的 <Code>world-atlas</Code> 的{" "}
          <Code>land-110m.json</Code>，不把外環逆時針的 RFC 7946 GeoJSON
          直接交給 d3。只有一塊陸地時，才會是「陸地空白、海洋長滿點」。
        </>
      ),
    },
    {
      title: "遮擋球比點晚畫，正面的點被蓋掉",
      symptom: (
        <>
          遮擋球設了 <Code>renderOrder={"{1}"}</Code>，打開後正面的點不見了。
        </>
      ),
      cause: (
        <>
          <Code>pointsMaterial</Code> 沒有設 <Code>transparent</Code>
          ，與遮擋球同在不透明組，組內依 <Code>renderOrder</Code>{" "}
          由小到大繪製。點先畫卻沒寫入深度，遮擋球畫上來時深度測試通過，黑色蓋掉點。
        </>
      ),
      fix: (
        <>
          遮擋球設 <Code>renderOrder={"{-1}"}</Code>
          ，排在預設為 0 的物件之前。弧線是 <Code>transparent</Code>
          ，本來就排在不透明物件之後，不受影響。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "land",
      body: "陸地輪廓清楚，海洋沒有點，兩極沒有點擠成一團。",
    },
    {
      id: "date-line",
      body: "俄羅斯跨越換日線的區域正確顯示。",
    },
    {
      id: "arcs",
      body: "城市位置正確（可對照真實地圖），長弧的弧度清楚可見。",
    },
    {
      id: "occluder",
      body: "旋轉地球時，背面的路線和點被遮住。",
    },
  ],
};

export default content;
