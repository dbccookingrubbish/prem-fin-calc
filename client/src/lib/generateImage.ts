/**
 * generateImage.ts — 完全對照用戶截圖版面重寫
 *
 * 版面結構：
 * 1. 頂部標題欄（深藍）：「保費融資方案」小標 + 方案名稱大字
 * 2. 融資方案摘要卡：深藍標題欄 + 白底六行數據（行距寬）
 * 3. 各年退保表格：深藍標題欄（含副標）+ 欄位表頭 + 資料行
 * 4. 底部免責聲明
 *
 * 技術：ctx.scale(2,2) 統一 2x Retina，所有座標用邏輯像素
 */

import { formatHKD, formatPct, type PremiumFinanceResult } from "./premiumFinance";

const C = {
  navy:    "#1a2744",
  gold:    "#c9a84c",
  ivory:   "#f0ede6",
  white:   "#ffffff",
  border:  "#e0dbd0",
  text:    "#1a2744",
  textMid: "#5a6478",
  textLt:  "#9aa0b0",
  profit:  "#2d7a5a",
  loss:    "#c0392b",
  rowAlt:  "#f8f6f1",
  goldBg:  "rgba(201,168,76,0.09)",
};

// ─── helpers ─────────────────────────────────────────────────────────────────
function f(ctx: CanvasRenderingContext2D, sz: number, w = "normal", fam = "Arial, sans-serif") {
  ctx.font = `${w} ${sz}px ${fam}`;
}
function t(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, align: CanvasTextAlign = "left") {
  ctx.save(); ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.restore();
}
function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 0) {
  ctx.fillStyle = fill;
  if (r > 0) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
  else ctx.fillRect(x, y, w, h);
}
function hline(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, color: string, lw = 0.5) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore();
}
function goldDivider(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number) {
  const g = ctx.createLinearGradient(x1, y, x2, y);
  g.addColorStop(0, "transparent"); g.addColorStop(0.15, C.gold);
  g.addColorStop(0.85, C.gold); g.addColorStop(1, "transparent");
  ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 0.75;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore();
}
// 上升箭頭 ↗ (unicode 2197 or drawn)
function arrowUp(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save(); ctx.fillStyle = color;
  ctx.font = "bold 9px Arial";
  ctx.textAlign = "left";
  ctx.fillText("↗", x, y);
  ctx.restore();
}

