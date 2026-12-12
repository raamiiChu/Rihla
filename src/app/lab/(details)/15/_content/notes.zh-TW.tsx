import { Code } from "@/app/lab/_components";
import type { Unit15Content } from "./types";

const content: Unit15Content = {
  intro: (
    <>
      正式版的點雲沒有另一組點：地球的陸地點自己就是點雲。離開地球時它們從站點向外一圈圈散開，再收到線上；回到地球時反過來。這一頁把這套邏輯拆出來，用滑桿代替捲動，呼叫的是網站實際使用的{" "}
      <Code>getDotMotion</Code>、<Code>moveDots</Code> 與{" "}
      <Code>getLineMix</Code>。
    </>
  ),
  demoCaption:
    "拖曳旋轉。滑桿前半是地球散成點雲，後半是點雲收成星形、線再亮起；切換「依距離延遲」可看每顆點是各走各的時間，還是一起動。",
  demoLabels: {
    progress: "點雲進度",
    ripple: "依距離延遲",
  },
  steps: [
    {
      id: "same-dots",
      title: "同一批點有三種位置：陸地、點雲、線，離開地球只是換目標",
      done: true,
    },
    {
      id: "ripple",
      title: (
        <>
          依與站點的距離排出延遲，<Code>getDrift</Code> 讓每顆點走自己的進度
        </>
      ),
      done: true,
    },
    {
      id: "merge",
      title: "點比線上的點多：多顆點疊在同一個線上的點，並略過看不見的跳線",
      done: true,
    },
    {
      id: "hand-over",
      title: "點先收齊，線才亮起，點在最後一段淡出",
      done: true,
    },
  ],
  concepts: [
    {
      title: "點雲就是陸地點",
      body: (
        <>
          點雲的每一顆點都是陸地上的某一顆點：「陸地」是它在球面上的位置，「點雲」是陸地加上固定的隨機偏移（
          <Code>createScatter</Code>
          ，有種子，每次載入都一樣），「線」是它被分到的線上的點。三種位置之間的移動只是在兩個目標之間插值，沒有第二組點、也不用重新取樣成{" "}
          <Code>POINT_COUNT</Code>。
        </>
      ),
    },
    {
      title: "漣漪：每顆點有自己的延遲",
      body: (
        <>
          <Code>createRipple</Code>{" "}
          把陸地點依與站點的距離排序，距離除以最遠距離就是延遲（再加一點抖動，打散一圈一圈的環）。步驟的進度{" "}
          <Code>t</Code> 對每顆點換算成自己的進度：
          <Code>getDrift(t, delay)</Code> ={" "}
          <Code>smoothstep((t − delay × 0.6) / 0.4)</Code>
          。延遲 0 的點在 <Code>t = 0.4</Code> 就到位，延遲 1 的到{" "}
          <Code>t = 1</Code>
          才到，所以點從站點向外一批批動。關掉「依距離延遲」，延遲全部一樣，整團同時動。
        </>
      ),
    },
    {
      title: "多點合一：many dots, one point",
      body: (
        <>
          陸地點有八千多顆，線只有 <Code>POINT_COUNT</Code>{" "}
          個點，所以每個線上的點會疊好幾顆。每顆點記著自己的 <Code>along</Code>
          （距離名次 ÷ 總數，0–1），落在線上第{" "}
          <Code>floor(along × 線上點數)</Code>{" "}
          個點。距離近的點落在線的前段，遠的落在後段，與它們出發的先後一致。
        </>
      ),
    },
    {
      title: "點與線的交接",
      body: (
        <>
          點在一個步驟的最後 20%（<Code>LINE_HAND_OVER = 0.8</Code>
          ）淡出，形狀的線在同一段用 <Code>smoothstep(t, 0.8, 1)</Code>
          亮起（<Code>getLineMix</Code>
          ）：點先收齊，線才出現。兩者都用 Max
          混色，疊在一起取較亮的值，不會相加變白，所以交接時看起來是同一條線從點裡長出來。點與線用顏色乘上係數淡出，不用
          opacity。
        </>
      ),
    },
    {
      title: "每幀不重寫，也不配置",
      body: (
        <>
          <Code>getDotMotion</Code> 與 <Code>moveDots</Code>{" "}
          都把結果寫進呼叫端給的物件與 buffer（<Code>out</Code>
          參數），每幀不 <Code>new</Code>
          。位置只在步驟的進度改變時重寫，靜止時（例如地球停住）不重算八千多顆點。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "點排在看不見的跳線上",
      symptom:
        "最後一章收成 RIHLA 書法時，點順著筆畫之間的連接線排成一條，但那裡的線是暗的，看起來像穿幫。",
      cause: (
        <>
          書法是由好幾段筆畫串成的一條線，段與段之間的「跳線」被調暗，但上面仍有取樣點。點依名次平均分到所有點上，就有一部分落在跳線上。
        </>
      ),
      fix: (
        <>
          收攏時把 <Code>dimming ≤ 0</Code>{" "}
          的點略過，點只分到會亮的點，所以線上的點數是「亮的點」的數量，不是{" "}
          <Code>POINT_COUNT</Code>。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "ripple-from-station",
      body: "滑桿拖到前半：點從丹吉爾向外一圈圈散開，而不是整顆球同時膨脹。",
    },
    {
      id: "ripple-off",
      body: "關掉「依距離延遲」：所有點同時動，說明延遲來自距離。",
    },
    {
      id: "gather",
      body: "拖到後半：點收成星形，點先收齊、線才亮起；沒有點落在線外。",
    },
    {
      id: "one-set",
      body: "能說明為什麼點雲與地球不是兩組點，以及這樣做的好處。",
    },
  ],
};

export default content;
