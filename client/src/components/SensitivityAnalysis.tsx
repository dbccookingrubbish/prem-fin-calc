/**
 * SensitivityAnalysis.tsx
 * 利率敏感度分析：顯示利率 −1%/−0.5%/基準/+0.5%/+1% 的各年退保淨值及 IRR 對比
 * 支援儲存圖片功能（純 Canvas 繪製，iOS 可直接儲存到相簿）
 */

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { ChevronDown, ChevronUp, RefreshCw, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import {
  calculate,
  formatHKD,
  formatPct,
  type PremiumFinanceInput,
} from "@/lib/premiumFinance";
import { saveOrShareImage } from "@/lib/generateImage";

interface Props {
  baseInput: PremiumFinanceInput;
  baseRatePct: number;
  planName?: string;
}

const STEPS = [-1, -0.5, 0, +0.5, +1];

// ─── Canvas 圖片生成 ─────────────────────────────────────────────────────────
function generateSensitivityImage(
  scenarios: { delta: number; adjustedRate: number; result: ReturnType<typeof calculate> }[],
  validYears: { year: number }[],
  baseRatePct: number,
  planName: string
): HTMLCanvasElement {
  const W = 560, PAD = 18, IW = W - PAD * 2, R = 8;
  const HDR_H = planName ? 72 : 52;
  const TBL_HDR_H = 52;
  const COL_H = 36;
  const ROW_H = 40;
  const TBL_H = TBL_HDR_H + COL_H + validYears.length * ROW_H;
  const FOOTER_H = 32;
  const GAP = 12;
  const TOTAL_H = PAD + HDR_H + GAP + TBL_H + GAP + FOOTER_H + PAD;

  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = TOTAL_H * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);

  const C = {
    navy: "#1a2744", gold: "#c9a84c", ivory: "#f0ede6",
    white: "#ffffff", border: "#e0dbd0", textMid: "#5a6478",
    textLt: "#9aa0b0", profit: "#2d7a5a", rowAlt: "#f8f6f1",
    goldBg: "rgba(201,168,76,0.12)",
  };

  function f(sz: number, w = "normal", fam = "Arial, sans-serif") {
    ctx.font = `${w} ${sz}px ${fam}`;
  }
  function t(s: string, x: number, y: number, color: string, align: CanvasTextAlign = "left") {
    ctx.save(); ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.restore();
  }
  function rect(x: number, y: number, w: number, h: number, fill: string, r = 0) {
    ctx.fillStyle = fill;
    if (r > 0) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
    else ctx.fillRect(x, y, w, h);
  }
  function hline(x1: number, y: number, x2: number, color: string, lw = 0.5) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore();
  }

  // 背景
  rect(0, 0, W, TOTAL_H, C.ivory);
  let y = PAD;

  // 頂部標題欄
  rect(PAD, y, IW, HDR_H, C.navy, R);
  f(9, "600"); t("利率敏感度分析", PAD + 14, y + 16, C.gold);
  if (planName) {
    f(14, "bold", "Georgia, serif"); t(planName, PAD + 14, y + 36, C.white);
    f(8); t(`基準利率 ${formatPct(baseRatePct)}，比較 −1% / −0.5% / 基準 / +0.5% / +1%`, PAD + 14, y + 52, "rgba(255,255,255,0.45)");
  } else {
    f(9); t(`基準利率 ${formatPct(baseRatePct)}，比較 −1% / −0.5% / 基準 / +0.5% / +1%`, PAD + 14, y + 32, "rgba(255,255,255,0.5)");
  }
  y += HDR_H + GAP;

  // 表格
  rect(PAD, y, IW, TBL_H, C.white, R);

  // 表格標題欄
  ctx.fillStyle = C.navy;
  ctx.beginPath(); ctx.roundRect(PAD, y, IW, TBL_HDR_H, [R, R, 0, 0]); ctx.fill();
  f(10, "bold", "Georgia, serif"); t("各年退保淨值及 IRR 對比", PAD + 14, y + 20, C.gold);
  f(7.5); t("退保淨值（HKD）/ IRR（%）", PAD + 14, y + 36, "rgba(255,255,255,0.45)");

  // 欄位表頭
  const colY = y + TBL_HDR_H;
  rect(PAD, colY, IW, COL_H, "#f0ede6");
  hline(PAD, colY + COL_H, PAD + IW, C.border, 0.75);

  // 5個情境欄位均分（年份佔40px，剩餘5欄均分）
  const yearColW = 40;
  const scenColW = (IW - yearColW) / scenarios.length;
  const colMid = colY + COL_H * 0.65;

  f(7.5, "600");
  t("年份", PAD + 10, colMid, C.textMid, "left");
  scenarios.forEach(({ delta, adjustedRate }, i) => {
    const cx = PAD + yearColW + (i + 0.5) * scenColW;
    const label = delta === 0 ? "基準" : delta > 0 ? `+${delta}%` : `${delta}%`;
    const rateStr = `(${formatPct(adjustedRate)})`;
    f(7.5, "600");
    t(label, cx, colMid - 6, delta === 0 ? C.navy : C.textMid, "center");
    f(6.5, "normal");
    t(rateStr, cx, colMid + 6, C.textLt, "center");
    // 基準欄淺金背景
    if (delta === 0) {
      ctx.fillStyle = C.goldBg;
      ctx.fillRect(PAD + yearColW + i * scenColW, colY, scenColW, COL_H);
      // 重新繪製文字（背景覆蓋後）
      f(7.5, "600"); t(label, cx, colMid - 6, C.navy, "center");
      f(6.5, "normal"); t(rateStr, cx, colMid + 6, C.textLt, "center");
    }
  });

  // 資料行
  validYears.forEach((yr, idx) => {
    const trY = colY + COL_H + idx * ROW_H;
    const isLast = idx === validYears.length - 1;
    const bgCol = isLast ? "rgba(201,168,76,0.18)" : (idx % 2 === 0 ? C.white : C.rowAlt);
    ctx.fillStyle = bgCol;
    if (isLast) { ctx.beginPath(); ctx.roundRect(PAD, trY, IW, ROW_H, [0, 0, R, R]); ctx.fill(); }
    else ctx.fillRect(PAD, trY, IW, ROW_H);

    const ty = trY + ROW_H * 0.42;
    const ty2 = trY + ROW_H * 0.72;

    f(8, "bold"); t(`第${yr.year}年`, PAD + 10, ty + 8, C.navy, "left");

    scenarios.forEach(({ delta, result }, i) => {
      const scenYr = result?.yearlyResults[idx];
      const net = scenYr?.netSurrenderValueHKD;
      const isProfit = scenYr?.isProfit;
      const irr = scenYr?.irr;
      const cx = PAD + yearColW + (i + 0.5) * scenColW;

      // 基準欄背景
      if (delta === 0) {
        ctx.fillStyle = C.goldBg;
        ctx.fillRect(PAD + yearColW + i * scenColW, trY, scenColW, ROW_H);
      }

      f(8, "bold");
      if (net != null && isProfit) {
        t(formatHKD(net), cx, ty + 8, C.profit, "center");
      } else {
        t("—", cx, ty + 8, C.textLt, "center");
      }
      f(7, "normal");
      if (irr != null && irr >= 0) {
        t(`IRR ${formatPct(irr, 2)}`, cx, ty2 + 4, C.profit, "center");
      }
    });

    if (!isLast) hline(PAD + 8, trY + ROW_H, PAD + IW - 8, C.border, 0.4);
  });

  y += TBL_H + GAP;

  // 免責聲明
  f(7); ctx.fillStyle = C.textLt; ctx.textAlign = "center";
  ctx.fillText("以上計算結果僅供參考，實際利率及貸款條款以銀行最終批核為準。", W / 2, y + 14);

  return canvas;
}

