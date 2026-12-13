---
paths:
  - "scripts/build-glyphs.ts"
  - "scripts/lib/**"
  - "assets/calligraphy/**"
  - "src/data/glyphs/**"
---

# 阿拉伯文輪廓（建置腳本與書法）

紅線在 CLAUDE.md「阿拉伯文輪廓」；改規則時兩邊一起改，細節以這份為準。

## 排版引擎與字型

- 阿拉伯文需經 shaping 才能正確連寫與由右到左排列，`opentype.js` 支援不足。
- 排版引擎使用 **fontkit**（純 JavaScript，`font.layout(text)` 排版後以 `glyph.path.toSVG()` 取得路徑），不使用 harfbuzzjs。
- 字型採用 **Amiri**（OFL 授權）。
  - 單元 01 實測 Amiri 與 Noto Naskh Arabic，兩者以 fontkit 排出的結果都與瀏覽器（HarfBuzz）一致。
  - 選擇 Amiri 是因為與 DOM 引言使用的字型一致，且以 Bulaq 印刷體為基礎的古典 Naskh 風格符合 14 世紀的主題。
- 建置腳本使用的字型檔放在 `assets/fonts/`，並附上 OFL 授權檔（OFL 允許再散布，但須附授權條款）。
  - 只放阿拉伯文字型，且只保留 Regular 字重。
  - Noto Naskh Arabic 保留在 `assets/fonts/noto-naskh-arabic/` 作為單元 01 的比較紀錄，建置腳本不使用。
  - 思源宋體與 Source Serif 4 只在網頁端以 `next/font` 載入，不放進 `assets/fonts/`。
- 字型輪廓是字的外框而非筆畫中心線，線條會沿字的邊緣描繪，呈現類似霓虹燈管的效果，屬於預期行為。

## 建置流程

- 輪廓在**建置時**由 `scripts/build-glyphs.ts`（以 `pnpm tsx` 執行）產生：fontkit 排版或以 `readSvgPaths` 讀取 Figma SVG → 取得各字形的 SVG 路徑並依位置平移 → 以 `svg-path-properties` 沿路徑取點 → 存成 `src/data/glyphs/*.json`。前端只讀取 JSON。
- 兩種來源最終都是 SVG 路徑，共用同一支建置腳本取點：fontkit 產生的文字與 Figma 匯出的 SVG 都經由 `svg-path-properties` 取點後輸出 JSON。
  - 每個來源各自設定取點間距（`sampleSpacing`，單位是來源自己的座標：Amiri 每 em 1000 單位，SVG 則依畫布大小），讓每個字都取到數百個點。
- 建置腳本產生的 JSON（書法輪廓、點陣地球）**commit 進 repo**，Vercel 建置時不重新產生，因此不依賴 fontkit 與 world-atlas。
  - 資料需要更新時，以 `pnpm build:data` 手動重跑，變動可直接在 diff 中檢視。

## Figma 來源

- 需要特殊構圖的標題（例如終章的《Rihla》，調整字距或疊字），改用 **Figma** 手動排版，匯出 SVG 放在 `assets/calligraphy/*.svg`。
  - 選 Figma 而非 Inkscape 是因為使用者較多，之後新增圖形與協作較方便；單元 10 以 `رحلة` 實測，Figma 匯出的連寫與點位正確。
- 匯出設定：
  - 匯出時使用 Outline text（或先 Flatten），SVG 中不可留下 `<text>`（`readSvgPaths` 會丟出錯誤）。
  - 文字不加 stroke，否則外框化後會多出一圈輪廓。
  - 直接打**不含標音符號**的文字：SVG 來源不經過 `stripHarakat`。
- **弧形構圖不在 Figma 中做**：Figma 沒有內建文字沿路徑排列，外掛多半把字母拆開各自旋轉，阿拉伯文會變成獨立形而斷開連寫。
  - Figma 中維持水平排版，弧形由建置腳本以純函式彎曲點座標（x 對應到圓弧上的角度），附單元測試，半徑與角度可直接調整、不需重新匯出。

## 輸出座標

- 輸出的座標一律**四捨五入到小數點後 4 位**，控制檔案大小並讓 diff 易讀。
- **輸出的座標一律 Y 軸朝上**（與 three.js 相同），前端讀到 JSON 即可直接使用，不可再翻轉。座標系統分成兩段：
  - **中間階段統一用 SVG 座標（Y 軸朝下）**：`scripts/lib/shape.ts` 的 `layoutText` 把 fontkit 的字型座標（Y 軸朝上）翻成 SVG 座標輸出，與 Figma 匯出的 SVG 一致。
    - 兩種來源在取點前使用同一套座標，預覽時也可直接當 SVG 顯示。
  - **寫入 JSON 前統一翻回 Y 軸朝上**：只在 `scripts/build-glyphs.ts` 中翻轉一次，兩種來源共用。
  - `ShapedText` 的 `ascent`、`descent` 保留字型原始數值（Y 軸朝上），與 `glyphs[].d` 的座標方向相反，使用時注意變號（文字在輪廓中的範圍是 y = -ascent 到 y = -descent）。

