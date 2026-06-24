/**
 * generateImage.ts
 * 用純 Canvas API 繪製保費融資結果圖片。
 * - 所有座標直接用實際像素，不做 SCALE 乘法，避免錯位
 * - canvas.width/height 設為 2x，再用 ctx.scale(2,2) 統一縮放
 * - 支援 Web Share API（iOS 可直接儲存到相簿）
 */

import { formatHKD, formatPct, type PremiumFinanceResult } from "./premiumFinance";

// ─── 顏色 ────────────────────────────────────────────────────────────────────
const C = {
  navy:      "#1a2744",
  gold:      "#c9a84c",
  ivory:     "#f7f5f0",
  ivoryDark: "#ede9e0",
  border:    "#ddd8cc",
  text:      "#1a2744",
  textMid:   "#4a5568",
  textLight: "#8898aa",
  profit:    "#2d7a5a",
  loss:      "#c0392b",
  white:     "#ffffff",
  rowAlt:    "#f9f7f3",
  goldBg:    "rgba(201,168,76,0.10)",
};

// ─── 工具 ────────────────────────────────────────────────────────────────────
function rr(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  r: number, fill: string
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function line(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number,
  color: string, lw = 1
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function txt(
  ctx: CanvasRenderingContext2D,
  text: string, x: number, y: number,
  color: string,
  align: CanvasTextAlign = "left"
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function font(
  ctx: CanvasRenderingContext2D,
  size: number,
  weight: string = "normal",
  family: string = "Arial, 'Helvetica Neue', sans-serif"
) {
  ctx.font = `${weight} ${size}px ${family}`;
}

// ─── 主函數 ───────────────────────────────────────────────────────────────────
export function generateResultImage(
  result: PremiumFinanceResult,
  planName: string,
  hiborDate?: string
): HTMLCanvasElement {

  const validYears = result.yearlyResults.filter(y => y.cashValueHKD !== null);

  // ── 版面常數（邏輯像素，最終 canvas 為 2x）──
  const W       = 420;
  const PAD     = 18;
  const INNER_W = W - PAD * 2;
  const R       = 8;   // border-radius

  // 高度計算
  const HEADER_H  = planName ? 76 : 52;
  const SEC_GAP   = 12;

  // 摘要卡
  const SUM_TITLE_H = 44;
  const SUM_ROW_H   = 36;
  const SUM_ROWS    = 6;
  const SUM_H       = SUM_TITLE_H + SUM_ROWS * SUM_ROW_H;

  // 表格
  const TBL_TITLE_H  = 32;
  const TBL_HEAD_H   = 24;
  const TBL_ROW_H    = 28;
  const TBL_H        = TBL_TITLE_H + TBL_HEAD_H + validYears.length * TBL_ROW_H;

  const FOOTER_H = 32;

  const TOTAL_H =
    PAD +
    HEADER_H + SEC_GAP +
    SUM_H    + SEC_GAP +
    (validYears.length > 0 ? TBL_H + SEC_GAP : 0) +
    FOOTER_H + PAD;

  // ── Canvas（2x Retina）──
  const canvas = document.createElement("canvas");
  canvas.width  = W * 2;
  canvas.height = TOTAL_H * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);

  // 背景
  ctx.fillStyle = C.ivory;
  ctx.fillRect(0, 0, W, TOTAL_H);

  let y = PAD;

  // ────────────────────────────────────────────────────────
  // 1. 頂部標題欄
  // ────────────────────────────────────────────────────────
  rr(ctx, PAD, y, INNER_W, HEADER_H, R, C.navy);

  if (planName) {
    font(ctx, 9, "600");
    txt(ctx, "保費融資方案", PAD + 14, y + 16, C.gold);
    font(ctx, 16, "bold", "Georgia, serif");
    txt(ctx, planName, PAD + 14, y + 38, C.white);
    font(ctx, 8, "normal");
    txt(ctx, "Premium Finance Calculator", PAD + 14, y + 54, "rgba(255,255,255,0.45)");
  } else {
    font(ctx, 15, "bold", "Georgia, serif");
    txt(ctx, "保費融資方案", PAD + 14, y + 30, C.gold);
    font(ctx, 8, "normal");
    txt(ctx, "Premium Finance Calculator", PAD + 14, y + 44, "rgba(255,255,255,0.45)");
  }

  y += HEADER_H + SEC_GAP;

  // ────────────────────────────────────────────────────────
  // 2. 融資摘要卡
  // ────────────────────────────────────────────────────────
  rr(ctx, PAD, y, INNER_W, SUM_H, R, C.white);

  // 標題
  font(ctx, 10, "bold", "Georgia, serif");
  txt(ctx, "融資方案摘要", PAD + 14, y + 17, C.navy);
  font(ctx, 8, "normal");
  txt(ctx, "所有金額以港幣（HKD）顯示", PAD + 14, y + 30, C.textLight);

  // 金色分隔線
  {
    const gx1 = PAD + 14, gx2 = PAD + INNER_W - 14, gy = y + 36;
    const g = ctx.createLinearGradient(gx1, gy, gx2, gy);
    g.addColorStop(0, "transparent");
    g.addColorStop(0.2, C.gold);
    g.addColorStop(0.8, C.gold);
    g.addColorStop(1, "transparent");
    ctx.save();
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(gx1, gy);
    ctx.lineTo(gx2, gy);
    ctx.stroke();
    ctx.restore();
  }

  const sumItems = [
    { label: "實際保費（折後）", value: formatHKD(result.actualPremiumHKD),   hl: "none"  },
    { label: "銀行貸款額",       value: formatHKD(result.loanAmountHKD),       hl: "gold"  },
    { label: "首期金額",         value: formatHKD(result.downPaymentHKD),      hl: "navy"  },
    { label: "年利率",           value: formatPct(result.annualRatePct),        hl: "none"  },
    { label: "每月利息",         value: formatHKD(result.monthlyInterestHKD),  hl: "none"  },
    { label: "每年利息",         value: formatHKD(result.annualInterestHKD),   hl: "none"  },
  ];

  let ry = y + SUM_TITLE_H;
  const rx = PAD, rw = INNER_W;

  sumItems.forEach((item, i) => {
    const isLast = i === sumItems.length - 1;

    // 行背景
    if (item.hl === "navy") {
      ctx.fillStyle = C.navy;
      if (isLast) {
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, SUM_ROW_H, [0, 0, R, R]);
        ctx.fill();
      } else {
        ctx.fillRect(rx, ry, rw, SUM_ROW_H);
      }
    } else if (item.hl === "gold") {
      ctx.fillStyle = C.goldBg;
      ctx.fillRect(rx, ry, rw, SUM_ROW_H);
    }

    // 標籤
    const labelColor = item.hl === "navy" ? C.gold : item.hl === "gold" ? C.navy : C.textMid;
    const labelW     = item.hl === "navy" ? "600" : "normal";
    font(ctx, 9.5, labelW);
    txt(ctx, item.label, rx + 14, ry + SUM_ROW_H * 0.64, labelColor);

    // 數值
    const valueColor = item.hl === "navy" ? C.white : C.navy;
    const valueSize  = item.hl === "navy" ? 11 : 10;
    font(ctx, valueSize, "bold");
    txt(ctx, item.value, rx + rw - 14, ry + SUM_ROW_H * 0.64, valueColor, "right");

    // 分隔線
    if (!isLast && item.hl !== "navy") {
      line(ctx, rx + 14, ry + SUM_ROW_H, rx + rw - 14, ry + SUM_ROW_H, C.border, 0.5);
    }

    ry += SUM_ROW_H;
  });

  y += SUM_H + SEC_GAP;

  // ────────────────────────────────────────────────────────
  // 3. 各年退保表格
  // ────────────────────────────────────────────────────────
  if (validYears.length > 0) {
    rr(ctx, PAD, y, INNER_W, TBL_H, R, C.white);

    // 表格標題欄（深藍）
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.roundRect(PAD, y, INNER_W, TBL_TITLE_H, [R, R, 0, 0]);
    ctx.fill();

    font(ctx, 10, "bold", "Georgia, serif");
    txt(ctx, "各年退保分析", PAD + 14, y + TBL_TITLE_H * 0.68, C.gold);

    // 表頭行
    const headY = y + TBL_TITLE_H;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(PAD, headY, INNER_W, TBL_HEAD_H);

    // 欄位定義（x 為右邊界 for right-align，左邊界 for left-align）
    const COL = {
      year:   { x: PAD + 10,        align: "left"  as CanvasTextAlign },
      cv:     { x: PAD + 96,        align: "right" as CanvasTextAlign },
      int:    { x: PAD + 172,       align: "right" as CanvasTextAlign },
      net:    { x: PAD + 252,       align: "right" as CanvasTextAlign },
      irr:    { x: PAD + 314,       align: "right" as CanvasTextAlign },
      sir:    { x: PAD + INNER_W - 6, align: "right" as CanvasTextAlign },
    };

    const heads = [
      { label: "年份",   ...COL.year },
      { label: "現金價值", ...COL.cv },
      { label: "已付利息", ...COL.int },
      { label: "退保淨值", ...COL.net },
      { label: "IRR",    ...COL.irr },
      { label: "簡單利率", ...COL.sir },
    ];

    font(ctx, 7.5, "600");
    heads.forEach(h => {
      txt(ctx, h.label, h.x, headY + TBL_HEAD_H * 0.7, "rgba(255,255,255,0.65)", h.align);
    });

    // 資料行
    validYears.forEach((yr, idx) => {
      const trY = headY + TBL_HEAD_H + idx * TBL_ROW_H;
      const isLast = idx === validYears.length - 1;

      // 行背景
      ctx.fillStyle = idx % 2 === 0 ? C.white : C.rowAlt;
      if (isLast) {
        ctx.beginPath();
        ctx.roundRect(PAD, trY, INNER_W, TBL_ROW_H, [0, 0, R, R]);
        ctx.fill();
      } else {
        ctx.fillRect(PAD, trY, INNER_W, TBL_ROW_H);
      }

      const ty = trY + TBL_ROW_H * 0.65;

      // 年份
      font(ctx, 8.5, "600");
      txt(ctx, `第${yr.year}年`, COL.year.x, ty, C.navy, "left");

      // 現金價值
      font(ctx, 8, "normal");
      txt(ctx, yr.cashValueHKD != null ? formatHKD(yr.cashValueHKD) : "—", COL.cv.x, ty, C.textMid, "right");

      // 已付利息
      txt(ctx, formatHKD(yr.totalInterestPaidHKD), COL.int.x, ty, C.textLight, "right");

      // 退保淨值
      if (yr.netSurrenderValueHKD != null) {
        font(ctx, 8, "bold");
        txt(ctx, formatHKD(yr.netSurrenderValueHKD), COL.net.x, ty, yr.isProfit ? C.profit : C.loss, "right");
      } else {
        font(ctx, 8, "normal");
        txt(ctx, "—", COL.net.x, ty, C.textLight, "right");
      }

      // IRR
      if (yr.irr != null) {
        font(ctx, 8, "bold");
        txt(ctx, formatPct(yr.irr, 2), COL.irr.x, ty, yr.irr >= 0 ? C.profit : C.loss, "right");
      } else {
        font(ctx, 8, "normal");
        txt(ctx, "—", COL.irr.x, ty, C.textLight, "right");
      }

      // 簡單利率
      if (yr.simpleInterestRate != null) {
        font(ctx, 8, "bold");
        txt(ctx, formatPct(yr.simpleInterestRate, 2), COL.sir.x, ty, yr.simpleInterestRate >= 0 ? C.profit : C.loss, "right");
      } else {
        font(ctx, 8, "normal");
        txt(ctx, "—", COL.sir.x, ty, C.textLight, "right");
      }

      // 行分隔線
      if (!isLast) {
        line(ctx, PAD + 8, trY + TBL_ROW_H, PAD + INNER_W - 8, trY + TBL_ROW_H, C.border, 0.4);
      }
    });

    y += TBL_H + SEC_GAP;
  }

  // ────────────────────────────────────────────────────────
  // 4. 免責聲明
  // ────────────────────────────────────────────────────────
  font(ctx, 7, "normal");
  ctx.fillStyle = C.textLight;
  ctx.textAlign = "center";
  const disc = `以上計算結果僅供參考，美元兌港元匯率以 7.8 計算。實際利率及貸款條款以銀行最終批核為準。${hiborDate ? `  HIBOR 數據日期：${hiborDate}` : ""}`;
  ctx.fillText(disc, W / 2, y + 14);

  return canvas;
}

// ─── 儲存 / 分享 ─────────────────────────────────────────────────────────────
export async function saveOrShareImage(
  canvas: HTMLCanvasElement,
  fileName: string
): Promise<void> {
  const safeName = (fileName || "保費融資方案").replace(/[/\\:*?"<>|]/g, "_");

  // iOS / Android：用 Web Share API 直接分享，可儲存到相簿
  if (navigator.share && navigator.canShare) {
    try {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), "image/png")
      );
      const file = new File([blob], `${safeName}.png`, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: safeName,
        });
        return;
      }
    } catch (err) {
      // 用戶取消分享不算錯誤
      if (err instanceof Error && err.name === "AbortError") return;
      // 其他錯誤 fall through 到下載
    }
  }

  // 桌面 / 不支援 Share API：直接下載
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `${safeName}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
