/**
 * Home.tsx — 保費融資計算器主頁面
 * Design: Elite Banking — Navy Blue + Champagne Gold
 * Layout: Mobile = single column step form; iPad = split panel (input | results)
 */

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calculator,
  RefreshCw,
  ChevronDown,
  Info,
  TrendingUp,
  TrendingDown,
  Minus,
  Copy,
  Check,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { useHibor } from "@/hooks/useHibor";
import {
  calculate,
  formatHKD,
  formatPct,
  type Currency,
  type RateType,
  type RateDirection,
  type PremiumFinanceInput,
} from "@/lib/premiumFinance";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663584055609/AQwfeWZth9tPmBkHnbDiMc/pf-logo-BPEJxRVjSdQHfcWxVs38dP.webp";

// ─── Currency Toggle ────────────────────────────────────────────────────────

function CurrencyToggle({
  value,
  onChange,
}: {
  value: Currency;
  onChange: (v: Currency) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-border overflow-hidden text-sm font-medium">
      {(["HKD", "USD"] as Currency[]).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={`px-3 py-1.5 transition-all duration-150 ${
            value === c
              ? "bg-[oklch(0.22_0.07_255)] text-[oklch(0.93_0.01_80)]"
              : "bg-white text-[oklch(0.40_0.05_255)] hover:bg-[oklch(0.95_0.005_80)]"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-4">
      <div className="w-8 h-8 rounded-md bg-[oklch(0.22_0.07_255)] flex items-center justify-center text-[oklch(0.78_0.12_85)] shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <h3 className="font-semibold text-[oklch(0.22_0.07_255)] text-base leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-[oklch(0.50_0.03_255)] mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

// ─── Labeled Input ───────────────────────────────────────────────────────────

function LabeledInput({
  label,
  tooltip,
  value,
  onChange,
  placeholder,
  prefix,
  suffix,
  type = "number",
}: {
  label: string;
  tooltip?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label className="text-sm font-medium text-[oklch(0.30_0.05_255)]">
          {label}
        </Label>
        {tooltip && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="w-3.5 h-3.5 text-[oklch(0.60_0.03_255)] cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs">{tooltip}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-sm text-[oklch(0.50_0.03_255)] pointer-events-none select-none">
            {prefix}
          </span>
        )}
        <Input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`fin-number bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)] focus:ring-[oklch(0.78_0.12_85)] h-11 text-[oklch(0.18_0.05_255)] ${
            prefix ? "pl-8" : ""
          } ${suffix ? "pr-10" : ""}`}
          inputMode="decimal"
        />
        {suffix && (
          <span className="absolute right-3 text-sm text-[oklch(0.50_0.03_255)] pointer-events-none select-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Rate Type Selector ───────────────────────────────────────────────────────

function RateTypeSelector({
  value,
  onChange,
  hiborRate,
}: {
  value: RateType;
  onChange: (v: RateType) => void;
  hiborRate?: number | null;
}) {
  // RateType is imported from premiumFinance.ts
  const options: { id: RateType; label: string; desc: string; rate?: number }[] = [
    { id: "big_p", label: "大 P", desc: "最優惠利率", rate: 5.25 },
    { id: "small_p", label: "細 P", desc: "港元最優惠利率", rate: 5.0 },
    {
      id: "hibor",
      label: "H",
      desc: "1個月 HIBOR",
      rate: hiborRate ?? undefined,
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`rounded-lg border p-3 text-left transition-all duration-150 ${
            value === opt.id
              ? "border-[oklch(0.78_0.12_85)] bg-[oklch(0.97_0.015_85)] shadow-sm"
              : "border-[oklch(0.88_0.01_80)] bg-white hover:border-[oklch(0.78_0.12_85)]/50"
          }`}
        >
          <div className="font-bold text-[oklch(0.22_0.07_255)] text-base" style={{ fontFamily: "'Playfair Display', serif" }}>
            {opt.label}
          </div>
          <div className="text-xs text-[oklch(0.50_0.03_255)] mt-0.5">{opt.desc}</div>
          {opt.rate != null ? (
            <div className="text-xs font-semibold text-[oklch(0.78_0.12_85)] mt-1 fin-number">
              {opt.rate.toFixed(opt.id === ('hibor' as RateType) ? 5 : 2)}%
            </div>
          ) : (
            <div className="text-xs text-[oklch(0.60_0.03_255)] mt-1">載入中…</div>
          )}
        </button>
      ))}
    </div>
  );
}

// ─── Result Summary Card ─────────────────────────────────────────────────────

function ResultSummaryCard({
  result,
}: {
  result: ReturnType<typeof calculate>;
}) {
  if (!result) return null;

  const items = [
    {
      label: "實際保費（折後）",
      value: formatHKD(result.actualPremiumHKD),
      highlight: false,
      sub: false,
    },
    {
      label: "銀行貸款額",
      value: formatHKD(result.loanAmountHKD),
      highlight: true,
      sub: false,
    },
    {
      label: "首期金額",
      value: formatHKD(result.downPaymentHKD),
      highlight: true,
      sub: false,
    },
    {
      label: "年利率",
      value: formatPct(result.annualRatePct),
      highlight: false,
      sub: false,
    },
    {
      label: "每月利息",
      value: formatHKD(result.monthlyInterestHKD),
      highlight: false,
      sub: false,
    },
    {
      label: "每年利息",
      value: formatHKD(result.annualInterestHKD),
      highlight: false,
      sub: false,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
    >
      <Card className="overflow-hidden border-0 shadow-lg">
        {/* Navy header */}
        <div className="bg-[oklch(0.22_0.07_255)] px-5 py-4">
          <h3
            className="text-[oklch(0.78_0.12_85)] font-semibold text-lg"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            融資方案摘要
          </h3>
          <p className="text-[oklch(0.70_0.04_255)] text-xs mt-0.5">
            所有金額以港幣（HKD）顯示
          </p>
        </div>
        <CardContent className="p-0">
          {items.map((item, i) => (
            <div key={item.label}>
              <div
                className={`flex items-center justify-between px-5 py-3 ${
                  item.label === "首期金額"
                    ? "bg-[oklch(0.22_0.07_255)]"
                    : item.label === "銀行貸款額"
                    ? "bg-[oklch(0.97_0.015_85)]"
                    : "bg-white"
                }`}
              >
                <span
                  className={`text-sm ${
                    item.label === "首期金額"
                      ? "font-semibold text-[oklch(0.78_0.12_85)]"
                      : item.label === "銀行貸款額"
                      ? "font-semibold text-[oklch(0.22_0.07_255)]"
                      : "text-[oklch(0.40_0.05_255)]"
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className={`fin-number font-bold ${
                    item.label === "首期金額"
                      ? "text-white text-xl"
                      : item.label === "銀行貸款額"
                      ? "text-[oklch(0.22_0.07_255)] text-lg"
                      : "text-[oklch(0.22_0.07_255)] text-base font-semibold"
                  }`}
                >
                  {item.value}
                </span>
              </div>
              {i < items.length - 1 && (
                <div className="gold-divider mx-5" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Yearly Results Table ─────────────────────────────────────────────────────

function YearlyResultsTable({
  result,
}: {
  result: ReturnType<typeof calculate>;
}) {
  if (!result) return null;

  const validYears = result.yearlyResults.filter(
    (y) => y.cashValueHKD !== null
  );
  if (validYears.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
    >
      <Card className="overflow-hidden border-0 shadow-lg">
        <div className="bg-[oklch(0.22_0.07_255)] px-5 py-4">
          <h3
            className="text-[oklch(0.78_0.12_85)] font-semibold text-lg"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            各年退保分析
          </h3>
          <p className="text-[oklch(0.70_0.04_255)] text-xs mt-0.5">
            退保淨值 = 現金價值 − 貸款額 − 已付利息　|　IRR 及簡單利率以首期金額為基準
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-[oklch(0.93_0.01_80)] border-b border-[oklch(0.88_0.01_80)]">
                <th className="text-left px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  年份
                </th>
                <th className="text-right px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  現金價值
                </th>
                <th className="text-right px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  已付利息
                </th>
                <th className="text-right px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  退保淨值
                </th>
                <th className="text-right px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  IRR
                </th>
                <th className="text-right px-3 py-2.5 text-[oklch(0.30_0.05_255)] font-semibold text-xs uppercase tracking-wide whitespace-nowrap">
                  簡單利率
                </th>
              </tr>
            </thead>
            <tbody>
              {validYears.map((yr, idx) => (
                  <motion.tr
                    key={yr.year}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: idx * 0.04,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className={`border-b border-[oklch(0.92_0.004_80)] ${
                      idx % 2 === 0 ? "bg-white" : "bg-[oklch(0.985_0.003_80)]"
                    }`}
                  >
                    <td className="px-3 py-3 font-medium text-[oklch(0.22_0.07_255)] whitespace-nowrap">
                      第 {yr.year} 年
                    </td>
                    <td className="px-3 py-3 text-right fin-number text-[oklch(0.30_0.05_255)] whitespace-nowrap">
                      {yr.cashValueHKD != null ? formatHKD(yr.cashValueHKD) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right fin-number text-[oklch(0.50_0.03_255)] whitespace-nowrap">
                      {formatHKD(yr.totalInterestPaidHKD)}
                    </td>
                    <td className="px-3 py-3 text-right fin-number font-semibold whitespace-nowrap">
                      {yr.netSurrenderValueHKD != null ? (
                        <span
                          className={`flex items-center justify-end gap-1 ${
                            yr.isProfit
                              ? "text-[oklch(0.52_0.14_160)]"
                              : "text-[oklch(0.55_0.20_25)]"
                          }`}
                        >
                          {yr.isProfit ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          {formatHKD(yr.netSurrenderValueHKD)}
                        </span>
                      ) : (
                        <span className="text-[oklch(0.60_0.03_255)] flex items-center justify-end gap-1">
                          <Minus className="w-3.5 h-3.5" />
                          N/A
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right fin-number font-semibold whitespace-nowrap">
                      {yr.irr != null ? (
                        <span
                          className={`${
                            yr.irr >= 0
                              ? "text-[oklch(0.52_0.14_160)]"
                              : "text-[oklch(0.55_0.20_25)]"
                          }`}
                        >
                          {formatPct(yr.irr, 2)}
                        </span>
                      ) : (
                        <span className="text-[oklch(0.60_0.03_255)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right fin-number font-semibold whitespace-nowrap">
                      {yr.simpleInterestRate != null ? (
                        <span
                          className={`${
                            yr.simpleInterestRate >= 0
                              ? "text-[oklch(0.52_0.14_160)]"
                              : "text-[oklch(0.55_0.20_25)]"
                          }`}
                        >
                          {formatPct(yr.simpleInterestRate, 2)}
                        </span>
                      ) : (
                        <span className="text-[oklch(0.60_0.03_255)]">—</span>
                      )}
                    </td>
                  </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  );
}

// ─── Save Image Button ──────────────────────────────────────────────────

/**
 * 將計算結果渲染為圖片並下載，方便傳送給客戶
 * 使用 html2canvas 截取結果卡片區域
 */
function SaveImageButton({
  result,
  planName,
}: {
  result: ReturnType<typeof calculate>;
  planName: string;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!result) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      // 找到結果區域的 DOM——即包含摘要和年度表格的容器
      const target = document.getElementById("result-capture-area");
      if (!target) {
        toast.error("找不到結果區域，請再試。");
        setSaving(false);
        return;
      }

      const html2canvas = (await import("html2canvas")).default;

      // 截圖前先移除所有外部圖片（避免 CORS taint）
      const externalImgs = target.querySelectorAll<HTMLImageElement>("img");
      const imgOrigSrc: string[] = [];
      externalImgs.forEach((img, i) => {
        imgOrigSrc[i] = img.src;
        img.src = ""; // 暫時移除
        img.style.display = "none";
      });

      let canvas: HTMLCanvasElement;
      try {
        canvas = await html2canvas(target, {
          backgroundColor: "#f7f5f0",
          scale: 2,
          useCORS: false,
          allowTaint: false,
          logging: false,
          windowWidth: target.scrollWidth + 32,
          windowHeight: target.scrollHeight,
        });
      } finally {
        // 截圖完成後恢復圖片
        externalImgs.forEach((img, i) => {
          img.src = imgOrigSrc[i];
          img.style.display = "";
        });
      }

      // 下載圖片
      const link = document.createElement("a");
      const safeName = (planName || "保費融資方案").replace(/[\/\\:*?"<>|]/g, "_");
      link.download = `${safeName}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSaved(true);
      toast.success("圖片已儲存！可直接分享給客戶。");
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.15, ease: [0.23, 1, 0.32, 1] }}
    >
      <Button
        onClick={handleSave}
        disabled={saving}
        className={`w-full h-12 text-sm font-semibold gap-2 transition-all duration-200 ${
          saved
            ? "bg-[oklch(0.52_0.14_160)] hover:bg-[oklch(0.52_0.14_160)] text-white"
            : "bg-[oklch(0.22_0.07_255)] hover:bg-[oklch(0.30_0.07_255)] text-[oklch(0.93_0.01_80)]"
        }`}
      >
        {saving ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            生成圖片中…
          </>
        ) : saved ? (
          <>
            <Check className="w-4 h-4" />
            已儲存！
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" />
            儲存為圖片（可分享給客戶）
          </>
        )}
      </Button>
    </motion.div>
  );
}

// ─── HIBOR Status Bar ─────────────────────────────────────────────────────────

function HiborStatusBar() {
  const { rates, loading, error, lastUpdated } = useHibor();

  return (
    <div className="bg-[oklch(0.22_0.07_255)] text-[oklch(0.80_0.04_255)] text-xs px-4 py-2 flex items-center gap-3 overflow-x-auto whitespace-nowrap">
      <span className="text-[oklch(0.78_0.12_85)] font-semibold shrink-0">HIBOR</span>
      {loading && (
        <span className="flex items-center gap-1.5">
          <RefreshCw className="w-3 h-3 animate-spin" />
          載入中…
        </span>
      )}
      {error && <span className="text-[oklch(0.72_0.18_55)]">{error}</span>}
      {rates && !loading && (
        <>
          <span>隔夜 <strong className="fin-number text-white">{rates.overnight?.toFixed(5) ?? "—"}%</strong></span>
          <span className="text-[oklch(0.40_0.06_255)]">|</span>
          <span>1M <strong className="fin-number text-white">{rates.oneMonth?.toFixed(5) ?? "—"}%</strong></span>
          <span className="text-[oklch(0.40_0.06_255)]">|</span>
          <span>3M <strong className="fin-number text-white">{rates.threeMonth?.toFixed(5) ?? "—"}%</strong></span>
          <span className="text-[oklch(0.40_0.06_255)]">|</span>
          <span>6M <strong className="fin-number text-white">{rates.sixMonth?.toFixed(5) ?? "—"}%</strong></span>
          <span className="text-[oklch(0.40_0.06_255)]">|</span>
          <span>12M <strong className="fin-number text-white">{rates.twelveMonth?.toFixed(5) ?? "—"}%</strong></span>
          {lastUpdated && (
            <>
              <span className="text-[oklch(0.40_0.06_255)]">|</span>
              <span className="text-[oklch(0.55_0.04_255)]">
                數據日期：{rates.date}
              </span>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const { rates } = useHibor();

  // ── Form state ──
  const [planName, setPlanName] = useState("");
  const [policyAmount, setPolicyAmount] = useState("");
  const [policyCurrency, setPolicyCurrency] = useState<Currency>("USD");
  const [surrenderValue, setSurrenderValue] = useState("");
  const [surrenderCurrency, setSurrenderCurrency] = useState<Currency>("USD");
  const [loanToValue, setLoanToValue] = useState("");
  const [premiumDiscount, setPremiumDiscount] = useState("");
  const [rateType, setRateType] = useState<RateType>("hibor");
  const [rateDirection, setRateDirection] = useState<RateDirection>("minus");
  const [rateSpread, setRateSpread] = useState("");
  const [cashValues, setCashValues] = useState<string[]>(Array(10).fill(""));
  const [cashValueCurrency, setCashValueCurrency] = useState<Currency>("USD");

  const updateCashValue = useCallback((idx: number, val: string) => {
    setCashValues((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  }, []);

  // ── Calculation ──
  const result = useMemo(() => {
    const input: PremiumFinanceInput = {
      policyAmount: parseFloat(policyAmount) || 0,
      policyCurrency,
      firstDaySurrenderValue: parseFloat(surrenderValue) || 0,
      surrenderCurrency,
      loanToValuePct: parseFloat(loanToValue) || 0,
      premiumDiscountPct: parseFloat(premiumDiscount) || 0,
      rateType,
      rateDirection,
      rateSpreadPct: parseFloat(rateSpread) || 0,
      hiborRate: rates?.oneMonth ?? undefined,
      cashValues: cashValues.map((v) =>
        v.trim() === "" ? null : parseFloat(v) || null
      ),
      cashValueCurrency,
    };
    return calculate(input);
  }, [
    policyAmount,
    policyCurrency,
    surrenderValue,
    surrenderCurrency,
    loanToValue,
    premiumDiscount,
    rateType,
    rateDirection,
    rateSpread,
    rates,
    cashValues,
    cashValueCurrency,
  ]);

  const hasResult = result !== null;

  return (
    <div className="min-h-screen bg-[oklch(0.97_0.008_80)] flex flex-col">
      {/* ── Top Nav ── */}
      <header className="bg-[oklch(0.22_0.07_255)] shadow-lg">
        <div className="flex items-center gap-3 px-4 py-3">
          <img
            src={LOGO_URL}
            alt="PF Logo"
            className="w-9 h-9 object-contain rounded"
          />
          <div>
            <h1
              className="text-[oklch(0.93_0.01_80)] font-semibold text-lg leading-tight"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              保費融資計算器
            </h1>
            <p className="text-[oklch(0.60_0.04_255)] text-xs">
              Premium Finance Calculator
            </p>
          </div>
          <div className="ml-auto">
            <Badge
              variant="outline"
              className="border-[oklch(0.78_0.12_85)]/50 text-[oklch(0.78_0.12_85)] text-xs"
            >
              專業版
            </Badge>
          </div>
        </div>
        <HiborStatusBar />
      </header>

      {/* ── Main Content ── */}
      <div className="flex-1 lg:flex lg:overflow-hidden">
        {/* ── Input Panel ── */}
        <div className="lg:w-[460px] lg:overflow-y-auto lg:border-r lg:border-[oklch(0.88_0.01_80)] lg:shrink-0">
          <div className="p-4 space-y-5">

            {/* Section 0: Plan Name */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="space-y-1.5">
                  <Label className="text-sm font-semibold text-[oklch(0.22_0.07_255)]" style={{ fontFamily: "'Playfair Display', serif" }}>
                    方案名稱
                  </Label>
                  <Input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="例：陳大文 傳統儲蓄保單融資方案"
                    className="h-11 bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)] text-[oklch(0.18_0.05_255)]"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Section 1: Policy Info */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <SectionHeader
                  icon={<Calculator className="w-4 h-4" />}
                  title="保單資料"
                  subtitle="輸入保單金額及首日保證退保價值"
                />

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium text-[oklch(0.30_0.05_255)]">
                        保單金額
                      </Label>
                      <CurrencyToggle
                        value={policyCurrency}
                        onChange={setPolicyCurrency}
                      />
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[oklch(0.50_0.03_255)] pointer-events-none">
                        {policyCurrency === "USD" ? "US$" : "HK$"}
                      </span>
                      <Input
                        type="number"
                        value={policyAmount}
                        onChange={(e) => setPolicyAmount(e.target.value)}
                        placeholder="0"
                        className="fin-number pl-10 h-11 bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                        inputMode="decimal"
                      />
                    </div>
                    {policyCurrency === "USD" && policyAmount && (
                      <p className="text-xs text-[oklch(0.55_0.04_255)] fin-number">
                        ≈ {formatHKD(parseFloat(policyAmount) * 7.8)} （×7.8）
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-sm font-medium text-[oklch(0.30_0.05_255)]">
                          首日保證退保價值
                        </Label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3.5 h-3.5 text-[oklch(0.60_0.03_255)] cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs">
                            保單生效首日的保證退保現金價值，銀行以此作為抵押品計算貸款額
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <CurrencyToggle
                        value={surrenderCurrency}
                        onChange={setSurrenderCurrency}
                      />
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[oklch(0.50_0.03_255)] pointer-events-none">
                        {surrenderCurrency === "USD" ? "US$" : "HK$"}
                      </span>
                      <Input
                        type="number"
                        value={surrenderValue}
                        onChange={(e) => setSurrenderValue(e.target.value)}
                        placeholder="0"
                        className="fin-number pl-10 h-11 bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                        inputMode="decimal"
                      />
                    </div>
                    {surrenderCurrency === "USD" && surrenderValue && (
                      <p className="text-xs text-[oklch(0.55_0.04_255)] fin-number">
                        ≈ {formatHKD(parseFloat(surrenderValue) * 7.8)} （×7.8）
                      </p>
                    )}
                  </div>

                  <LabeledInput
                    label="銀行貸款率"
                    tooltip="銀行對首日保證退保價值的貸款成數，例如輸入 80 表示 80%"
                    value={loanToValue}
                    onChange={setLoanToValue}
                    placeholder="80"
                    suffix="%"
                  />

                  <LabeledInput
                    label="保費折扣"
                    tooltip="保險公司提供的保費折扣百分比，例如輸入 5 表示扣減 5%（即 95 折）"
                    value={premiumDiscount}
                    onChange={setPremiumDiscount}
                    placeholder="0"
                    suffix="%"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Section 2: Interest Rate */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <SectionHeader
                  icon={<TrendingUp className="w-4 h-4" />}
                  title="還款利率設定"
                  subtitle="選擇基準利率及調整幅度"
                />

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-[oklch(0.30_0.05_255)]">
                      基準利率
                    </Label>
                    <RateTypeSelector
                      value={rateType}
                      onChange={setRateType}
                      hiborRate={rates?.oneMonth}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-[oklch(0.30_0.05_255)]">
                      利率調整
                    </Label>
                    <div className="flex gap-2">
                      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[oklch(0.88_0.01_80)] overflow-hidden flex-1">
                        {([
                          { id: "minus", label: "−" },
                          { id: "plus", label: "+" },
                        ] as { id: RateDirection; label: string }[]).map(
                          (opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setRateDirection(opt.id)}
                              className={`py-2.5 text-base font-bold transition-all duration-150 ${
                                rateDirection === opt.id
                                  ? "bg-[oklch(0.22_0.07_255)] text-[oklch(0.78_0.12_85)]"
                                  : "bg-white text-[oklch(0.40_0.05_255)] hover:bg-[oklch(0.95_0.005_80)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        )}
                      </div>
                      <div className="relative flex-1">
                        <Input
                          type="number"
                          value={rateSpread}
                          onChange={(e) => setRateSpread(e.target.value)}
                          placeholder="1.5"
                          className="fin-number h-full bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)] pr-8"
                          inputMode="decimal"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[oklch(0.50_0.03_255)] pointer-events-none">
                          %
                        </span>
                      </div>
                    </div>
                    {result && (
                      <p className="text-xs text-[oklch(0.50_0.03_255)] fin-number">
                        最終年利率：
                        <span className="font-semibold text-[oklch(0.22_0.07_255)]">
                          {formatPct(result.annualRatePct)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section 3: Cash Values */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-4">
                  <SectionHeader
                    icon={<ChevronDown className="w-4 h-4" />}
                    title="各年現金價值"
                    subtitle="輸入保單各年退保現金價值（最多10年）"
                  />
                  <CurrencyToggle
                    value={cashValueCurrency}
                    onChange={setCashValueCurrency}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {cashValues.map((val, idx) => (
                    <div key={idx} className="space-y-1">
                      <Label className="text-xs text-[oklch(0.50_0.03_255)]">
                        第 {idx + 1} 年
                      </Label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[oklch(0.60_0.03_255)] pointer-events-none">
                          {cashValueCurrency === "USD" ? "US$" : "HK$"}
                        </span>
                        <Input
                          type="number"
                          value={val}
                          onChange={(e) => updateCashValue(idx, e.target.value)}
                          placeholder="0"
                          className="fin-number pl-9 h-9 text-sm bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                          inputMode="decimal"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

          </div>
        </div>

        {/* ── Results Panel ── */}
        <div className="lg:flex-1 lg:overflow-y-auto">
          {/* Sticky results header for iPad */}
          <div className="hidden lg:block sticky top-0 z-10 bg-[oklch(0.97_0.008_80)] border-b border-[oklch(0.88_0.01_80)] px-5 py-3">
            <h2 className="text-[oklch(0.22_0.07_255)] font-semibold text-base" style={{ fontFamily: "'Playfair Display', serif" }}>
              {hasResult ? "計算結果" : "等待輸入"}
            </h2>
          </div>
          <div className="p-4 space-y-4">
            <AnimatePresence mode="wait">
              {!hasResult ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {/* Quick guide cards */}
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="w-16 h-16 rounded-full bg-[oklch(0.93_0.01_80)] flex items-center justify-center mb-4">
                      <Calculator className="w-8 h-8 text-[oklch(0.60_0.04_255)]" />
                    </div>
                    <h3
                      className="text-[oklch(0.30_0.05_255)] font-semibold text-lg mb-2"
                      style={{ fontFamily: "'Playfair Display', serif" }}
                    >
                      輸入資料後即時計算
                    </h3>
                    <p className="text-[oklch(0.55_0.03_255)] text-sm max-w-xs">
                      填寫左側保單資料、利率設定及各年現金價值，結果將自動顯示於此
                    </p>
                  </div>
                  {/* Formula reference */}
                  <Card className="border-0 shadow-sm">
                    <CardContent className="p-4">
                      <h4 className="text-sm font-semibold text-[oklch(0.22_0.07_255)] mb-3" style={{ fontFamily: "'Playfair Display', serif" }}>計算公式參考</h4>
                      <div className="space-y-2 text-xs text-[oklch(0.40_0.05_255)]">
                        <div className="flex justify-between py-1.5 border-b border-[oklch(0.92_0.004_80)]">
                          <span>首期金額</span>
                          <span className="fin-number text-[oklch(0.22_0.07_255)] font-medium">實際保費 − 銀行貸款額</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[oklch(0.92_0.004_80)]">
                          <span>銀行貸款額</span>
                          <span className="fin-number text-[oklch(0.22_0.07_255)] font-medium">首日退保價值 × 貸款率</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[oklch(0.92_0.004_80)]">
                          <span>實際保費</span>
                          <span className="fin-number text-[oklch(0.22_0.07_255)] font-medium">保單金額 × (1 − 折扣%)</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[oklch(0.92_0.004_80)]">
                          <span>每月利息</span>
                          <span className="fin-number text-[oklch(0.22_0.07_255)] font-medium">貸款額 × 年利率 ÷ 12</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span>退保淨值</span>
                          <span className="fin-number text-[oklch(0.22_0.07_255)] font-medium">現金價值 − 貸款額 − 已付利息</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  key="results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {/* Capture area: everything inside this div will be rendered to image */}
                  <div id="result-capture-area" className="space-y-4 p-1">
                    {/* Plan name header inside capture area */}
                    {planName && (
                      <div className="bg-[oklch(0.22_0.07_255)] rounded-lg px-5 py-3">
                        <p className="text-[oklch(0.78_0.12_85)] text-xs font-medium uppercase tracking-widest mb-0.5">保費融資方案</p>
                        <h2 className="text-white font-bold text-lg leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
                          {planName}
                        </h2>
                      </div>
                    )}
                    <ResultSummaryCard result={result} />
                    <YearlyResultsTable result={result} />
                    {/* Disclaimer inside capture */}
                    <p className="text-xs text-[oklch(0.60_0.03_255)] text-center pb-2">
                      以上計算結果僅供參考，美元兌港元匯率以 7.8 計算。實際利率及貸款條款以銀行最終批核為準。
                    </p>
                  </div>
                  <SaveImageButton result={result} planName={planName} />
                  <div className="pb-4" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
