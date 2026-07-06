/**
 * SensitivityAnalysis.tsx
 * 利率敏感度分析：顯示利率 ±0.25% 步進時各年退保淨值及 IRR 的對比
 */

import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  calculate,
  formatHKD,
  formatPct,
  type PremiumFinanceInput,
} from "@/lib/premiumFinance";

interface Props {
  baseInput: PremiumFinanceInput;
  baseRatePct: number;
}

const STEPS = [-1, -0.5, 0, +0.5, +1];

export default function SensitivityAnalysis({ baseInput, baseRatePct }: Props) {
  const [open, setOpen] = useState(false);

  // 計算各個利率情境
  const scenarios = STEPS.map((delta) => {
    const adjustedRate = baseRatePct + delta;
    if (adjustedRate <= 0) return null;

    // 覆蓋利率：使用 hibor type 並直接傳入調整後的利率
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
          </motion.div>
        )}
      </Card>
    </motion.div>
  );
}
