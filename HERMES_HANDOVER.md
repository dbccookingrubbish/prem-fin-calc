# 保費融資計算器：Hermes Agent 交接文件

## 專案概要

這是可安裝至 iPad 與手機主畫面的保費融資（Premium Financing）PWA。技術架構為 React 19、TypeScript、Vite、Tailwind CSS 4、shadcn/ui 與 Canvas API；此專案為純前端靜態應用程式，使用者儲存的方案資料會保留於瀏覽器的 localStorage。

目前版本為 **v3.7（checkpoint `1cc34905`）**。最新更新在貸款手續費大於 0 時，於融資方案摘要與方案圖片加入金色突顯的「首期 + 貸款手續費合計」行。

## 核心計算規則

| 項目 | 現行規則 |
|---|---|
| 貨幣換算 | USD 金額一律以 7.8 換算為 HKD 作顯示及計算。 |
| 實際保費 | 保單金額 × (1 − 保費折扣%)。 |
| 貸款額 | 首日保證退保價值 × 貸款成數%。 |
| 首期金額 | 實際保費 − 貸款額。 |
| 貸款手續費 | 貸款額 × 手續費%。 |
| 首筆合計 | 首期金額 + 貸款手續費；摘要顯示的合計不包括首月利息。 |
| 月利息 | 貸款額 × 年利率 ÷ 12。 |
| 退保價值 | 現金價值 − 貸款額。 |
| 退保淨值 | 現金價值 − 貸款額 − 累計已付利息 − 貸款手續費。 |
| 利潤 | 退保淨值 − 首期金額；負數不顯示。 |
| Simple Interest | (退保淨值 − 首期金額) ÷ 首期金額 × 100%；負數不顯示，且非年化。 |
| IRR | 使用月頭還息（annuity due），首期與第一期利息在 t=0 同時支付；月 IRR × 12 作簡單年化。 |

## 利率與功能

大 P 為 5.25%，細 P 為 5.00%，預設細 P；H 會從 HKMA 公開 API 取得最新 1 個月 HIBOR。計算器支援最多 10 年現金價值輸入、每年退保分析、方案命名、localStorage 儲存／載入／更新／刪除、利率敏感度（−1%、−0.5%、基準、+0.5%、+1%），以及 Canvas 圖片輸出。

在 iOS／Android，圖片輸出優先使用系統分享面板，讓用戶選擇「儲存圖片」；桌面裝置則以下載 PNG 為後備方式。手機版的年度分析表格設計為毋須左右滑動，最後一個有效年份會以金色整行突顯。

## 主要檔案

| 路徑 | 用途 |
|---|---|
| `client/src/lib/premiumFinance.ts` | 輸入／結果型別、融資計算、IRR 計算。 |
| `client/src/pages/Home.tsx` | 主表單、融資摘要、年度分析、方案管理介面。 |
| `client/src/lib/generateImage.ts` | 主方案圖片的 Canvas 產生邏輯。 |
| `client/src/components/SensitivityAnalysis.tsx` | 利率敏感度分析及其圖片輸出。 |
| `client/src/hooks/useHibor.ts` | HKMA HIBOR 取得與 1 小時 session 快取。 |
| `client/src/hooks/useSavedPlans.ts` | localStorage 方案資料管理。 |
| `client/src/index.css` | 深藍＋金色 Elite Banking 視覺 token 與 PWA 樣式。 |

## 維護注意事項

圖片輸出已由 HTML 截圖方式改為純 Canvas API，以避開跨網域與版面偏移問題。若調整摘要行數，必須同步檢查 `generateImage.ts` 的摘要高度與 Canvas 總高度，避免圖片底部表格遭裁切。更改任何融資成本的支付時點時，必須同步檢視退保淨值、IRR、敏感度分析及圖片輸出的計算一致性。

目前 PWA 網域為 `premfincalc.manus.space` 與 `fincalc-aqwfewzt.manus.space`。
