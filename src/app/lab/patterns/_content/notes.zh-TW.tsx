import { Code } from "@/app/lab/_components";
import type { PatternsContent } from "./types";

const content: PatternsContent = {
  title: "設計模式",
  intro:
    "這個專案實際用到的設計模式。每一條先用一段白話說明，再講它在這裡怎麼運作、不這樣做會出什麼問題，最後列出對應的檔案。之後遇到新的模式再補上。",
  contentsLabel: "目錄",
  labels: {
    eli5: "一句話說明",
    details: "詳細說明",
    inProject: "在這個專案中",
    labUnits: "練習單元",
    related: "相關模式：",
  },
  patterns: [
    {
      id: "pipeline",
      name: "Pipeline（管線）",
      eli5: "像工廠的生產線：每個工作站只做一件事，做完交給下一站。想換掉其中一站，不必拆掉整條線。",
      details: (
        <>
          <p>
            形變流程拆成 <Code>sampleCurve</Code> → <Code>resample</Code> →{" "}
            <Code>normalize</Code> → <Code>align</Code>
            ，每一步的輸入與輸出都是一串點，每一步也都能單獨測試。
          </p>
          <p>
            <Code>sampleCurve</Code> 與 <Code>resample</Code> 的分工是一個例子：
            <Code>sampleCurve</Code> 只把函式變成「夠密」的點，t
            等距但弧長不等距（螺旋內密外疏）；把間距拉平的工作交給{" "}
            <Code>resample</Code>，它不管點從哪裡來，只看折線的實際長度。
          </p>
          <p>
            順序本身也有意義：<Code>normalize</Code> 只改座標、
            <Code>align</Code> 只改順序，但 <Code>align</Code>{" "}
            比較的是座標距離，兩個形狀大小、位置不同時，距離會被位移主導，所以置中縮放必須排在起點對齊之前。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/morph/",
          body: "resample、normalize、align、concatPoints，各自一個檔案、各自一份測試。",
        },
        {
          where: "src/data/shapes.ts、src/lib/morph/normalize.ts",
          body: (
            <>
              <Code>getNormalization</Code> 把 <Code>normalize</Code>{" "}
              要做的換算（中心與縮放倍率）和「套用它」分開。馬爾地夫的島嶼因此能跟旁邊的波浪套用同一個換算，不是各自
              normalize 後位置跑掉。
            </>
          ),
        },
        {
          where: "scripts/lib/glyph.ts",
          body: (
            <>
              <Code>buildGlyph</Code>
              ：切開輪廓 → 沿路徑取點 → 聯集 → 由右往左排序 → 串接 → 重新取樣 →
              置中縮放 → 翻轉 Y 軸並四捨五入。
            </>
          ),
        },
      ],
      related: ["canonical-format", "functional-core"],
    },
    {
      id: "canonical-format",
      name: "統一中間格式（Canonical Data Model）",
      eli5: "像出國時先把各種插頭都接上同一種轉接頭：插頭再多種，插座只需要一種。",
      details: (
        <>
          <p>
            數學曲線、星形多邊形、書法輪廓的來源完全不同，但進入形變流程前都會轉成同一種格式：
            <Code>Float32Array</Code>，內容是{" "}
            <Code>[x0, y0, z0, x1, y1, z1, ...]</Code>。下游的{" "}
            <Code>resample</Code>、<Code>align</Code>
            、畫線元件都不需要知道點是從哪裡來的。
          </p>
          <p>
            好處是新增一種素材時，只要寫一個「轉成點」的轉換器，其他程式碼都不用動。選{" "}
            <Code>Float32Array</Code> 而不是 <Code>{"{ x, y, z }[]"}</Code>
            ，是因為它可以直接寫進 GPU 的 buffer，也不會產生大量小物件。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/shapes/curves.ts",
          body: (
            <>
              <Code>sampleCurve</Code> 把任何 <Code>ParametricCurve</Code>{" "}
              轉成這個格式。
            </>
          ),
        },
        {
          where: "src/lib/shapes/star.ts",
          body: (
            <>
              <Code>starPolygon</Code> 直接輸出頂點，不需要經過{" "}
              <Code>sampleCurve</Code>。
            </>
          ),
        },
        {
          where: "src/data/glyphs/*.json",
          body: (
            <>
              JSON 只能存一般陣列，讀進來後以{" "}
              <Code>new Float32Array(json.points)</Code> 轉成同一個格式。
            </>
          ),
        },
      ],
      related: ["pipeline", "factory-closure"],
    },
    {
      id: "factory-closure",
      name: "Factory Function 與 Closure",
      eli5: "像先訂做一個專用的模具：規格在訂做時就檢查好，之後只要放進材料，就會壓出一樣的形狀。",
      details: (
        <>
          <p>
            <Code>{"archimedeanSpiral({ turns, innerRadius })"}</Code>{" "}
            不直接回傳點，而是回傳一個函式 <Code>{"(t) => Vec3"}</Code>
            。回傳的函式「記住」了建立時的參數，這就是 closure。
          </p>
          <p>
            參數驗證只在建立時做一次，錯誤的參數在那一刻就丟出{" "}
            <Code>RangeError</Code>，不會等到取樣才發現。所有曲線都是同一個型別{" "}
            <Code>ParametricCurve</Code>，所以 <Code>sampleCurve</Code>{" "}
            可以接受任何一種，不需要知道是螺旋還是波浪。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/shapes/curves.ts",
          body: (
            <>
              <Code>archimedeanSpiral</Code>、<Code>sineWaves</Code>、
              <Code>cubicBezierPath</Code>、<Code>circle</Code>、
              <Code>functionGraph</Code> 都回傳 <Code>ParametricCurve</Code>。
            </>
          ),
        },
      ],
      related: ["canonical-format", "illegal-states"],
    },
    {
      id: "functional-core",
      name: "Functional Core, Imperative Shell",
      eli5: "像廚師與外場：廚師只負責把食材變成菜，同樣的食材永遠做出同樣的菜；拿食材、送餐是外場的事。要試菜的味道，不必真的開店。",
      details: (
        <>
          <p>
            邏輯寫成純函式（core）：相同的輸入永遠得到相同的輸出，不讀寫檔案、不碰
            DOM 或 scene
            graph。讀寫外部世界的部分（shell）則盡量薄，只負責把資料拿進來、把結果送出去。
          </p>
          <p>
            這樣測試只需要準備輸入、比對輸出，不必建立暫存檔或模擬 three
            的物件。shell 裡幾乎沒有邏輯，也就不太需要測試。
          </p>
        </>
      ),
      inProject: [
        {
          where: "scripts/lib/glyph.ts",
          body: (
            <>
              core：<Code>buildGlyph</Code> 輸入 SVG 路徑、輸出{" "}
              <Code>GlyphData</Code>，測試完全不碰硬碟。
            </>
          ),
        },
        {
          where: "scripts/build-glyphs.ts",
          body: "shell：讀字型、排版、寫出 JSON。",
        },
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              core：<Code>getCameraState</Code> 只算出鏡頭狀態；套用到真正的
              camera 是元件在 <Code>useFrame</Code> 裡做的事。
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/VisibleLine.tsx",
          body: (
            <>
              shell：每幀依序呼叫純函式（<Code>getLineTransition</Code> →{" "}
              <Code>getLineMix</Code> → <Code>samplePathAhead</Code> →{" "}
              <Code>writeSegments</Code>），自己只讀 store、設定{" "}
              <Code>instanceCount</Code> 與 <Code>needsUpdate</Code>
              ，以及縮放材質的顏色。
            </>
          ),
        },
        {
          where: "src/app/_components/StationNav.tsx",
          body: (
            <>
              DOM 端的 shell：core <Code>getNavFill</Code>{" "}
              把進度換算成線的填色比例，元件只訂閱 store，把結果寫進元素的{" "}
              <Code>inlineSize</Code>。
            </>
          ),
        },
      ],
      related: ["pipeline", "out-parameter"],
    },
    {
      id: "single-source",
      name: "Single Source of Truth（單一資料來源）",
      eli5: "像全家共用一本行事曆：大家都看同一本，就不會有人記錯日期。",
      details: (
        <>
          <p>
            每一站的 progress 區間只寫在 <Code>timeline.ts</Code>
            ，而且只寫相對權重 <Code>{"{ id, flight, dwell }"}</Code>
            ，邊界由純函式換算。鏡頭、<Code>stationIndex</Code>
            、SKIP、文字層都從換算結果讀取，沒有任何模組另寫一份數字。
          </p>
          <p>
            如果兩個地方各寫一份，調整其中一份時另一份就會悄悄失準，例如按鈕跳到的位置和文字出現的位置對不上。站點資料也一律用
            id 查詢，不用 index，插入新站時才不會整排錯開。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/data/timeline.ts",
          body: (
            <>
              <Code>STATION_WEIGHTS</Code> 是站點順序唯一寫下的地方。SKIP
              與導覽的落點 <Code>STATION_LANDINGS</Code>{" "}
              由各站的停留序列算出一次，不另寫數字，序列調整時落點跟著移動，兩個按鈕也落在同一處。
            </>
          ),
        },
        {
          where: "src/lib/timeline/stations.ts",
          body: (
            <>
              <Code>buildStationRanges</Code> 把權重換算成邊界。
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>stationIndex</Code> 由 <Code>getStationIndex</Code>{" "}
              依同一份區間算出。
            </>
          ),
        },
        {
          where: "src/data/route.ts",
          body: (
            <>
              每個地點的座標只寫一次：中途點在 <Code>WAYPOINTS</Code>
              ，站點所在地取自 <Code>STOPS</Code>
              ，經過四次的城市仍然只有一筆資料。
            </>
          ),
        },
        {
          where: "src/app/_utils/stationStyle.ts",
          body: (
            <>
              每站配色只寫在 <Code>STOPS</Code>，3D 場景與 DOM 共用。
              <Code>getStationStyle</Code> 把配色轉成 CSS
              變數，文字層與站點列不再自己寫色碼。
            </>
          ),
        },
        {
          where: "src/lib/timeline/reduced.ts",
          body: (
            <>
              第二個版本是從第一個衍生出來的，不是另外寫一份：{" "}
              <Code>buildReducedRanges</Code> 與{" "}
              <Code>compileReducedDwell</Code> 把 <Code>STATION_RANGES</Code>{" "}
              與各站的停留序列轉成減少動態效果用的版本，所以調整權重或序列時，兩種模式會一起動。
            </>
          ),
        },
      ],
      related: ["derived-selector", "illegal-states"],
    },
    {
      id: "illegal-states",
      name: "Make Illegal States Unrepresentable",
      eli5: "像插座的形狀設計成錯的插頭插不進去：不必等通電了才發現插錯。",
      details: (
        <>
          <p>
            能用型別擋下的錯誤，就不留到執行時才檢查。例如「列表不可為空」寫成非空
            tuple <Code>{"readonly [T, ...T[]]"}</Code>
            ，傳入空陣列時 <Code>tsc</Code>{" "}
            就會報錯，函式裡也不需要再寫判斷。這類保證要用{" "}
            <Code>@ts-expect-error</Code> 測試，而且要跑過 <Code>tsc</Code>{" "}
            才算數，因為 Vitest 不做型別檢查。
          </p>
          <p>
            另一面是讓狀態說清楚：store 的初始 <Code>progress</Code> 是
            0，但「在開頭」和「還不知道在哪裡」是兩種不同的情況，所以另外用{" "}
            <Code>isSynced</Code> 區分，而不是從 0 猜。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/timeline/dwell.ts",
          body: (
            <>
              <Code>DwellSequence</Code> 的 <Code>steps</Code> 是非空
              tuple，每一步自帶權重，狀態和權重不會錯開。
            </>
          ),
        },
        {
          where: "src/lib/shapes/curves.ts、star.ts",
          body: (
            <>
              <Code>sineWaves</Code>、<Code>cubicBezierPath</Code>、
              <Code>layeredStar</Code> 的列表參數都是非空 tuple。
            </>
          ),
        },
        {
          where: "src/lib/line/mix.ts",
          body: (
            <>
              <Code>LineMix</Code> 的 <Code>source</Code> 型別是{" "}
              <Code>LitState | null</Code>，寫不進 <Code>"cloud"</Code>。type
              predicate <Code>isLit</Code>（回傳型別為{" "}
              <Code>state is LitState</Code>）讓 TypeScript
              知道判斷通過代表什麼，不需要 <Code>as</Code>。
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>isSynced</Code> 在 Lenis 第一次寫入前為 <Code>false</Code>。
            </>
          ),
        },
        {
          where: "src/data/route.ts",
          body: (
            <>
              <Code>Visit</Code> 是{" "}
              <Code>{"{ station: StationId } | { place: PlaceId }"}</Code>
              ，中途點無法標成站點，再次經過的站點城市則寫成{" "}
              <Code>{"{ place }"}</Code>。型別謂詞 <Code>isStationId</Code> 讓{" "}
              <Code>getPlaceCoordinates</Code> 不需 <Code>as</Code> 就能查{" "}
              <Code>STOPS</Code>。
            </>
          ),
        },
      ],
      related: ["factory-closure", "single-source"],
    },
    {
      id: "out-parameter",
      name: "Out Parameter（重複使用物件）",
      eli5: "像自備環保杯：每次買飲料都用同一個杯子，不必每次拿新的紙杯，也不會堆出一桶垃圾。",
      details: (
        <>
          <p>
            每幀呼叫的函式不建立新物件，而是把結果寫進呼叫端準備好的{" "}
            <Code>out</Code>，計算用的暫存向量也放在模組層級重複使用。每秒 60
            幀時，每幀建立幾個物件就是每秒幾百個，垃圾回收（GC）一啟動，畫面就會卡一下。
          </p>
          <p>
            <Code>out</Code>{" "}
            是必填參數，不提供預設值：預設參數每次呼叫都會重新求值，等於每幀仍然建立一個物件。只在載入時執行一次的函式（例如{" "}
            <Code>sampleCurve</Code>）則照常回傳新物件，可讀性比較重要。
          </p>
          <p>
            嚴格來說這違反了純函式的定義：純函式不修改外部的任何東西，而寫進{" "}
            <Code>out</Code>{" "}
            就是修改呼叫端的物件。本專案說的「純函式」比較寬鬆：結果只取決於參數，不依賴
            React 與 scene graph，唯一的副作用是寫進明確傳入、文件寫明的{" "}
            <Code>out</Code>。測試一樣簡單：建一個 <Code>out</Code>
            、呼叫、檢查內容。在內部建立新陣列再填值的函式（例如{" "}
            <Code>placePoints</Code>）仍是嚴格的純函式，因為外部看不到這些修改。
          </p>
          <p>
            注意
            aliasing（兩個名字指向同一塊資料）：不要把同一個陣列同時當成「讀的來源」和「寫的{" "}
            <Code>out</Code>
            」。這就像一邊看著一張紙抄寫，一邊把結果寫在同一張紙上：還沒讀到的字，已經被新寫的蓋掉了。例如{" "}
            <Code>writeSegments(points, closed, points)</Code>{" "}
            寫第一段時就覆蓋了後面還要讀的點。回傳新陣列的函式不會遇到這個問題，因為它一定寫在一張新的紙上。所以每個
            buffer 只負責一件事：要嘛是來源，要嘛是 <Code>out</Code>。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              <Code>getCameraState(progress, lut, out)</Code>，以及模組層級的{" "}
              <Code>_next</Code> 等暫存向量。
            </>
          ),
        },
        {
          where: "src/lib/line/",
          body: (
            <>
              三種 <Code>out</Code>：<Code>samplePathAhead</Code> 寫進{" "}
              <Code>Float32Array</Code>，<Code>getLineMix</Code>{" "}
              寫進一個小物件，<Code>writeSegments</Code> 直接寫進{" "}
              <Code>Line2</Code> 既有的線段 buffer。
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/VisibleLine.tsx",
          body: (
            <>
              呼叫端的做法：<Code>_transition</Code>、<Code>_mix</Code>、
              <Code>_pathPoints</Code>、<Code>_color</Code>{" "}
              都在模組層級建立一次，每幀傳進去。
            </>
          ),
        },
        {
          where: "src/app/_components/Scene/GlobePoints.tsx",
          body: (
            <>
              同樣是呼叫端的做法，再加上「沒變就不寫」：
              <Code>getDotMotion</Code> 寫進 <Code>_motion</Code>、
              <Code>moveDots</Code> 寫進 position buffer，並以{" "}
              <Code>written</Code> ref
              記住上次寫入時的步驟與進度，地球靜止時不會每幀重寫 8,652 顆點。
            </>
          ),
        },
        {
          where: "src/app/lab/(details)/09/_components/Scene/FatLine.tsx",
          body: (
            <>
              lab 單元 09 的粗線，同樣的原則：逐幀寫入既有的{" "}
              <Code>instanceStart</Code> buffer，不呼叫會重建 buffer 的{" "}
              <Code>setPositions()</Code>。
            </>
          ),
        },
        {
          where: "src/lib/camera/reduced.ts",
          body: (
            <>
              一個 <Code>out</Code> 帶出兩個結果：<Code>getReducedRail</Code> 把{" "}
              <Code>railProgress</Code> 與 <Code>opacity</Code> 寫進傳入的物件。
              <Code>RailCamera</Code> 與 <Code>ReducedFade</Code>{" "}
              各在模組層級備一份，每幀都不配置物件。
            </>
          ),
        },
      ],
      related: ["lookup-table", "functional-core"],
    },
    {
      id: "lookup-table",
      name: "Lookup Table（預先計算）",
      eli5: "像考試前先把九九乘法表背熟：考試時直接查，不必每題重算。",
      details: (
        <>
          <p>
            鏡頭軌道在初始化時沿曲線取密集的樣本，把位置、tangent 和 up
            向量存進一個 <Code>Float32Array</Code>
            。每幀只要找到相鄰兩筆資料做線性插值，不在每幀呼叫{" "}
            <Code>getPointAt</Code>。
          </p>
          <p>
            昂貴而且需要逐步累積的計算（parallel transport 與
            levelling）全部在建表時完成，
            <Code>getCameraState</Code>{" "}
            完全不知道它們的存在。代價是記憶體，精度也取決於取樣數，所以
            levelling 的速率依弧長計算，結果不隨取樣數改變。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/lib/camera/rail.ts",
          body: (
            <>
              建表與查表：<Code>readRailAt</Code> 讀取 <Code>RailLUT</Code>{" "}
              在任意 <Code>u</Code> 的某個欄位，<Code>getCameraState</Code> 與{" "}
              <Code>samplePathAhead</Code> 都透過它查表。
            </>
          ),
        },
        {
          where: "src/data/rail.ts",
          body: "軌道的控制點與建好的查找表。",
        },
        {
          where: "src/data/line.ts",
          body: (
            <>
              不建表的預先計算：<Code>STATION_WORLD_SHAPES</Code>{" "}
              在載入時就把每個形狀擺好（<Code>placePoints</Code>
              ）並算出跳線的調暗倍率（<Code>getSegmentDimming</Code>
              ），每幀只需要複製結果。
            </>
          ),
        },
      ],
      related: ["out-parameter", "functional-core"],
    },
    {
      id: "derived-selector",
      name: "在 Selector 中衍生資料",
      eli5: "像只訂閱「到站通知」，而不是每秒的 GPS 位置：位置一直在變，但你只在到站時才被叫醒。",
      details: (
        <>
          <p>
            <Code>progress</Code> 每幀都在變。元件如果直接訂閱它，每幀都會
            re-render。改成在 selector 裡把它換算成低頻的值，zustand 會用{" "}
            <Code>Object.is</Code> 比較 selector 的結果，只有結果改變時元件才
            re-render。
          </p>
          <p>
            selector 也是處理「還不知道」的地方：未同步時直接回傳{" "}
            <Code>null</Code>，與「沒有下一站」走同一條路徑，交給{" "}
            <Code>AnimatePresence</Code> 處理。真正需要每幀讀取{" "}
            <Code>progress</Code> 的地方（<Code>useFrame</Code>
            ）則用 <Code>getState()</Code>，完全不訂閱。DOM
            需要每幀跟著變時，改在 React 之外訂閱：在 effect 中呼叫{" "}
            <Code>useScrollStore.subscribe</Code>，透過 ref 直接寫入
            style（transient update），不觸發 re-render。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/app/_components/SkipButton.tsx",
          body: (
            <>
              selector 回傳下一個落點的 progress，只在經過落點時改變。第二個
              selector <Code>isFinale</Code> 把 progress
              換成布林值，只在進入最後一站的停留段時翻轉，同一顆按鈕因此在「下一站」與「重新啟程」之間換標籤，不需要逐幀重新渲染。
            </>
          ),
        },
        {
          where: "src/app/_components/StationNav.tsx",
          body: (
            <>
              以 selector 訂閱 <Code>stationIndex</Code> 點亮目前的站，
              <Code>progress</Code> 則只在點擊時以 <Code>getState()</Code>{" "}
              讀一次：事件回呼只需要當下的值，不需要每幀重新渲染。線的填色則以{" "}
              <Code>useScrollStore.subscribe</Code> 搭配 ref 每幀更新。
            </>
          ),
        },
        {
          where: "src/stores/scroll.ts",
          body: (
            <>
              <Code>stationIndex</Code> 是存進 store 的低頻欄位，DOM 元件以
              selector 訂閱它。
            </>
          ),
        },
      ],
      related: ["single-source", "illegal-states"],
    },
    {
      id: "external-subscription",
      name: "訂閱 React 之外的來源",
      eli5: "像訂閱天氣警報，而不是每分鐘自己跑去氣象站看：有變化才會通知你，之前什麼都不用做。",
      details: (
        <>
          <p>
            減少動態效果的設定在瀏覽器裡，不是 React 的 state。{" "}
            <Code>useSyncExternalStore</Code> 就是為這種來源設計的：
            <Code>subscribe</Code> 加上 <Code>change</Code>{" "}
            監聽並回傳移除它的函式，<Code>getSnapshot</Code> 讀目前的值，
            <Code>getServerSnapshot</Code>{" "}
            給伺服器渲染用的值。兩個函式都寫在模組層級：若每次 render 都產生新的{" "}
            <Code>subscribe</Code>，React 會每次都先取消再重新訂閱。
          </p>
          <p>
            每幀執行的程式碼不能因為設定改變就重新渲染，所以把值存在 ref
            裡再讀。Motion 內建的 <Code>useReducedMotion</Code>{" "}
            只在掛載時讀一次，切換設定要重新整理才看得到；這個 hook
            才讓切換即時生效。本身不是 React state 的數字，可以完全不經過
            React：每幀直接寫進元素。
          </p>
        </>
      ),
      inProject: [
        {
          where: "src/hooks/usePrefersReducedMotion.ts",
          body: (
            <>
              訂閱本身：<Code>matchMedia</Code> 的 <Code>change</Code>{" "}
              事件，伺服器端的值是 <Code>false</Code>。
            </>
          ),
        },
        {
          where: "src/hooks/useLineTransition.ts",
          body: (
            <>
              把設定存在 ref，回傳一個永遠不變的函式，所以在{" "}
              <Code>useFrame</Code>{" "}
              裡呼叫它的八個場景元件，不會因為切換設定而重建。
            </>
          ),
        },
        {
          where: "src/app/lab/(details)/16/_components/Demo.tsx",
          body: (
            <>
              另一種做法：driver 的計數不是 React state，所以每幀透過 ref
              直接寫進元素，完全不重新渲染。只有設定本身來自 hook。
            </>
          ),
        },
      ],
      related: ["derived-selector", "out-parameter"],
    },
  ],
};

export default content;