// ─── 主組件 ─────────────────────────────────────────────────────────────────
export default function SensitivityAnalysis({ baseInput, baseRatePct, planName = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const scenarios = STEPS.map((delta) => {
    const adjustedRate = baseRatePct + delta;
    if (adjustedRate <= 0) return null;
    const input: PremiumFinanceInput = {
      ...baseInput,
      rateType: "hibor" as const,
      rateDirection: "plus" as const,
      rateSpreadPct: 0,
      hiborRate: adjustedRate,
    };
    const result = calculate(input);
    return { delta, adjustedRate, result };
  }).filter(Boolean) as { delta: number; adjustedRate: number; result: ReturnType<typeof calculate> }[];

  const validYears = scenarios[0]?.result?.yearlyResults.filter(
    (y) => y.cashValueHKD !== null
  ) ?? [];

  if (validYears.length === 0) return null;

  const handleSaveImage = async () => {
    setSaving(true);
    try {
      const canvas = generateSensitivityImage(scenarios, validYears, baseRatePct, planName);
      const fileName = planName ? `${planName} 利率敏感度` : "利率敏感度分析";
      await saveOrShareImage(canvas, fileName);
      setSaved(true);
      toast.success("圖片已儲存！");
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
      toast.error("儲存失敗，請再試。");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
    >
      <Card className="overflow-hidden border-0 shadow-lg">
        {/* Header */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full bg-[oklch(0.22_0.07_255)] px-5 py-4 flex items-center justify-between text-left"
        >
          <div>
            <h3
              className="text-[oklch(0.78_0.12_85)] font-semibold text-lg"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              利率敏感度分析
            </h3>
            <p className="text-[oklch(0.70_0.04_255)] text-xs mt-0.5">
              基準利率 {formatPct(baseRatePct)}，比較 −1% / −0.5% / 基準 / +0.5% / +1%
            </p>
          </div>
          {open ? (
            <ChevronUp className="w-5 h-5 text-[oklch(0.78_0.12_85)]" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[oklch(0.78_0.12_85)]" />
          )}
        </button>

        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div style={{ fontSize: "9px" }}>
              <table className="w-full">
                <thead>
                  <tr className="bg-[oklch(0.93_0.01_80)] border-b border-[oklch(0.88_0.01_80)]">
                    <th className="text-left px-2 py-2 text-[oklch(0.30_0.05_255)] font-semibold uppercase" style={{ fontSize: "9px" }}>
                      年份
                    </th>
                    {scenarios.map(({ delta, adjustedRate }) => (
                      <th
                        key={delta}
                        className={`text-right px-1 py-2 font-semibold uppercase ${
                          delta === 0
                            ? "text-[oklch(0.22_0.07_255)] bg-[oklch(0.97_0.015_85)]"
                            : "text-[oklch(0.30_0.05_255)]"
                        }`}
                        style={{ fontSize: "9px" }}
                      >
                        {delta === 0 ? "基準" : delta > 0 ? `+${delta}%` : `${delta}%`}
                        <br />
                        <span className="font-normal text-[oklch(0.55_0.04_255)]">
                          ({formatPct(adjustedRate)})
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {validYears.map((yr, idx) => {
                    const isLast = idx === validYears.length - 1;
                    return (
                      <tr
                        key={yr.year}
                        className={`border-b border-[oklch(0.92_0.004_80)] ${
                          isLast
                            ? "bg-[oklch(0.92_0.06_85)]"
                            : idx % 2 === 0
                            ? "bg-white"
                            : "bg-[oklch(0.985_0.003_80)]"
                        }`}
                      >
                        <td className="px-2 py-2 font-semibold text-[oklch(0.22_0.07_255)] whitespace-nowrap">
                          第{yr.year}年
                        </td>
                        {scenarios.map(({ delta, result }) => {
                          const scenYr = result?.yearlyResults[idx];
                          const net = scenYr?.netSurrenderValueHKD;
                          const isProfit = scenYr?.isProfit;
                          const irr = scenYr?.irr;
                          return (
                            <td
                              key={delta}
                              className={`px-1 py-2 text-right fin-number ${
                                delta === 0 ? "bg-[oklch(0.97_0.015_85)]" : ""
                              }`}
                            >
                              <div className={`font-semibold ${net != null && isProfit ? "text-[oklch(0.52_0.14_160)]" : "text-[oklch(0.60_0.03_255)]"}`}>
                                {net != null && isProfit ? formatHKD(net) : "—"}
                              </div>
                              <div className={`mt-0.5 ${irr != null && irr >= 0 ? "text-[oklch(0.52_0.14_160)]" : "text-[oklch(0.60_0.03_255)]"}`}>
                                {irr != null && irr >= 0 ? `IRR ${formatPct(irr, 2)}` : ""}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 儲存圖片按鈕 */}
            <div className="px-4 py-3 border-t border-[oklch(0.92_0.004_80)]">
              <button
                type="button"
                onClick={handleSaveImage}
                disabled={saving}
                className={`w-full h-10 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${
                  saved
                    ? "bg-[oklch(0.52_0.14_160)] text-white"
                    : "bg-[oklch(0.22_0.07_255)] hover:bg-[oklch(0.30_0.07_255)] text-[oklch(0.93_0.01_80)]"
                }`}
              >
                {saving ? (
                  <><RefreshCw className="w-4 h-4 animate-spin" />生成圖片中…</>
                ) : saved ? (
                  <><Check className="w-4 h-4" />已儲存！</>
                ) : (
                  <><Copy className="w-4 h-4" />儲存敏感度分析圖片</>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </Card>
    </motion.div>
  );
}