// ─── 主函數 ───────────────────────────────────────────────────────────────────
export function generateResultImage(
  result: PremiumFinanceResult,
  planName: string,
  hiborDate?: string
): HTMLCanvasElement {

  const validYears = result.yearlyResults.filter(y => y.cashValueHKD !== null);

  // ── 版面尺寸 ──
  const W     = 560;
  const PAD   = 20;
  const IW    = W - PAD * 2;   // inner width = 520
  const R     = 10;

  // 1. 頂部標題欄
  const HDR_H = planName ? 80 : 56;

  // 2. 摘要卡
  const SUM_HDR_H  = 52;   // 深藍標題欄高度
  const SUM_ROW_H  = 48;   // 每行數據高度
  const SUM_ROWS   = result.loanFeesHKD > 0 ? 8 : 6;  // 手續費 > 0 時多兩行（手續費 + 合計）
  const SUM_H      = SUM_HDR_H + SUM_ROWS * SUM_ROW_H;

  // 3. 表格
  const TBL_HDR_H  = 56;   // 深藍標題欄（含副標）
  const TBL_COL_H  = 30;   // 欄位表頭行
  const TBL_ROW_H  = 44;   // 每行資料高度
  const TBL_H      = TBL_HDR_H + TBL_COL_H + validYears.length * TBL_ROW_H;

  // 4. 底部
  const FOOTER_H = 40;
  const GAP      = 16;

  const TOTAL_H =
    PAD + HDR_H + GAP +
    SUM_H + GAP +
    (validYears.length > 0 ? TBL_H + GAP : 0) +
    FOOTER_H + PAD;

  // ── Canvas 2x ──
  const canvas = document.createElement("canvas");
  canvas.width  = W * 2;
  canvas.height = TOTAL_H * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);

  // 背景
  rect(ctx, 0, 0, W, TOTAL_H, C.ivory);

  let y = PAD;

  // ══════════════════════════════════════════════
  // 1. 頂部標題欄
  // ══════════════════════════════════════════════
  rect(ctx, PAD, y, IW, HDR_H, C.navy, R);

  f(ctx, 9, "600");
  t(ctx, "保費融資方案", PAD + 16, y + 18, C.gold);

  if (planName) {
    f(ctx, 18, "bold", "Georgia, 'Times New Roman', serif");
    t(ctx, planName, PAD + 16, y + 44, C.white);
    if (HDR_H > 56) {
      f(ctx, 8, "normal");
      t(ctx, "Premium Finance Calculator", PAD + 16, y + 62, "rgba(255,255,255,0.35)");
    }
  } else {
    f(ctx, 16, "bold", "Georgia, 'Times New Roman', serif");
    t(ctx, "保費融資方案", PAD + 16, y + 38, C.gold);
  }

  y += HDR_H + GAP;

  // ══════════════════════════════════════════════
  // 2. 融資方案摘要卡
  // ══════════════════════════════════════════════
  rect(ctx, PAD, y, IW, SUM_H, C.white, R);

  // 深藍標題欄（圓角只在上方）
  ctx.fillStyle = C.navy;
  ctx.beginPath();
  ctx.roundRect(PAD, y, IW, SUM_HDR_H, [R, R, 0, 0]);
  ctx.fill();

  f(ctx, 12, "bold", "Georgia, 'Times New Roman', serif");
  t(ctx, "融資方案摘要", PAD + 16, y + 22, C.gold);
  f(ctx, 8.5, "normal");
  t(ctx, "所有金額以港幣（HKD）顯示", PAD + 16, y + 38, "rgba(255,255,255,0.5)");

  const sumItems = [
    { label: "實際保費（折後）", value: formatHKD(result.actualPremiumHKD),   hl: "none"  },
    { label: "銀行貸款額",       value: formatHKD(result.loanAmountHKD),       hl: "gold"  },
    ...(result.loanFeesHKD > 0 ? [{ label: "貸款手續費", value: formatHKD(result.loanFeesHKD), hl: "none" }] : []),
    { label: "首期金額",         value: formatHKD(result.downPaymentHKD),      hl: "navy"  },
    ...(result.loanFeesHKD > 0 ? [{ label: "首期 + 手續費合計", value: formatHKD(result.downPaymentHKD + result.loanFeesHKD), hl: "total" }] : []),
    { label: "年利率",           value: formatPct(result.annualRatePct),        hl: "none"  },
    { label: "每月利息",         value: formatHKD(result.monthlyInterestHKD),  hl: "none"  },
    { label: "每年利息",         value: formatHKD(result.annualInterestHKD),   hl: "none"  },
  ];

  let ry = y + SUM_HDR_H;
  const sumCount = sumItems.length;
  sumItems.forEach((item, i) => {
    const isLast = i === sumCount - 1;
    const rowY   = ry;

    // 行背景
    if (item.hl === "navy") {
      ctx.fillStyle = C.navy;
      if (isLast) { ctx.beginPath(); ctx.roundRect(PAD, rowY, IW, SUM_ROW_H, [0,0,R,R]); ctx.fill(); }
      else ctx.fillRect(PAD, rowY, IW, SUM_ROW_H);
    } else if (item.hl === "total") {
      // 首期 + 手續費合計：香滝金底色
      ctx.fillStyle = C.gold;
      if (isLast) { ctx.beginPath(); ctx.roundRect(PAD, rowY, IW, SUM_ROW_H, [0,0,R,R]); ctx.fill(); }
      else ctx.fillRect(PAD, rowY, IW, SUM_ROW_H);
    } else if (item.hl === "gold") {
      rect(ctx, PAD, rowY, IW, SUM_ROW_H, C.goldBg);
    }

    const mid = rowY + SUM_ROW_H * 0.62;

    // 標籤
    const lblColor = item.hl === "navy" ? C.gold
      : item.hl === "total" ? "#1a2744"
      : item.hl === "gold" ? C.navy : C.textMid;
    const lblW     = item.hl !== "none" ? "600" : "normal";
    f(ctx, 10.5, lblW);
    t(ctx, item.label, PAD + 16, mid, lblColor);

    // 數値
    const valColor = item.hl === "navy" ? C.white
      : item.hl === "total" ? "#1a2744"
      : C.navy;
    const valSz    = (item.hl === "navy" || item.hl === "total") ? 14 : 12;
    f(ctx, valSz, "bold");
    t(ctx, item.value, PAD + IW - 16, mid, valColor, "right");

    // 分隔線
    if (!isLast && item.hl !== "navy" && item.hl !== "total") {
      goldDivider(ctx, PAD + 16, PAD + IW - 16, rowY + SUM_ROW_H);
    }

    ry += SUM_ROW_H;
  });

  y += SUM_H + GAP;

  // ══════════════════════════════════════════════
  // 3. 各年退保表格
  // ══════════════════════════════════════════════
  if (validYears.length > 0) {
    rect(ctx, PAD, y, IW, TBL_H, C.white, R);

    // 深藍標題欄
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.roundRect(PAD, y, IW, TBL_HDR_H, [R, R, 0, 0]);
    ctx.fill();

    f(ctx, 12, "bold", "Georgia, 'Times New Roman', serif");
    t(ctx, "各年退保分析", PAD + 16, y + 22, C.gold);
    f(ctx, 7.5, "normal");
    t(ctx, "退保淨值 = 現金價值 − 貸款額 − 已付利息   |   IRR 及簡單利率以首期金額為基準",
      PAD + 16, y + 38, "rgba(255,255,255,0.45)");

    // 欄位表頭行（淺色背景）
    const colY = y + TBL_HDR_H;
    rect(ctx, PAD, colY, IW, TBL_COL_H, "#f0ede6");
    hline(ctx, PAD, colY + TBL_COL_H, PAD + IW, C.border, 0.75);

    // 欄位 X 座標（右對齊的用右邊界）
    // 8欄均分：年份(50) + 7欄各 ~67px = 520px
    // 欄右邊界 x 座標
    const COL = {
      year: { x: PAD + 10,       a: "left"  as CanvasTextAlign },
      cv:   { x: PAD + 116,      a: "right" as CanvasTextAlign },
      sv:   { x: PAD + 182,      a: "right" as CanvasTextAlign },
      int:  { x: PAD + 248,      a: "right" as CanvasTextAlign },
      net:  { x: PAD + 318,      a: "right" as CanvasTextAlign },
      pft:  { x: PAD + 384,      a: "right" as CanvasTextAlign },
      irr:  { x: PAD + 448,      a: "right" as CanvasTextAlign },
      sir:  { x: PAD + IW - 4,   a: "right" as CanvasTextAlign },
    };

    f(ctx, 7, "600");
    const colMid = colY + TBL_COL_H * 0.68;
    t(ctx, "年份",   COL.year.x, colMid, C.textMid, "left");
    t(ctx, "現金價值", COL.cv.x,  colMid, C.textMid, "right");
    t(ctx, "退保價值", COL.sv.x,  colMid, C.textMid, "right");
    t(ctx, "已付利息", COL.int.x, colMid, C.textMid, "right");
    t(ctx, "退保淨值", COL.net.x, colMid, C.textMid, "right");
    t(ctx, "利潤",   COL.pft.x,  colMid, C.textMid, "right");
    t(ctx, "IRR",    COL.irr.x,  colMid, C.textMid, "right");
    t(ctx, "簡單利率", COL.sir.x, colMid, C.textMid, "right");

    // 資料行
    validYears.forEach((yr, idx) => {
      const trY    = colY + TBL_COL_H + idx * TBL_ROW_H;
      const isLast = idx === validYears.length - 1;
      // 最後一年金色 highlight
      const bgCol  = isLast ? "rgba(201,168,76,0.18)" : (idx % 2 === 0 ? C.white : C.rowAlt);

      ctx.fillStyle = bgCol;
      if (isLast) { ctx.beginPath(); ctx.roundRect(PAD, trY, IW, TBL_ROW_H, [0,0,R,R]); ctx.fill(); }
      else ctx.fillRect(PAD, trY, IW, TBL_ROW_H);

      const ty = trY + TBL_ROW_H * 0.62;

      // 年份（縮細）
      f(ctx, 7.5, "bold");
      t(ctx, `第${yr.year}年`, COL.year.x, ty, C.navy, "left");

      // 現金價值
      f(ctx, 8.5, "normal");
      t(ctx, yr.cashValueHKD != null ? formatHKD(yr.cashValueHKD) : "—", COL.cv.x, ty, C.textMid, "right");

      // 退保價值 = 現金價值 - 貸款額
      t(ctx, yr.surrenderValueHKD != null ? formatHKD(yr.surrenderValueHKD) : "—", COL.sv.x, ty, C.textMid, "right");

      // 已付利息
      t(ctx, formatHKD(yr.totalInterestPaidHKD), COL.int.x, ty, C.textLt, "right");

      // 退保淨值（負數不顯示）
      if (yr.netSurrenderValueHKD != null && yr.isProfit) {
        f(ctx, 8.5, "bold");
        t(ctx, formatHKD(yr.netSurrenderValueHKD), COL.net.x, ty, C.profit, "right");
      } else {
        f(ctx, 8.5, "normal");
        t(ctx, "—", COL.net.x, ty, C.textLt, "right");
      }

      // 利潤 = 退保淨值 - 首期（負數不顯示）
      if (yr.profitHKD != null) {
        f(ctx, 8.5, "bold");
        t(ctx, formatHKD(yr.profitHKD), COL.pft.x, ty, C.profit, "right");
      } else {
        f(ctx, 8.5, "normal");
        t(ctx, "—", COL.pft.x, ty, C.textLt, "right");
      }

      // IRR（負數不顯示）
      if (yr.irr != null && yr.irr >= 0) {
        f(ctx, 8.5, "bold");
        t(ctx, formatPct(yr.irr, 2), COL.irr.x, ty, C.profit, "right");
      } else {
        f(ctx, 8.5, "normal");
        t(ctx, "—", COL.irr.x, ty, C.textLt, "right");
      }

      // 簡單利率
      if (yr.simpleInterestRate != null) {
        f(ctx, 8.5, "bold");
        t(ctx, formatPct(yr.simpleInterestRate, 2), COL.sir.x, ty, yr.simpleInterestRate >= 0 ? C.profit : C.loss, "right");
      } else {
        f(ctx, 8.5, "normal");
        t(ctx, "—", COL.sir.x, ty, C.textLt, "right");
      }

      // 行分隔線
      if (!isLast) {
        hline(ctx, PAD + 12, trY + TBL_ROW_H, PAD + IW - 12, C.border, 0.4);
      }
    });

    y += TBL_H + GAP;
  }

  // ══════════════════════════════════════════════
  // 4. 免責聲明
  // ══════════════════════════════════════════════
  f(ctx, 7.5, "normal");
  ctx.fillStyle = C.textLt;
  ctx.textAlign = "center";
  const disc = `以上計算結果僅供參考，美元兌港元匯率以 7.8 計算。實際利率及貸款條款以銀行最終批核為準。${hiborDate ? `  HIBOR 數據日期：${hiborDate}` : ""}`;
  ctx.fillText(disc, W / 2, y + 18);

  return canvas;
}

// ─── 儲存 / 分享 ─────────────────────────────────────────────────────────────
export async function saveOrShareImage(
  canvas: HTMLCanvasElement,
  fileName: string
): Promise<void> {
  const safeName = (fileName || "保費融資方案").replace(/[/\\:*?"<>|]/g, "_");

  // iOS / Android：Web Share API 直接分享到相簿
  if (navigator.share && navigator.canShare) {
    try {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), "image/png")
      );
      const file = new File([blob], `${safeName}.png`, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: safeName });
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
  }

  // 桌面：直接下載
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `${safeName}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
