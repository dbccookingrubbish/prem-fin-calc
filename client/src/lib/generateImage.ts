/**
 * generateResultImage.ts
 * 用純 Canvas API 手動繪製保費融資結果圖片，完全不依賴 html2canvas，
 * 避免任何 CORS / taint 問題。
 */

import { formatHKD, formatPct, type PremiumFinanceResult } from "./premiumFinance";

const SCALE = 2; // Retina 2x

// ─── 顏色常數 ────────────────────────────────────────────────────────────────
const C = {
  navy: "#1a2744",
  navyLight: "#2a3d6e",
  gold: "#c9a84c",
  ivory: "#f7f5f0",
  ivoryDark: "#ede9e0",
  border: "#ddd8cc",
  text: "#1a2744",
  textMid: "#4a5568",
  textLight: "#8898aa",
  profit: "#2d7a5a",
  loss: "#c0392b",
  white: "#ffffff",
  rowAlt: "#f9f7f3",
};

// ─── 工具函數 ─────────────────────────────────────────────────────────────────
function px(n: number) {
  return Math.round(n * SCALE);
}

function setFont(
  ctx: CanvasRenderingContext2D,
  size: number,
  weight: "normal" | "bold" | "600" = "normal",
  family = "'IBM Plex Sans', Arial, sans-serif"
) {
  ctx.font = `${weight} ${px(size)}px ${family}`;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(px(x), px(y), px(w), px(h), px(r));
  ctx.fill();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = "left"
) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, px(x), px(y));
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 0.5
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = px(width);
  ctx.beginPath();
  ctx.moveTo(px(x1), px(y1));
  ctx.lineTo(px(x2), px(y2));
  ctx.stroke();
}

