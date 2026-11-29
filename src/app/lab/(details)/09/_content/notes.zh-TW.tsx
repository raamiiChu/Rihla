import { Code } from "@/app/lab/_components";
import type { Unit09Content } from "./types";

const content: Unit09Content = {
  intro: (
    <>
      以 <Code>Line2</Code> 畫出有寬度的線，並把單元 08 的形變逐幀寫進既有的
      buffer，不重建、不製造垃圾。
    </>
  ),
  demoCaption:
    "單元 08 的圓形與 {8/3} 星形，以 Line2 畫成粗線並自動來回形變。切換開關可比較每幀呼叫 setPositions() 的錯誤示範。",
  demoLabels: {
    rebuildEveryFrame: "每幀 setPositions()",
  },
  steps: [
    {
      id: "build",
      title: (
        <>
          在 <Code>useMemo</Code> 建立 <Code>Line2</Code>、
          <Code>LineGeometry</Code>、<Code>LineMaterial</Code>，以{" "}
          <Code>&lt;primitive&gt;</Code> 掛進場景，初始化時呼叫{" "}
          <Code>setColors()</Code>
        </>
      ),
      done: true,
    },
    {
      id: "write",
      title: (
        <>
          在 <Code>useFrame</Code> 把形變結果寫進既有的{" "}
          <Code>instanceStart</Code> / <Code>instanceEnd</Code> buffer，設定{" "}
          <Code>needsUpdate</Code>
        </>
      ),
      done: true,
    },
    {
      id: "resolution",
      title: (
        <>
          視窗縮放時更新材質的 <Code>resolution</Code>
        </>
      ),
      done: true,
    },
    {
      id: "compare",
      title: (
        <>
          錯誤示範：每幀呼叫 <Code>setPositions()</Code>
          ，以 Performance 面板比較兩者的記憶體曲線
        </>
      ),
      done: true,
    },
  ],
  interleaved: {
    title: "instanceStart 與 instanceEnd：一份資料，兩種讀法",
    intro: (
      <>
        <Code>setPositions()</Code> 只建立<strong>一個</strong>{" "}
        <Code>InstancedInterleavedBuffer</Code>（stride 6），再建立兩個{" "}
        <Code>InterleavedBufferAttribute</Code> 指向它，差別只在 offset：
        <Code>instanceStart</Code> 從每段的第 0 格讀 3 個，
        <Code>instanceEnd</Code> 從第 3 格讀 3 個。attribute
        本身不存數字，只記錄「去哪塊記憶體、從第幾格開始、每次跳幾格」。
      </>
    ),
    diagramLabels: {
      caption:
        "每格是一個點的 xyz（3 個 float），數字是它在陣列中的索引。P1、P2 各寫了兩次：分別是前一段的終點與下一段的起點。",
      segment: "段",
      start: "起點",
      end: "終點",
    },
    points: [
      {
        title: "為什麼改一次，兩個都變了",
        body: "兩者讀的是同一個陣列的不同格子。程式寫的是共用的 buffer，不是其中一個 attribute。",
      },
      {
        title: "生活例子：一張旅程表，兩個助手",
        body: "旅程表每一列是一段路，分「出發」與「抵達」兩欄。助手 A（instanceStart）只看出發欄，助手 B（instanceEnd）只看抵達欄，兩人手上沒有副本，看的是同一張紙。用橡皮擦改一格，兩人下次看都會看到；喊一聲「表改了，重抄一份給司機」就是 needsUpdate，司機是 GPU，表只有一張，所以只喊一次。",
      },
      {
        title: "前一段的終點等於下一段的起點，是自己寫了兩次",
        body: "表格不會把上一列的抵達站自動抄到下一列，是轉寫迴圈把同一個點同時寫進兩格。只改其中一格，兩段線之間就會斷開一個缺口。",
      },
      {
        title: "為什麼要重複存：instancing 的規則",
        body: (
          <>
            GPU 把 8 個頂點的模板四邊形畫 N 次，第 i 次只讀得到第 i
            筆資料，看不到相鄰的
            instance，所以每段必須自己帶著兩個端點。重複是代價，換來的是 N
            段只需一次 draw call。<Code>needsUpdate</Code> 設在共用的 buffer
            上一次即可（設在 attribute 上也會轉交給它的 <Code>data</Code>
            ）。顏色的 <Code>instanceColorStart</Code> /{" "}
            <Code>instanceColorEnd</Code> 也是同樣的結構，共用另一個 buffer。
          </>
        ),
      },
    ],
  },
  measurements: {
    title: "實測：寫入既有 buffer 與每幀 setPositions()",
    intro: (
      <>
        在 Chrome DevTools 的 Performance 面板勾選 Memory，開關關閉與開啟各錄 10
        秒。GC 次數以 <Code>Ctrl + F</Code> 搜尋「GC」取得，各類 GC 的時間來自
        Bottom-up 分頁。
      </>
    ),
    background: [
      {
        title: "GC（garbage collection，垃圾回收）",
        body: "沒有任何變數再指向的物件就是垃圾，引擎會自動回收。回收在主執行緒上執行，程式要停下來等；60 fps 每幀只有 16.7 ms，一次數毫秒的回收就可能掉幀。所以每幀執行的程式不要製造垃圾。",
      },
      {
        title: "GC 的比喻：餐廳收盤子",
        body: (
          <>
            每幀 <Code>new Float32Array</Code>
            ，就像客人每分鐘點一份新餐點，吃完的盤子留在桌上。
            <strong>Minor GC</strong>
            是服務生順手收走剛用完的盤子：頻繁但很快。<strong>Major GC</strong>{" "}
            是打烊前的大掃除：掃過整間店，比較慢，清理時程式要停下來等。
            <strong>C++ GC</strong> 收的是另一種盤子：瀏覽器以 C++ 管理的 DOM 與
            WebGL buffer。
          </>
        ),
      },
    ],
    caption: "兩種寫法在 10 秒錄製中的記憶體與 GC 數據",
    columns: {
      metric: "項目",
      writeBuffer: "寫入既有 buffer",
      rebuildEveryFrame: "每幀 setPositions()",
    },
    metrics: {
      heapRange: "JS heap 範圍",
      heapDrops: "heap 明顯下降次數",
      scripting: "Scripting（ms）",
      system: "System（ms）",
      gcMatches: "搜尋「GC」的符合數",
      minorGc: "Minor GC（ms）",
      majorGc: "Major GC（ms）",
      cppGc: "C++ GC（ms）",
      gcTotal: "GC 合計（ms）",
    },
    points: [
      {
        title: "GC 總時間約 19 倍，而且出現了 Major GC",
        body: "正確做法 10 秒只花 1.1 ms 在 Minor GC；錯誤示範合計 20.7 ms，多出 Major GC 與 C++ GC。Scripting 也多了將近一半（333 → 492 ms），其中包含 setPositions 每幀重算的邊界盒與邊界球。",
      },
      {
        title: "C++ GC 很可能來自每幀新建的 WebGL buffer",
        body: "setPositions 換上新的 attribute 後，three 會為它建立新的 WebGLBuffer。這些是 Blink 以 C++ 管理的物件，由 C++ GC（Oilpan）回收，而不是 V8。正確做法從不建立新 buffer，所以完全沒有出現。",
      },
      {
        title: "heap 曲線會低估配置量，而且 Y 軸被放大",
        body: "錯誤示範每幀約配置 18 KB，60 fps 就是每秒 1 MB 以上，但 Minor GC 頻繁地清掉新生代的垃圾，曲線上只看得到幾次大的下降。圖上的高低差只有約 1 MB，正確做法也會緩慢上升，那是 R3F、three 與擴充功能每幀的小配置；比較時看斜率與下降次數，不看單張圖。",
      },
      {
        title: "量測時的干擾",
        body: "「GC」的搜尋符合數包含名稱裡帶有 GC 的所有事件，只適合相對比較。擴充功能（翻譯、Grammarly、DevTools 類）在同一頁執行，數字會偏高；要更乾淨的數據，以無痕視窗錄製。",
      },
    ],
  },
  concepts: [
    {
      title: "WebGL 的原生線寬多半固定為 1px",
      body: (
        <>
          <Code>lineWidth</Code> 在多數平台被忽略。<Code>Line2</Code>{" "}
          把每一段線畫成一個面向螢幕的四邊形，寬度由 shader
          計算，所以能有任意寬度；也因此需要知道畫布大小，
          <Code>LineMaterial</Code> 才要 <Code>resolution</Code>。
        </>
      ),
    },
    {
      title: "形變結果與繪製格式分成兩個陣列",
      body: (
        <>
          output 每點 3 個 float，描述形狀本身，lerp 只寫這裡，每點算一次；
          segment buffer 每段 6 個 float，是 <Code>Line2</Code> 的繪製格式，由
          output 轉寫。第 i 段的起點是第 i 點、終點是第 i + 1 點，最後一段以{" "}
          <Code>(i + 1) % N</Code> 繞回第 0 點，閉合段就包含在迴圈裡。之後的{" "}
          <Code>&lt;points&gt;</Code> 可以直接讀同一份 output。
        </>
      ),
    },
    {
      title: "Line2 沒有 loop 模式",
      body: (
        <>
          N 個點只畫出 N − 1 段。初始化時在尾端補上第一個點（
          <Code>set</Code> 加上 <Code>subarray(0, 3)</Code>），
          <Code>setPositions</Code> 才會建立 N 段的 buffer；
          <Code>setColors</Code> 的顏色也要有 N + 1 組，長度與位置相同。
        </>
      ),
    },
    {
      title: "setPositions() 每次都建立新 buffer",
      body: (
        <>
          它會配置新的 <Code>Float32Array</Code>、新的 buffer 與 attribute，GPU
          端也要重新配置。每幀呼叫時，記憶體曲線會呈鋸齒狀，GC
          暫停時畫面會卡頓。正確做法只寫內容，再設 <Code>needsUpdate</Code>
          ，three 會以 <Code>bufferSubData</Code> 更新 GPU 上既有的 buffer。
        </>
      ),
    },
    {
      title: "每幀的迴圈裡不用 subarray",
      body: (
        <>
          <Code>subarray</Code> 不複製資料，但每次都會建立一個新的視窗物件。512
          段 × 2 次就是每幀 1024
          個小物件，正是這個單元要避免的垃圾。迴圈裡直接以索引寫值；初始化時用則沒有問題。
        </>
      ),
    },
    {
      title: "<primitive> 的物件要自己 dispose",
      body: (
        <>
          R3F 只釋放它從 JSX 建立的 geometry 與材質。以{" "}
          <Code>&lt;primitive&gt;</Code> 交給它的物件，要在{" "}
          <Code>useEffect</Code> 的 cleanup 呼叫 <Code>dispose()</Code>
          。更新 <Code>resolution</Code> 的 effect 依賴 <Code>size</Code>
          ，要與 dispose 分開寫，否則每次縮放都會先把材質釋放掉。
        </>
      ),
    },
    {
      title: "import 與套件的選擇",
      body: (
        <>
          從 <Code>three/addons/lines/*.js</Code> 匯入，型別由{" "}
          <Code>@types/three</Code> 提供；自動 import
          不會建議萬用字元路徑，但寫好後型別完整。不另裝{" "}
          <Code>three-stdlib</Code>：它是另一份實作，與 three 的同名 class
          混用時 <Code>instanceof</Code> 會失敗。也不用 drei 的{" "}
          <Code>&lt;Line&gt;</Code>：<Code>points</Code> 一變就重建
          geometry，而且只更新自己那個材質的 <Code>resolution</Code>。
        </>
      ),
    },
    {
      title: "形狀持續變化，邊界球不會更新",
      body: (
        <>
          three 以快取的邊界球判斷物件是否在畫面內。直接寫入 buffer
          不會更新它，所以要設定 <Code>frustumCulled = false</Code>。
        </>
      ),
    },
  ],
  pitfalls: [
    {
      title: "寫進 attributes.position，線完全不動",
      symptom: "useFrame 裡改了陣列，畫面上的線沒有任何變化。",
      cause: (
        <>
          <Code>LineGeometry</Code> 的 <Code>position</Code>{" "}
          是每段共用的模板四邊形（只有 8 個頂點），不是線的資料。
        </>
      ),
      fix: (
        <>
          寫入 <Code>instanceStart.data.array</Code>，也就是 stride 6 的共用
          buffer。
        </>
      ),
    },
    {
      title: "寫到陣列尾端之後，沒有任何錯誤",
      symptom: "補閉合段的三行寫了，接縫仍然沒有接上。",
      cause: (
        <>
          索引 <Code>POINT_COUNT * 6</Code> 已超出陣列。TypedArray
          寫到範圍外時不報錯、也不擴充，只是被忽略。
        </>
      ),
      fix: (
        <>
          以段為單位跑迴圈，終點用 <Code>(i + 1) % POINT_COUNT</Code>{" "}
          繞回，閉合段包含在迴圈裡。
        </>
      ),
    },
    {
      title: "只寫了每段的起點",
      symptom: "星形的每個點都拉出一條線連回圓。",
      cause: "迴圈只寫每段的前 3 格，後 3 格的終點一直停在初始化時的圓。",
      fix: "每段寫滿 6 格：起點是第 i 點，終點是第 i + 1 點。",
    },
    {
      title: "顏色陣列只有一組 RGB",
      symptom: "只有第一段有顏色，其他段看不見。",
      cause: (
        <>
          <Code>setColors</Code> 依收到的長度建立
          buffer；頂點顏色與材質的白色相乘，讀不到資料的段變成黑色，在深色背景上等於消失。
        </>
      ),
      fix: "每個點都填一組 RGB，長度與位置陣列相同。",
    },
    {
      title: "關掉錯誤示範後，動畫停在原地",
      symptom:
        "開啟「每幀 setPositions()」幾秒後再關閉，線停在關閉那一刻的形狀。",
      cause: (
        <>
          <Code>setPositions()</Code> 每次都換上新的 buffer，但{" "}
          <Code>useMemo</Code> 保存的是初始化時的那一個。關閉後每幀都寫進舊
          buffer、也設了 <Code>needsUpdate</Code>
          ，只是已經沒有任何 attribute 讀它（過期的參照，stale
          reference），不會報錯。
        </>
      ),
      fix: (
        <>
          不保存參照，每幀以 <Code>getSegmentBuffer(geometry)</Code> 向 geometry
          取得目前的
          buffer：同一份事實只留一個來源。查詢只是幾次屬性存取，不配置物件。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "gc",
      body: "以 DevTools 的 Performance 面板錄製 10 秒，記憶體曲線沒有明顯的鋸齒（頻繁 GC 的特徵）。",
    },
    {
      id: "resize",
      body: "縮放視窗後，線寬仍然正確。",
    },
    {
      id: "compare",
      body: "錯誤示範（每幀 setPositions()）的記憶體曲線與正確做法有明顯差異。",
    },
  ],
};

export default content;
