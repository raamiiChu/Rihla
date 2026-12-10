import { Code } from "@/app/lab/_components";
import type { ShapesContent } from "./types";

const content: ShapesContent = {
  title: "形狀素材",
  intro:
    "各站形變目標的數學原理，以及可以即時調整的預覽。螺旋與星紋預覽的參數調好後，下方的程式碼可以直接複製到形狀表；其他預覽用來理解原理，正式的參數取自設計稿。德里的書法另見單元 10。",
  contentsLabel: "目錄",
  basics: {
    title: "從函式到點",
    eli5: "想像你閉著眼睛拿筆，旁邊有人喊「走到一半了」「走到四分之三了」，每喊一次你就在紙上點一個點。「走法」是曲線，「點點點」是取樣。點得疏密不均也沒關係，後面有人會把它們重新排得一樣遠。",
    details: (
      <>
        <p>
          每種曲線都寫成參數方程式{" "}
          <Code>{"ParametricCurve = (t) => Vec3"}</Code>
          ：t 從 0 走到 1，每個 t 對應一個點。<Code>sampleCurve</Code> 在等距的
          t 上取值，產生 <Code>Float32Array</Code>。
        </p>
        <p>
          開放曲線取 <Code>t = i / (vertexCount − 1)</Code>
          ，兩端都包含；封閉曲線取 <Code>t = i / vertexCount</Code>
          ，最後一點不重複起點，因為 <Code>resample</Code>{" "}
          會自己補上回到起點的那一段。
        </p>
        <p>
          等距的 t
          不等於等距的弧長：螺旋外圈每一步走得比內圈遠，貝茲曲線在控制點附近會放慢。所以取樣只要「夠密」就好，把間距拉平交給{" "}
          <Code>resample</Code>。
        </p>
        <p>
          預覽中的金色圓點是線的起點，也就是形變時線開始鬆開、重新編織的地方。虛線圓是半徑
          1 的單位圓：除了船帆，預覽都先經過 <Code>normalize</Code>
          ，和形變流程看到的一樣。
        </p>
      </>
    ),
  },
  labels: {
    eli5: "一句話說明",
    station: "用在哪一站",
    details: "數學原理",
    params: "參數",
    preview: "預覽",
  },
  shapes: [
    {
      id: "spiral",
      name: "阿基米德螺旋",
      station:
        "麥加。朝聖者繞行卡巴天房，一圈接一圈；螺旋的每一圈間距相同，看起來像一組同心的軌道。",
      eli5: "像蚊香：從中間開始，一邊繞圈一邊往外走，每一圈之間的距離都一樣。",
      details: (
        <>
          <p>
            平面上的點可以用極座標表示：離原點的距離 r，以及從 x
            軸正向逆時針量起的角度 θ，換算成 <Code>x = r cos θ</Code>、
            <Code>y = r sin θ</Code>。
          </p>
          <p>半徑與角度都從起點值線性走到終點值（lerp）：</p>
          <ul className="list-disc space-y-1 ps-5">
            <li>
              <Code>radius(t) = innerRadius + (1 − innerRadius) × t</Code>
            </li>
            <li>
              <Code>angle(t) = START_ANGLE + 2π × turns × t</Code>，
              <Code>START_ANGLE</Code> 是 π/2，從正上方開始，與星形一致。
            </li>
          </ul>
          <p>
            從角度公式解出 t 再代進半徑公式，得到 <Code>r = a + bθ</Code>
            ：半徑對角度是線性的，這就是阿基米德螺旋的定義。角度每轉一圈，半徑固定增加{" "}
            <Code>(1 − innerRadius) / turns</Code>
            ，所以每一圈的間距相同。對數螺旋（鸚鵡螺殼）的半徑則隨角度指數成長，越外圈間距越大。
          </p>
        </>
      ),
      params: [
        {
          name: "turns",
          body: "繞幾圈，大於 0，不必是整數。0.25 圈時終點在左邊。",
        },
        {
          name: "innerRadius",
          body: (
            <>
              內圈佔外圈的比例，範圍是 [0, 1)。外半徑固定為 1，因為大小之後由{" "}
              <Code>normalize</Code> 與時間軸的擺放決定；等於 1
              時會變成同一個圓重複繞，大於 1 則螺旋往內收。
            </>
          ),
        },
      ],
    },
    {
      id: "sine-waves",
      name: "正弦波疊加",
      station:
        "目前沒有站點使用。馬爾地夫與廷巴克圖原本以它畫海浪與沙丘，現在改用設計稿的公式（見「函式圖形」）；保留作為實驗新形狀的工具。",
      eli5: "像往水裡丟幾顆不同大小的石頭，水面上的波紋疊在一起：只有一條波很規則，幾條不同節奏的波疊起來就像真的海面。",
      details: (
        <>
          <p>
            每一條波是 <Code>amplitude × sin(2π × frequency × t + phase)</Code>
            ，所有波的 y 直接相加。x 由 t 線性決定，從 −1 走到 1；y 依 t
            計算而不是依 x，所以 <Code>frequency</Code>{" "}
            的意思是「整個寬度裡有幾個週期」。
          </p>
          <p>
            頻率互為整數倍時，波形每隔一段就重複；頻率不成整數比時，在這個寬度內來不及重複，看起來就不規則。這種不規則是確定性的，沒有亂數，同樣的參數每次畫出來都一樣。
          </p>
          <p>
            沙丘一邊是迎風的緩坡，一邊是背風的陡坡，但正弦波是對稱的。照鋸齒波的
            Fourier 級數疊加（振幅 1、½、⅓，頻率
            f、2f、3f），波峰就會往一邊傾斜。按「沙丘」按鈕可以看到這組參數。
          </p>
          <p>
            <Code>normalize</Code>{" "}
            縮放時保持長寬比，所以振幅是相對於寬度的：振幅越大，波越陡。
          </p>
        </>
      ),
      params: [
        { name: "amplitude", body: "波峰的高度。" },
        {
          name: "frequency",
          body: "整個寬度內的週期數；0 時這一項變成常數，整條波上下平移。",
        },
        {
          name: "phase",
          body: "左右平移，單位是弧度。π/2 讓 t = 0 從波峰開始。",
        },
      ],
    },
    {
      id: "function-graph",
      name: "函式圖形",
      station:
        "馬爾地夫的兩道海浪，以及廷巴克圖的三層沙丘。公式直接取自設計稿。",
      eli5: "像在方格紙上畫函數圖：從左走到右，每走一小步就照公式算出高度、點一個點。改成從右走到左，畫出來的線一樣，只是筆的方向相反。",
      details: (
        <>
          <p>
            <Code>functionGraph(x0, x1, f)</Code> 讓 x 隨 t 從 x0 線性走到 x1，y
            直接是 <Code>f(x)</Code>。和「正弦波疊加」不同，y 依 x
            計算，所以設計稿裡的{" "}
            <Code>{"(x) => -0.2 + 0.11 * Math.sin(x * 7)"}</Code>{" "}
            可以原封不動貼進來，不必換算成「整個寬度裡有幾個週期」的頻率與相位。
          </p>
          <p>
            x1 小於 x0
            時，同一條曲線改從右往左畫。幾條波浪上下排列時，一條往右、一條往左，前一條的終點就在下一條的起點旁邊，跳線最短。
          </p>
          <p>
            x0 等於 x1 時整條線縮成一個點，會丟出 <Code>RangeError</Code>。
            <Code>f</Code>{" "}
            本身不檢查：每次取樣都檢查一次不划算，只要它在範圍內都回傳有限的 y
            即可。
          </p>
        </>
      ),
      params: [
        { name: "x0, x1", body: "起點與終點的 x，兩者必須不同。" },
        { name: "f", body: "高度函式：輸入 x，回傳 y。" },
      ],
    },
    {
      id: "layered-star",
      name: "多層星形多邊形",
      station: "撒馬爾罕。以 {8/3} 為基礎，疊出伊斯蘭幾何星紋的層次。",
      eli5: "在圓上平均畫 8 個點，從一點出發，每次跳過 3 個點連線，一筆就能畫完一顆星星。再畫幾顆大小、角度不同的星星疊在一起，就成了花紋。",
      details: (
        <>
          <p>
            星形多邊形 {"{n/k}"}：圓上 n 個點，每次往前跳 k 個點。n 與 k
            互質時，一筆會經過所有的點才回到起點；有公因數時會提早回到起點，畫不完，所以{" "}
            <Code>starPolygon</Code> 會丟出 <Code>RangeError</Code>
            。預覽中調出不合法的組合，就會看到這個錯誤訊息。
            {"{n/k}"} 與 {"{n/(n − k)}"} 是同一個形狀，只是方向相反。
          </p>
          <p>
            每一層是 <Code>starPolygon(n, k)</Code> 乘上半徑，再用 2D
            旋轉矩陣逆時針轉 θ：
          </p>
          <ul className="list-disc space-y-1 ps-5">
            <li>
              <Code>x′ = x cos θ − y sin θ</Code>
            </li>
            <li>
              <Code>y′ = x sin θ + y cos θ</Code>
            </li>
          </ul>
          <p>
            各層由 <Code>concatPoints</Code>{" "}
            串成一條開放的線。開放的線不會自動補上回到起點的那一段，所以每一層都在結尾重複自己的第一點（n
            + 1
            個頂點），否則每層的最後一條邊會被「跳到下一層」取代。預覽中的虛線就是層與層之間的連接線，屬於設計的一部分，之後會調暗。
          </p>
        </>
      ),
      params: [
        { name: "n", body: "圓上的點數，至少 3。" },
        { name: "k", body: "每次跳幾個點，1 到 n − 1，且與 n 互質。" },
        { name: "radius", body: "這一層的半徑，大於 0。" },
        { name: "rotation", body: "這一層逆時針轉的角度，單位是弧度。" },
      ],
    },
    {
      id: "bezier",
      name: "三次貝茲曲線",
      station: (
        <>
          泉州（刺桐）。據他記述，刺桐港停滿了中國的大船（
          <i lang="en">junk</i>
          ）；以幾段貝茲曲線組成一面船帆。
        </>
      ),
      eli5: "線從一個點走到另一個點，中間有兩塊磁鐵把線往旁邊拉。磁鐵本身不在線上，但決定了線怎麼彎。",
      details: (
        <>
          <p>
            一段曲線由 4 個點決定：P0、P3 是起點與終點，曲線一定經過；P1、P2
            是控制點（預覽中的空心圓），曲線通常不經過。公式是四個點的加權平均：
          </p>
          <p>
            <Code>
              B(u) = (1 − u)³ P0 + 3(1 − u)² u P1 + 3(1 − u) u² P2 + u³ P3
            </Code>
          </p>
          <p>
            四個權重加起來永遠是 1；u = 0 時只剩 P0，u = 1 時只剩 P3。Figma、CSS
            的 <Code>cubic-bezier()</Code>、SVG 的 <Code>C</Code>{" "}
            指令用的都是這條公式。
          </p>
          <p>
            多段串接時，前一段的 P3 必須等於下一段的 P0，否則會丟出{" "}
            <Code>RangeError</Code>
            。預覽中相鄰兩段共用同一個錨點（實心圓），怎麼拖都不會斷開。整條路徑的
            t 放大成 <Code>t × 段數</Code>
            ，整數部分是第幾段、小數部分是段內的 u；t = 1
            時段號會超出範圍，要夾在最後一段，u 正好是 1。
          </p>
          <p>
            每一段分到同樣長的 t，不管實際長度，所以短的段點比較密，之後一樣交給{" "}
            <Code>resample</Code> 拉平。這個預覽不經過 <Code>normalize</Code>
            ，點會停在拖到的位置。
          </p>
          <p>
            設計稿的帆用二次貝茲曲線（只有一個控制點 Q）。
            <Code>quadraticBezier</Code>{" "}
            把它升階成畫出同一條曲線的三次：兩個控制點各放在從端點往 Q 走 2/3
            的位置，也就是 <Code>P1 = P0 + ⅔(Q − P0)</Code>、
            <Code>P2 = P3 + ⅔(Q − P3)</Code>
            。展開兩條公式比較係數即可驗證。直線則用 <Code>lineSegment</Code>
            ：控制點放在 1/3 與 2/3，t
            沿直線等速前進。這樣直線、二次、三次曲線都能放進同一個{" "}
            <Code>cubicBezierPath</Code>。
          </p>
          <p>
            這個預覽保留最早的單面帆，用來體會控制點的作用；泉州實際的帆與船身怎麼組成，見「組合多段形狀」。
          </p>
        </>
      ),
      params: [
        {
          name: "lineSegment(from, to)",
          body: "一段直線，回傳 CubicBezier。",
        },
        {
          name: "quadraticBezier(start, control, end)",
          body: "一段二次貝茲曲線，回傳畫出同一條曲線的 CubicBezier。",
        },
        {
          name: "segments",
          body: (
            <>
              一串 <Code>[P0, P1, P2, P3]</Code>
              ，首尾相接。最後一段的終點等於第一段的起點時，以{" "}
              <Code>{"closed: true"}</Code> 取樣。
            </>
          ),
        },
      ],
    },
    {
      id: "circle",
      name: "圓",
      station: "廷巴克圖的落日。",
      eli5: "像用圓規畫圓：針腳插在圓心，筆尖從 12 點鐘方向出發，逆時針繞一圈回到原處。",
      details: (
        <>
          <p>
            角度是 <Code>START_ANGLE + 2π × t</Code>，<Code>START_ANGLE</Code>{" "}
            為 π/2，所以從頂端 (0, radius) 出發，和 <Code>starPolygon</Code>{" "}
            一樣逆時針，t = 1 時回到頂端。圓心固定在原點，位置交給{" "}
            <Code>transformPoints</Code>。
          </p>
          <p>
            單獨作為形狀時以 <Code>{"closed: true"}</Code> 取樣，
            <Code>resample</Code> 會補上回到起點的那段。放進 <Code>parts</Code>{" "}
            時整條線是開放的，沒有人補最後一段，要以{" "}
            <Code>{"closed: false"}</Code>{" "}
            取樣，讓最後一點重複起點，圓才會閉合。
          </p>
        </>
      ),
      params: [{ name: "radius", body: "半徑，大於 0。" }],
    },
    {
      id: "parts",
      name: "組合多段形狀",
      station:
        "泉州（船身與三面帆）、廷巴克圖（落日與沙丘）、馬爾地夫（兩道海浪）。撒馬爾罕的多層星紋也走同一條路。",
      eli5: "像用印章拼圖：先刻一枚帆形的印章，蓋三次，每次換大小、換位置，就有三面帆。最後用一條線依序穿過所有圖案，從一個圖案換到下一個時盡量走近路。",
      details: (
        <>
          <p>
            <Code>{'kind: "parts"'}</Code> 接收一串 <Code>Float32Array</Code>
            ，依序串接成一條開放的線，再整體 <Code>resample</Code> 與{" "}
            <Code>normalize</Code>。段與段之間的連接線記成 <Code>jumps</Code>
            ，畫的時候調暗。
          </p>
          <p>
            <Code>transformPoints</Code> 先縮放再平移，每個座標是{" "}
            <Code>p × scale + offset</Code>。<Code>scale</Code>{" "}
            可以是一個數字（等比例）或 <Code>[x, y, z]</Code>
            （各軸分開）。泉州的帆先畫成寬高各
            1、帆腳在原點的單位帆，三面帆只是三組 <Code>scale</Code> 與{" "}
            <Code>offset</Code>。最後還有 <Code>normalize</Code>
            ，所以數字只需要決定各段之間的相對比例。
          </p>
          <p>
            順序與方向決定跳線多長。線從哪裡開始則由進場線決定：含最低點的那一段移到最前面，從較低的一端開始（頭尾相連的段落從最低點開始），其他段維持原本的順序。所以泉州的資料先列三面帆（從船頭往後），船身放最後：船身會被移到最前面，從船尾畫到船頭，接著就是第一面帆。廷巴克圖由遠到近列出沙丘，每層方向交替，最近的那層會被移到最前面。
          </p>
          <p>
            帆上的竹骨是一條 Z
            字形折線，兩端要剛好落在帆的邊緣上，連接線才會和外框重疊、不另外露出來。前緣是直線，x
            直接按比例算；後緣是二次貝茲曲線，從帆頂到帆腳 y
            只會往下，所以用二分法找：取 t
            區間的中點，看那一點比目標高還是低，丟掉不可能的那一半，重複 32 次。
          </p>
        </>
      ),
      params: [
        {
          name: "scale",
          body: "一個數字，或各軸分開的 [x, y, z]；負值會鏡像。預設 1。",
        },
        { name: "offset", body: "縮放之後的平移 [x, y, z]。預設不移動。" },
      ],
    },
  ],
  preview: {
    spiral: { figure: "阿基米德螺旋的預覽" },
    sineWaves: {
      figure: "正弦波疊加的預覽",
      wavesLabel: "海浪",
      dunesLabel: "沙丘",
      componentLabel: "波",
    },
    layeredStar: { figure: "多層星形多邊形的預覽", layerLabel: "層" },
    bezier: {
      figure: "貝茲曲線船帆的預覽",
      hint: "拖曳實心的錨點與空心的控制點。",
    },
  },
};

export default content;
