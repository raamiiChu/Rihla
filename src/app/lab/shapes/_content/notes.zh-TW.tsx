import { Code } from "@/app/lab/_components";
import type { ShapesContent } from "./types";

const content: ShapesContent = {
  title: "形狀素材",
  intro:
    "各站形變目標的數學原理，以及可以即時調整的預覽。預覽的參數調好後，下方的程式碼可以直接複製到形狀表。德里的書法另見單元 10。",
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
        "馬爾地夫的海浪，以及廷巴克圖的沙丘。同一個函式，差別只在疊加哪幾條波。",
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
        </>
      ),
      params: [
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