## fontkit 實測結論

單元 01，fontkit 3.0.0：

- **Y 軸翻轉**：`glyph.path` 使用字型座標（Y 軸朝上），`layoutText` 先以 `scale(1, -1)` 翻轉，再 `translate(penX + xOffset, -yOffset)`（`yOffset` 也要變號）。
  - three.js 同樣是 Y 軸朝上，SVG 座標進入 3D 前要再翻回來（由 `build-glyphs.ts` 負責，見上方「輸出的座標一律 Y 軸朝上」）。
- **字形順序**：RTL 排版後，`glyphs` 與 `positions` 是**視覺順序**（第 0 個是畫面最左邊的字形），筆從 x = 0 往右累加 `xAdvance` 即可。
- **GSUB/GPOS**：Amiri 與 Noto Naskh Arabic 排出的 دهلي、رحلة、لا 都與瀏覽器（HarfBuzz）一致，包括以 GPOS 偏移擺放的點。
- **字元與 glyph 不是一對一**：兩套字型的 لا 都是兩個替換過的 glyph，而非單一合字；Noto 的字尾 ي 拆成無點字身加上獨立的點（`codePoints` 為空、`xAdvance` 為 0）。程式不可假設 `codePoints[0]` 存在。
- Amiri 的 `post` 表為 version 3，沒有字形名稱（`glyph.name` 為 `undefined`）；判斷是否被替換，比較 `glyph.id` 與 `font.glyphForCodePoint(cp).id`。

## 標音符號（harakat）

- **去掉標音符號（harakat），保留字母的點、hamza 與 shadda**：
  - 點是字母本身的一部分，去掉會變成別的字。
  - hamza 是子音。
  - shadda 表示子音重複，屬於拼寫的一部分，即使不標母音的文字也常寫出。
- 適用範圍：**所有會參與動畫的阿拉伯文**（3D 書法、形變目標）一律移除。
  - 標音符號是很小的獨立輪廓，描成外框線後會多出許多跳線，也會佔用 `POINT_COUNT`，影響美觀。
  - DOM 上靜態顯示的原文引言則保留（見 CLAUDE.md「阿拉伯文原文引言」）。
- 移除前先執行 `text.normalize('NFC')`，讓 `ا + U+0654` 這類組合先合成為 `أ`。
- 必須在**排版前的文字層**移除（U+064B–U+0650、U+0652、U+0656–U+065E、U+0670），不可排版後才從字形層刪除，否則連寫結果會錯。實作為 `scripts/lib/arabic.ts` 的 `stripHarakat`。
- **保留以下組合字元**：U+0651（shadda）、U+0653（maddah）、U+0654 與 U+0655（上方與下方的組合式 hamza）、U+065F（波浪形下方 hamza）。
  - hamza 與 maddah 的排除是 NFC 之後的第二道防線，避免 NFC 無法合成時誤刪而改變字義。

## 輪廓處理

- **自行切開輪廓**：把路徑依 `M` 指令切成獨立輪廓再取點，讓「串接前決定各段順序與起點」的對齊邏輯有輪廓可操作。
  - 輪廓**由右往左**排列，使線條描繪方向與阿拉伯文閱讀方向一致。
  - 排序依據是**每個輪廓實際的 x 座標**（例如 bbox 中心），不可依 glyph 陣列的順序：附加的點可能是獨立 glyph，在陣列中的位置與它實際畫在哪個字母上無關。
- **取點後先做輪廓聯集，再排序**：連寫的字母在接縫處互相重疊（各自是完整的封閉輪廓），只描外框時會在字裡留下多餘的線。
  - `scripts/lib/contours.ts` 的 `unionContours` 以 `@countertype/clipper2-ts` 依 **nonzero** 規則聯集（字型以 nonzero 判斷內外，洞的繞行方向相反而保留），每個輪廓從最右邊的點開始。
  - 兩種來源（fontkit、Figma SVG）都經過這一步，Figma 中不需手動 Union。
  - 聯集也讓輪廓與跳線變少（دهلي 從 7 個輪廓變成 5 個）。
  - 不使用 `clipper2-js`：它把 Angular 列為 peer dependency。
- **SVG 的讀取由 `scripts/lib/svg.ts` 的 `readSvgPaths` 負責**（含 Vitest 測試）：把各層 `transform` 烘焙進座標並轉成絕對指令後才取點，略過 `<defs>`、`<clipPath>` 與 `display:none`。
  - `svg-path-properties` 不會套用 transform，所以手動編輯或其他工具輸出的 SVG 也要經過這一步。
