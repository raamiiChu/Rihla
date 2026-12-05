import { Ar, Code } from "@/app/lab/_components";
import type { Unit10Content } from "./types";

const content: Unit10Content = {
  intro: (
    <>
      把單元 01 排好的書法 <Ar>دهلي</Ar>
      （德里）切成輪廓、取點、串成一條線，輸出 JSON，再與單元 08
      的星形互相形變。建置腳本在 <Code>scripts/lab/10-glyph-points.ts</Code>
      ，以 <Code>pnpm lab:10</Code> 執行。
    </>
  ),
  demoCaption:
    "建置腳本輸出的 دهلي（fontkit）與 رحلة（Figma SVG），以 Line2 畫出，可切換字詞與 1024、2048 點，以滑桿與 {8/3} 星形互相形變。",
  demoLabels: {
    glyph: "書法",
    pointCount: "點數",
    morph: "形變比例",
  },
  steps: [
    {
      id: "contours",
      title: (
        <>
          擴充單元 01 的腳本：移除標音符號、排版，依 <Code>M</Code>{" "}
          指令切成獨立輪廓（<Code>splitContours</Code> 與測試）
        </>
      ),
      done: true,
    },
    {
      id: "sample",
      title: (
        <>
          以 <Code>svg-path-properties</Code> 沿弧長密集取點，依實際 x
          座標由右往左排列，串接、重新取樣，翻回 Y 軸朝上，四捨五入到小數點後 4
          位，輸出 JSON
        </>
      ),
      done: true,
    },
    {
      id: "build-data",
      title: (
        <>
          在 <Code>package.json</Code> 加入 <Code>build:data</Code>
          ，執行所有建置腳本
        </>
      ),
      done: true,
    },
    {
      id: "draw",
      title: "以單元 09 的 Line2 畫出，比較 1024 與 2048 點的細節",
      done: true,
    },
    {
      id: "morph",
      title: "書法與單元 08 的星形互相形變，不扭轉",
      done: true,
    },
    {
      id: "svg",
      title: (
        <>
          可選：Figma 匯出的 SVG 以 <Code>readSvgPaths</Code> 讀取（XML parser
          合成各層 transform、svgpath 烘焙），接進同一條流程取點
        </>
      ),
      done: true,
    },
  ],
  pipeline: {
    title: "建置流程：從文字到 JSON",
    intro: (
      <>
        <Code>scripts/lab/10-glyph-points.ts</Code>{" "}
        依序執行以下階段。取點排在排序之前：排序需要每個輪廓的
        bbox，從取好的點算最簡單，不必自己解析 <Code>Q</Code> 曲線的控制點。
      </>
    ),
    stages: [
      {
        id: "strip",
        name: "stripHarakat",
        body: "在文字層移除標音符號（單元 01）。",
        done: true,
      },
      {
        id: "layout",
        name: "layoutText",
        body: "fontkit 以 Amiri 排版，每個 glyph 一段 SVG 路徑，Y 軸朝下（單元 01）。",
        done: true,
      },
      {
        id: "split",
        name: "splitContours",
        body: "依 M 指令切成獨立的封閉輪廓：字身、字母的點、字裡的洞各自分開。دهلي 的四個 glyph 切出 2、1、3、1 個，共 7 個。",
        done: true,
      },
      {
        id: "sample",
        name: "svg-path-properties",
        body: "sampleContour 沿弧長每 2 個字型單位取一點，取 段數 + 1 個點：整條線是開放的，每個輪廓要在自己的起點結束，否則輪廓會缺最後一段。",
        done: true,
      },
      {
        id: "union",
        name: "clipper2-ts",
        body: "unionContours 以 nonzero 規則把重疊的輪廓聯集成外框：連寫的字母在接縫處互相重疊，只描外框時會在字裡留下多餘的線。洞（例如 ه 的兩個）繞行方向相反，保留下來。每個輪廓從最右邊的點開始。دهلي 從 7 個輪廓變成 5 個。",
        done: true,
      },
      {
        id: "sort",
        name: "bbox centre x",
        body: "依每個輪廓 bbox 中心的 x 由大到小排列，也就是由右往左，不依 glyph 陣列的順序。",
        done: true,
      },
      {
        id: "join",
        name: "concat",
        body: "依序串成一條開放的線，輪廓之間的跳線是設計的一部分。",
        done: true,
      },
      {
        id: "resample",
        name: "resample",
        body: "整條線以 closed: false 重新取樣成 1024 與 2048 點（單元 07）。",
        done: true,
      },
      {
        id: "flip",
        name: "flip Y, round",
        body: "翻回 Y 軸朝上（整條流程唯一的一次翻轉），四捨五入到小數點後 4 位。",
        done: true,
      },
      {
        id: "write",
        name: "JSON",
        body: "寫進單元的 _data/json/，commit 進 repo；前端直接讀取，不再翻轉。正式版的建置腳本 scripts/build-glyphs.ts 寫進 src/data/glyphs/。",
        done: true,
      },
    ],
  },
  contourTable: {
    title: "實測：دهلي 的 7 個輪廓",
    intro: (
      <>
        <Code>splitContours</Code> 切開、<Code>sampleContour</Code> 以間距 2
        取點後，依 <Code>centerX</Code> 由右往左排序的結果。
        <Code>glyph</Code> 是 fontkit 視覺順序的索引（0 是最左邊的 <Ar>ي</Ar>
        ）。7 個輪廓共 4369 點，之後再重新取樣成 1024 或 2048 點。
      </>
    ),
    caption: "دهلي 各輪廓排序後的位置與點數",
    columns: { order: "順序", part: "內容", points: "點數" },
    parts: { body: "字身", outline: "外框", hole: "的洞", dots: "的點" },
    observation: {
      title: "觀察：ه 的輪廓排成「洞 → 外框 → 洞」",
      body: "右邊那個洞的中心比外框的中心更靠右，所以只依 centerX 排序時，線會先畫右邊的洞，跳到外框，再跳回左邊的洞，在字母內部多出兩條來回的跳線。這不算錯，跳線是設計的一部分；若畫出來顯得雜亂，可以改成同一個 glyph 的輪廓放在一起，或先畫外框再畫洞。",
    },
  },
  concepts: [
    {
      title: "標音符號在排版前移除",
      body: (
        <>
          <Code>stripHarakat</Code>{" "}
          作用在文字層，排版前執行，連寫才會正確；字型使用 Amiri（單元 01
          的結論）。標音符號是很小的獨立輪廓，留著會多出跳線並佔用點數。
        </>
      ),
    },
    {
      title: "依 M 指令切成獨立輪廓",
      body: (
        <>
          一個 glyph
          的路徑可能包含好幾個輪廓（字身、字母的點、內部的洞），每個輪廓以{" "}
          <Code>M</Code>
          （moveto）開頭。切開後每個輪廓都是封閉的，可以各自以封閉模式取點，也才有「段」可以決定順序與起點。
        </>
      ),
    },
    {
      title: "依實際 x 座標由右往左排列",
      body: "線條描繪方向要與阿拉伯文的閱讀方向一致。排序依據是每個輪廓的實際位置（例如 bbox 中心的 x），不可依 glyph 陣列的順序：字母的點可能是獨立的 glyph，它在陣列中的位置與它畫在哪個字母上無關。",
    },
    {
      title: "Y 軸只翻轉一次",
      body: (
        <>
          <Code>layoutText</Code> 輸出 SVG 座標（Y 軸朝下），與 Figma 匯出的 SVG
          一致；寫入 JSON 前翻回 Y 軸朝上，與 three.js
          相同。整條流程只有這一次翻轉，前端讀到 JSON 直接使用。
        </>
      ),
    },
    {
      title: "多段形狀：串接前決定順序與起點",
      body: (
        <>
          單元 08 的 <Code>align</Code>{" "}
          旋轉起點，只適用於單一封閉輪廓。書法是多段串接，旋轉會讓起點跑到別的輪廓中間。各段的順序與起點在串接前決定，串接後只比較正向與反向。
        </>
      ),
    },
    {
      title: "只接受絕對座標的 M",
      body: (
        <>
          fontkit 的 <Code>toSVG()</Code> 只輸出大寫指令（<Code>M</Code>、
          <Code>Q</Code>、<Code>L</Code>、<Code>Z</Code>
          ），而且指令之間沒有空白。相對座標的 <Code>m</Code>{" "}
          從上一個輪廓的終點出發，切開後意思就變了，所以{" "}
          <Code>splitContours</Code> 遇到時丟出錯誤，不默默算錯。SVG 來源先經過{" "}
          <Code>readSvgPaths</Code> 的 <Code>.abs()</Code>{" "}
          轉成絕對指令，才交給它。
        </>
      ),
    },
    {
      title: "點數的分配：串接後一次重新取樣",
      body: (
        <>
          每個輪廓先密集取點、串接，再以 <Code>resample</Code>{" "}
          一次取成固定點數，重用已測試的函式，點數保證剛好。代價是跳線也會依長度分到點；這反而讓形變時跳線上的點平滑移動，而不是一條長直線掃過畫面。之後要調暗跳線時，以{" "}
          <Code>sourceT</Code>{" "}
          找出範圍。另一種做法是依長度比例分給各輪廓，跳線不分到點，但要處理四捨五入後總數不對的問題。
        </>
      ),
    },
    {
      title: "整條線是開放的",
      body: "最後一個輪廓若連回第一個輪廓，會多出一條橫跨整個詞的長線。所以串接後以 closed: false 取樣。",
    },
    {
      title: "形變時一律畫成開放的線",
      body: (
        <>
          形變時從頭到尾是同一條 <Code>Line2</Code>
          ，最後一段要嘛一直有、要嘛一直沒有。一直連回起點，書法狀態會出現橫跨整個詞的線；一直不連，星形少一段。星形以封閉模式取樣，間距是{" "}
          <Code>L / N</Code>，缺的只是周長的
          1/N，實際畫出來只看得到很細微的缺口，所以一律畫成開放的線。若之後仍想補上，把最後一段當成跳線，以頂點顏色隨形變漸顯。
        </>
      ),
    },
    {
      title: "星形去配合書法",
      body: (
        <>
          書法各輪廓的順序與起點在串接前就決定了，不能再動；星形是單一封閉輪廓，可以旋轉起點、反轉方向。所以以{" "}
          <Code>align(星形, 書法)</Code> 讓星形對齊書法。
        </>
      ),
    },
    {
      title: "align 最小化的是總距離，不是起點",
      body: (
        <>
          <Code>align</Code> 找的是所有對應點的距離總和最小的那一組，第 0 點只是
          N 項中的一項。原本預期星形的起點會靠近書法的起點（右上方的 <Ar>د</Ar>
          ），實際卻落在星形下方的內側交叉點：書法的點大多集中在中間與左邊，整體最佳的旋轉不保證起點對起點。形變不扭轉、移動量最小才是目的，起點位置只影響缺口落在哪裡，以及之後逐段畫出時從哪裡開始。缺口剛好落在交叉點上，有其他線經過，更不明顯。
        </>
      ),
    },
    {
      title: "POINT_COUNT 定為 2048",
      body: (
        <>
          書法的尖角、字母的點在點數少時會被磨平。以 <Ar>دهلي</Ar> 比較 1024 與
          2048 點，2048 的曲線明顯比較平滑，寫進{" "}
          <Code>src/lib/morph/constants.ts</Code>
          ，之後所有形狀都用這個數。代價很小：GPU 只多畫一千多段，CPU 每幀插值
          6144 個 float，JSON 大約變成兩倍。唯一要留意的是封閉形狀的{" "}
          <Code>align</Code> 是 O(N²)，計算量是 1024 的 4
          倍，雖然只在初始化時跑一次，仍要在手機上實測（單元 16）。
        </>
      ),
    },
    {
      title: "之後：隱藏跳線",
      body: (
        <>
          跳線會讓人誤以為字母之間有連筆，隱藏後比較好讀。單元 11 的 Max
          混色下黑色等於看不見，因此把跳線那幾段的頂點顏色寫成黑色即可，仍是一條線、一次
          draw call。範圍是前一個輪廓的終點 <Code>sourceT[starts[i] − 1]</Code>{" "}
          到下一個輪廓的起點 <Code>sourceT[starts[i]]</Code>，單元 11 已在 JSON
          輸出每個輪廓的起點與終點。
          形變成星形時，這幾段會變成星形的一部分，亮度要隨形變從 0 漸變到
          1。隱藏跳線在單元 11 實作，隨形變漸變留待之後。
        </>
      ),
    },
    {
      title: "第二個來源：Figma 匯出的 SVG",
      body: (
        <>
          需要特殊構圖的標題改在 Figma 排版、匯出 SVG，以{" "}
          <Code>readSvgPaths</Code> 讀成 <Code>d</Code> 字串後，與 fontkit
          共用後面整條流程。選 Figma 而非 Inkscape
          是因為使用者較多，之後新增圖形比較方便；以 <Ar>رحلة</Ar>{" "}
          實測，連寫與點位都正確。匯出時用 Outline text，不加
          stroke，直接打不含標音符號的文字（SVG 不經過 <Code>stripHarakat</Code>
          ）。
        </>
      ),
    },
    {
      title: "transform 由外而內串接，內層先作用",
      body: (
        <>
          每個元素的 <Code>transform</Code> 把自己的座標換算到父層。從每個{" "}
          <Code>&lt;path&gt;</Code> 往上走到根，把遇到的 transform
          依序放到最前面，得到外層在左的字串；SVG 的{" "}
          <Code>transform=&quot;A B&quot;</Code> 就是 A · B，B
          先作用在點上，正是巢狀的意思，不必自己乘矩陣。旋轉與平移不可交換，順序錯了位置就錯。Figma
          匯出時通常已烘焙好，合成邏輯以單元測試驗證。
        </>
      ),
    },
    {
      title: "取點間距依來源設定",
      body: (
        <>
          <Code>sampleSpacing</Code> 的單位是來源自己的座標：Amiri 每 em 1000
          單位，<Ar>دهلي</Ar> 約 1400 寬，間距 2；Figma 的 SVG 只有 64 寬，沿用
          2 只會取到約 32 點，所以設 0.1。兩者都取到數百點，重新取樣後細節足夠。
        </>
      ),
    },
    {
      title: "弧形構圖由建置腳本處理",
      body: "Figma 沒有內建文字沿路徑排列，外掛多半把字母拆開各自旋轉，阿拉伯文會變成獨立形而斷開連寫。在 Figma 中維持水平排版，弧形之後由建置腳本以純函式彎曲點座標（x 對應到圓弧上的角度）。",
    },
  ],
  pitfalls: [
    {
      title: "把段數當成點數",
      symptom: (
        <>
          每個輪廓都回到起點，但點數少了一個，間距也超過 <Code>spacing</Code>；
          <Code>spacing</Code> 大於整個輪廓時取到 NaN。
        </>
      ),
      cause: (
        <>
          <Code>ceil(長度 / spacing)</Code> 算出的是段數，當成點數之後，再以{" "}
          <Code>i / (點數 − 1)</Code> 讓最後一點落在終點，每段就變成{" "}
          <Code>長度 / (段數 − 1)</Code>
          。只有一段時分母是 0。
        </>
      ),
      fix: (
        <>
          變數改名為 <Code>segmentCount</Code>，點數是{" "}
          <Code>segmentCount + 1</Code>，
          <Code>fraction = i / segmentCount</Code>，分母至少是 1。
        </>
      ),
    },
    {
      title: "centerX 用了弧長的一半",
      symptom: "排序結果和輪廓在畫面上的位置對不起來。",
      cause: (
        <>
          <Code>length / 2</Code>{" "}
          是沿著輪廓走一半的距離，與它畫在哪裡無關；依它排序，排的其實是「哪個輪廓比較長」。
        </>
      ),
      fix: "取點時順便記錄 x 的最小與最大值，centerX 是兩者的中點。",
    },
    {
      title: "開放的線沿用封閉線的迴圈",
      symptom: "畫面看起來完全正常，沒有橫跨整個詞的線，也沒有任何錯誤訊息。",
      cause: (
        <>
          沿用單元 09 的迴圈：跑 <Code>N</Code> 次，終點用{" "}
          <Code>(i + 1) % N</Code>。但以 <Code>setPositions</Code>{" "}
          建立的開放線只有 <Code>N − 1</Code> 段，buffer 長度是{" "}
          <Code>(N − 1) × 6</Code>
          ，最後一次寫到陣列外。TypedArray
          超出範圍的寫入會被默默忽略，那條橫跨整個詞的線剛好沒畫出來，是碰巧，不是正確。
        </>
      ),
      fix: (
        <>
          迴圈跑 <Code>segmentCount = N − 1</Code> 次，終點是{" "}
          <Code>startOffset + 3</Code>。
        </>
      ),
    },
  ],
  verifications: [
    {
      id: "rtl",
      body: "線條描繪方向是由右往左。",
    },
    {
      id: "y-up",
      body: "在 three.js 中畫出的書法不上下顛倒，前端程式碼沒有任何 Y 軸翻轉。",
    },
    {
      id: "no-twist",
      body: "書法與星形之間形變時不扭轉。",
    },
    {
      id: "point-count",
      body: "比較 1024 與 2048 點後決定 POINT_COUNT，寫在 src/lib/morph/constants.ts。",
    },
    {
      id: "svg",
      body: "可選：Figma SVG 取出的點位置與連寫，與在 Figma 中看到的一致。",
    },
  ],
};

export default content;
