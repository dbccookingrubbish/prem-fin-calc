# 保費融資計算器 — 設計方案

## 三個設計方向

### 方向 A：精英銀行風格（Elite Banking）
沉穩深藍配金色點綴，彷彿私人銀行的 iPad 應用，傳達信任與專業。
**機率：0.07**

### 方向 B：現代金融科技（FinTech Clarity）
白底配深靛藍，乾淨的卡片式佈局，強調數字清晰度，適合快速操作。
**機率：0.04**

### 方向 C：深色專業工具（Dark Professional Tool）
深色底配翡翠綠高亮，類似彭博終端機的質感，數字在深色背景下更易閱讀。
**機率：0.09**

---

## 選定方向：A — 精英銀行風格（Elite Banking）

### Design Movement
Private Banking Digital Interface — 參考私人銀行 iPad 工具的視覺語言，結合現代 FinTech 的清晰度。

### Core Principles
1. **數字優先**：所有排版決策以數字可讀性為最高優先
2. **克制的奢華**：金色點綴用於強調，不濫用
3. **觸控友好**：所有互動元素最小 44px，適合手指操作
4. **分層資訊**：輸入區 → 計算區 → 結果區，視覺層次分明

### Color Philosophy
- 主色：深海軍藍 `oklch(0.22 0.05 255)` — 傳達穩定與信任
- 強調色：香檳金 `oklch(0.78 0.12 85)` — 代表財富與精緻
- 背景：溫暖米白 `oklch(0.97 0.008 80)` — 避免冷硬的純白
- 成功色：翡翠綠 `oklch(0.55 0.15 160)` — 正數盈利
- 警示色：琥珀橙 `oklch(0.72 0.18 55)` — 提醒注意

### Layout Paradigm
- 手機：單欄滾動，步驟式表單（Step 1 → 2 → 3 → 結果）
- iPad：左側輸入面板（40%）+ 右側即時結果面板（60%）
- 頂部固定導航欄顯示當前 HIBOR 數據

### Signature Elements
1. **金色分隔線**：區分各輸入區塊
2. **數字字體**：使用等寬數字字體（Tabular nums）確保對齊
3. **結果卡片**：每年退保數據以卡片形式呈現，正值綠色，負值紅色

### Interaction Philosophy
- 即時計算：任何輸入變更立即更新結果（無需按確認）
- 觸覺反饋：按鈕按下有微縮動畫
- 滑動切換：美元/港元切換用 Toggle，帶滑動動畫

### Animation
- 數字變更：`countUp` 動畫，200ms ease-out
- 卡片入場：stagger 30ms，從下方 8px 淡入
- 頁面切換：水平滑動，300ms ease-in-out

### Typography System
- 標題：`Playfair Display` — 精緻的 Serif，傳達專業感
- 正文/標籤：`IBM Plex Sans` — 清晰的 Sans-serif，數字等寬
- 數字顯示：`font-variant-numeric: tabular-nums` 確保對齊

### Brand Essence
**「保費融資計算器 — 為香港保險顧問而設計的專業工具」**
個性形容詞：精準、可信、高效

### Brand Voice
- 標題語氣：直接、專業，無廢話
- 例句 1：「即時計算，清晰呈現每年退保淨值」
- 例句 2：「輸入保單資料，一鍵生成融資方案」
- 禁用：「歡迎使用」、「開始體驗」等泛用語

### Wordmark & Logo
金色菱形框內含「PF」字樣（Premium Finance 縮寫），字體使用 Playfair Display 斜體

### Signature Brand Color
香檳金 `oklch(0.78 0.12 85)` — 在深藍背景上的金色高亮