// ─── 主函數 ───────────────────────────────────────────────────────────────────
export function generateResultImage(
  result: PremiumFinanceResult,
  planName: string,
  hiborDate?: string
): string {
  const validYears = result.yearlyResults.filter((y) => y.cashValueHKD !== null);

  // 計算畫布高度
  const W = 420; // 邏輯寬度（px）
  const PADDING = 16;
  const HEADER_H = planName ? 72 : 48;
  const SUMMARY_H = 6 * 34 + 20; // 6行摘要
  const TABLE_HEADER_H = 28;
  const ROW_H = 26;
  const TABLE_H = TABLE_HEADER_H + validYears.length * ROW_H;
  const FOOTER_H = 36;
  const GAP = 12;

  const totalH =
    PADDING +
    HEADER_H +
    GAP +
    SUMMARY_H +
    GAP +
    TABLE_H +
    GAP +
    FOOTER_H +
    PADDING;

  const canvas = document.createElement("canvas");
  canvas.width = px(W);
  canvas.height = px(totalH);
  const ctx = canvas.getContext("2d")!;

  // ── 背景 ──
  ctx.fillStyle = C.ivory;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let y = PADDING;

  // ── 頂部標題欄 ──
  drawRoundRect(ctx, PADDING, y, W - PADDING * 2, HEADER_H, 8, C.navy);

  if (planName) {
    setFont(ctx, 9, "600");
    drawText(ctx, "保費融資方案", PADDING + 14, y + 16, C.gold);
    setFont(ctx, 14, "bold", "'Georgia', serif");
    drawText(ctx, planName, PADDING + 14, y + 36, C.white);
    setFont(ctx, 8, "normal");
    drawText(ctx, "Premium Finance Calculator", PADDING + 14, y + 52, "rgba(255,255,255,0.5)");
  } else {
    setFont(ctx, 14, "bold", "'Georgia', serif");
    drawText(ctx, "保費融資方案", PADDING + 14, y + 28, C.gold);
    setFont(ctx, 8, "normal");
    drawText(ctx, "Premium Finance Calculator", PADDING + 14, y + 42, "rgba(255,255,255,0.5)");
  }

  y += HEADER_H + GAP;

  // ── 摘要卡片 ──
  drawRoundRect(ctx, PADDING, y, W - PADDING * 2, SUMMARY_H, 8, C.white);

  // 摘要標題
  setFont(ctx, 9, "bold", "'Georgia', serif");
  drawText(ctx, "融資方案摘要", PADDING + 14, y + 16, C.navy);
  setFont(ctx, 7.5, "normal");
  drawText(ctx, "所有金額以港幣（HKD）顯示", PADDING + 14, y + 27, C.textLight);

  // 金色分隔線
  const gradX1 = px(PADDING + 14);
  const gradX2 = px(W - PADDING - 14);
  const gradY = px(y + 32);
  const grad = ctx.createLinearGradient(gradX1, gradY, gradX2, gradY);
  grad.addColorStop(0, "transparent");
  grad.addColorStop(0.3, C.gold);
  grad.addColorStop(0.7, C.gold);
  grad.addColorStop(1, "transparent");
  ctx.strokeStyle = grad;
  ctx.lineWidth = px(0.5);
  ctx.beginPath();
  ctx.moveTo(gradX1, gradY);
  ctx.lineTo(gradX2, gradY);
  ctx.stroke();

  const summaryItems = [
    { label: "實際保費（折後）", value: formatHKD(result.actualPremiumHKD), highlight: false },
    { label: "銀行貸款額", value: formatHKD(result.loanAmountHKD), highlight: "gold" },
    { label: "首期金額", value: formatHKD(result.downPaymentHKD), highlight: "navy" },
    { label: "年利率", value: formatPct(result.annualRatePct), highlight: false },
    { label: "每月利息", value: formatHKD(result.monthlyInterestHKD), highlight: false },
    { label: "每年利息", value: formatHKD(result.annualInterestHKD), highlight: false },
  ];

  let rowY = y + 38;
  summaryItems.forEach((item, i) => {
    const rowH = 34;
    const rowX = PADDING;
    const rowW = W - PADDING * 2;

    // 行背景
    if (item.highlight === "navy") {
      drawRoundRect(ctx, rowX, rowY, rowW, rowH, i === summaryItems.length - 1 ? 8 : 0, C.navy);
    } else if (item.highlight === "gold") {
      ctx.fillStyle = "rgba(201,168,76,0.08)";
      ctx.fillRect(px(rowX), px(rowY), px(rowW), px(rowH));
    }

    // 標籤
    setFont(ctx, 9, item.highlight === "navy" ? "600" : "normal");
    const labelColor =
      item.highlight === "navy" ? C.gold :
      item.highlight === "gold" ? C.navy :
      C.textMid;
    drawText(ctx, item.label, rowX + 14, rowY + 21, labelColor);

    // 數值
    setFont(ctx, item.highlight === "navy" ? 11 : 10, "bold");
    const valueColor = item.highlight === "navy" ? C.white : C.navy;
    drawText(ctx, item.value, rowX + rowW - 14, rowY + 21, valueColor, "right");

    // 分隔線（最後一行不加）
    if (i < summaryItems.length - 1 && item.highlight !== "navy") {
      drawLine(ctx, rowX + 14, rowY + rowH, rowX + rowW - 14, rowY + rowH, C.border, 0.5);
    }

    rowY += rowH;
  });

  y += SUMMARY_H + GAP;

  // ── 各年退保表格 ──
  if (validYears.length > 0) {
    drawRoundRect(ctx, PADDING, y, W - PADDING * 2, TABLE_H, 8, C.white);

    // 表格標題欄
    drawRoundRect(ctx, PADDING, y, W - PADDING * 2, TABLE_HEADER_H, 8, C.navy);
    // 底部兩角不圓
    ctx.fillStyle = C.navy;
    ctx.fillRect(px(PADDING), px(y + TABLE_HEADER_H / 2), px(W - PADDING * 2), px(TABLE_HEADER_H / 2));

    setFont(ctx, 9, "bold", "'Georgia', serif");
    drawText(ctx, "各年退保分析", PADDING + 14, y + 17, C.gold);

    // 表頭
    const cols = [
      { label: "年份", x: PADDING + 10, align: "left" as CanvasTextAlign, w: 32 },
      { label: "現金價值", x: PADDING + 88, align: "right" as CanvasTextAlign, w: 70 },
      { label: "已付利息", x: PADDING + 168, align: "right" as CanvasTextAlign, w: 70 },
      { label: "退保淨值", x: PADDING + 248, align: "right" as CanvasTextAlign, w: 70 },
      { label: "IRR", x: PADDING + 318, align: "right" as CanvasTextAlign, w: 40 },
      { label: "簡單利率", x: W - PADDING - 8, align: "right" as CanvasTextAlign, w: 50 },
    ];

    const headerY = y + TABLE_HEADER_H;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(px(PADDING), px(headerY), px(W - PADDING * 2), px(TABLE_HEADER_H));

    setFont(ctx, 7.5, "600");
    cols.forEach((col) => {
      drawText(ctx, col.label, col.x, headerY + 18, "rgba(255,255,255,0.7)", col.align);
    });

    // 表格行
    validYears.forEach((yr, idx) => {
      const trY = headerY + TABLE_HEADER_H + idx * ROW_H;
      const bgColor = idx % 2 === 0 ? C.white : C.rowAlt;
      ctx.fillStyle = bgColor;
      ctx.fillRect(px(PADDING), px(trY), px(W - PADDING * 2), px(ROW_H));

      const textY = trY + ROW_H * 0.65;

      setFont(ctx, 8, "600");
      drawText(ctx, `第${yr.year}年`, cols[0].x, textY, C.navy, "left");

      setFont(ctx, 8, "normal");
      drawText(ctx, yr.cashValueHKD != null ? formatHKD(yr.cashValueHKD) : "—", cols[1].x, textY, C.textMid, "right");
      drawText(ctx, formatHKD(yr.totalInterestPaidHKD), cols[2].x, textY, C.textLight, "right");

      // 退保淨值
      if (yr.netSurrenderValueHKD != null) {
        const color = yr.isProfit ? C.profit : C.loss;
        setFont(ctx, 8, "bold");
        drawText(ctx, formatHKD(yr.netSurrenderValueHKD), cols[3].x, textY, color, "right");
      } else {
        setFont(ctx, 8, "normal");
        drawText(ctx, "—", cols[3].x, textY, C.textLight, "right");
      }

      // IRR
      if (yr.irr != null) {
        const color = yr.irr >= 0 ? C.profit : C.loss;
        setFont(ctx, 8, "bold");
        drawText(ctx, formatPct(yr.irr, 2), cols[4].x, textY, color, "right");
      } else {
        setFont(ctx, 8, "normal");
        drawText(ctx, "—", cols[4].x, textY, C.textLight, "right");
      }

      // 簡單利率
      if (yr.simpleInterestRate != null) {
        const color = yr.simpleInterestRate >= 0 ? C.profit : C.loss;
        setFont(ctx, 8, "bold");
        drawText(ctx, formatPct(yr.simpleInterestRate, 2), cols[5].x, textY, color, "right");
      } else {
        setFont(ctx, 8, "normal");
        drawText(ctx, "—", cols[5].x, textY, C.textLight, "right");
      }

      // 行分隔線
      if (idx < validYears.length - 1) {
        drawLine(ctx, PADDING + 8, trY + ROW_H, W - PADDING - 8, trY + ROW_H, C.border, 0.4);
      }
    });

    y += TABLE_H + GAP;
  }

  // ── 免責聲明 ──
  setFont(ctx, 7.5, "normal");
  ctx.fillStyle = C.textLight;
  ctx.textAlign = "center";
  const disclaimer = `以上計算結果僅供參考，美元兌港元匯率以 7.8 計算。實際利率及貸款條款以銀行最終批核為準。${hiborDate ? `  HIBOR 數據日期：${hiborDate}` : ""}`;
  ctx.fillText(disclaimer, px(W / 2), px(y + 14));

  return canvas.toDataURL("image/png");
}
