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
  Copy,
  Check,
  RotateCcw,
  Save,
  FolderOpen,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { toast } from "sonner";
import { useHibor } from "@/hooks/useHibor";
import { generateResultImage, saveOrShareImage } from "@/lib/generateImage";
import { useSavedPlans, type PlanData } from "@/hooks/useSavedPlans";
import SensitivityAnalysis from "@/components/SensitivityAnalysis";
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
    ...(result.loanFeesHKD > 0 ? [{
      label: "貸款手續費",
      value: formatHKD(result.loanFeesHKD),
      highlight: false,
      sub: false,
    }] : []),
    {
      label: "首期金額",
      value: formatHKD(result.downPaymentHKD),
      highlight: true,
      sub: false,
    },
    ...(result.loanFeesHKD > 0 ? [{
      label: "首期 + 手續費合計",
      value: formatHKD(result.downPaymentHKD + result.loanFeesHKD),
      highlight: "total" as unknown as boolean,
      sub: false,
    }] : []),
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
                    : item.label === "首期 + 手續費合計"
                    ? "bg-[oklch(0.78_0.12_85)]"
                    : item.label === "銀行貸款額"
                    ? "bg-[oklch(0.97_0.015_85)]"
                    : "bg-white"
                }`}
              >
                <span
                  className={`text-sm ${
                    item.label === "首期金額"
                      ? "font-semibold text-[oklch(0.78_0.12_85)]"
                      : item.label === "首期 + 手續費合計"
                      ? "font-bold text-[oklch(0.15_0.05_255)]"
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
                      : item.label === "首期 + 手續費合計"
                      ? "text-[oklch(0.15_0.05_255)] text-xl"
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
            退保淨值 = 現金價值 − 貸款額 − 已付利息{result?.loanFeesHKD ? " − 手續費" : ""}　|　IRR 及簡單利率以首期金額為基準
          </p>
        </div>
        <div>
          <table className="w-full" style={{ fontSize: '9px' }}>
            <thead>
              <tr className="bg-[oklch(0.93_0.01_80)] border-b border-[oklch(0.88_0.01_80)]">
                {["年份","現金價值","退保價值","已付利息","退保淨值","利潤","IRR","簡單利率"].map((h, i) => (
                  <th key={h} className={`py-2 px-1 text-[oklch(0.30_0.05_255)] font-semibold uppercase tracking-wide ${i===0?'text-left':'text-right'}`} style={{fontSize:'9px'}}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {validYears.map((yr, idx) => {
                const isLast = idx === validYears.length - 1;
                return (
                  <motion.tr
                    key={yr.year}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
                    className={`border-b border-[oklch(0.92_0.004_80)] ${
                      isLast
                        ? "bg-[oklch(0.92_0.06_85)]"
                        : idx % 2 === 0 ? "bg-white" : "bg-[oklch(0.985_0.003_80)]"
                    }`}
                  >
                    <td className="px-1 py-2 font-semibold text-[oklch(0.22_0.07_255)] whitespace-nowrap">第{yr.year}年</td>
                    <td className="px-1 py-2 text-right fin-number text-[oklch(0.30_0.05_255)]">{yr.cashValueHKD!=null?formatHKD(yr.cashValueHKD):"—"}</td>
                    <td className="px-1 py-2 text-right fin-number text-[oklch(0.30_0.05_255)]">{yr.surrenderValueHKD!=null?formatHKD(yr.surrenderValueHKD):"—"}</td>
                    <td className="px-1 py-2 text-right fin-number text-[oklch(0.50_0.03_255)]">{formatHKD(yr.totalInterestPaidHKD)}</td>
                    <td className="px-1 py-2 text-right fin-number font-semibold">
                      {yr.netSurrenderValueHKD!=null&&yr.isProfit
                        ?<span className="text-[oklch(0.52_0.14_160)]">{formatHKD(yr.netSurrenderValueHKD)}</span>
                        :<span className="text-[oklch(0.60_0.03_255)]">—</span>}
                    </td>
                    <td className="px-1 py-2 text-right fin-number font-semibold">
                      {yr.profitHKD!=null
                        ?<span className="text-[oklch(0.52_0.14_160)]">{formatHKD(yr.profitHKD)}</span>
                        :<span className="text-[oklch(0.60_0.03_255)]">—</span>}
                    </td>
                    <td className="px-1 py-2 text-right fin-number font-semibold">
                      {yr.irr!=null&&yr.irr>=0
                        ?<span className="text-[oklch(0.52_0.14_160)]">{formatPct(yr.irr,2)}</span>
                        :<span className="text-[oklch(0.60_0.03_255)]">—</span>}
                    </td>
                    <td className="px-1 py-2 text-right fin-number font-semibold">
                      {yr.simpleInterestRate!=null
                        ?<span className="text-[oklch(0.52_0.14_160)]">{formatPct(yr.simpleInterestRate,2)}</span>
                        :<span className="text-[oklch(0.60_0.03_255)]">—</span>}
                    </td>
                  </motion.tr>
                );
              })}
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
  hiborDate,
}: {
  result: ReturnType<typeof calculate>;
  planName: string;
  hiborDate?: string;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!result) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      // 用純 Canvas API 手動繪製，完全不依賴 html2canvas，無 CORS 問題
      const canvas = generateResultImage(result, planName, hiborDate);
      // iOS/Android 用 Web Share API 直接分享（可儲存到相簿），桌面直接下載
      await saveOrShareImage(canvas, planName || "保費融資方案");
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
  const hiborDate = rates?.date;
  const { plans, savePlan, updatePlan, deletePlan } = useSavedPlans();
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);

  // ── Form state ──
  const [clientName, setClientName] = useState("");       // 客戶名（optional）
  const [insurerName, setInsurerName] = useState("");     // 保險公司
  const [bankName, setBankName] = useState("");           // 銀行
  const [planName, setPlanName] = useState("");
  const [policyAmount, setPolicyAmount] = useState("");
  const [policyCurrency, setPolicyCurrency] = useState<Currency>("USD");
  const [surrenderValue, setSurrenderValue] = useState("");
  const [surrenderCurrency, setSurrenderCurrency] = useState<Currency>("USD");
  const [loanToValue, setLoanToValue] = useState("");
  const [loanFees, setLoanFees] = useState("");           // 貸款手續費%
  const [premiumDiscount, setPremiumDiscount] = useState("");
  const [rateType, setRateType] = useState<RateType>("small_p");
  const [rateDirection, setRateDirection] = useState<RateDirection>("minus");
  const [rateSpread, setRateSpread] = useState("");
  const [cashValues, setCashValues] = useState<string[]>(Array(10).fill(""));
  const [cashValueCurrency, setCashValueCurrency] = useState<Currency>("USD");

  // ── Reset ──
  const resetForm = useCallback(() => {
    setClientName("");
    setInsurerName("");
    setBankName("");
    setPlanName("");
    setPolicyAmount("");
    setPolicyCurrency("USD");
    setSurrenderValue("");
    setSurrenderCurrency("USD");
    setLoanToValue("");
    setLoanFees("");
    setPremiumDiscount("");
    setRateType("small_p");
    setRateDirection("minus");
    setRateSpread("");
    setCashValues(Array(10).fill(""));
    setCashValueCurrency("USD");
    setCurrentPlanId(null);
  }, []);

  // ── Auto-generate plan name ──
  // 格式：客戶名 保險公司 銀行 HK$XXX,XXX 利率表示
  const autoGeneratePlanName = useCallback(() => {
    const parts: string[] = [];
    if (clientName.trim()) parts.push(clientName.trim());
    if (insurerName.trim()) parts.push(insurerName.trim());
    if (bankName.trim()) parts.push(bankName.trim());
    // 保單金額（折後）
    const amt = parseFloat(policyAmount);
    const disc = parseFloat(premiumDiscount) || 0;
    if (amt > 0) {
      const actualAmt = amt * (1 - disc / 100);
      const hkdAmt = policyCurrency === "USD" ? actualAmt * 7.8 : actualAmt;
      parts.push(`HK$${Math.round(hkdAmt).toLocaleString("en-HK")}`);
    }
    // 利率表示
    const rateLabels: Record<string, string> = { big_p: "大P", small_p: "細P", hibor: "H" };
    const rateLabel = rateLabels[rateType] || rateType;
    const spread = parseFloat(rateSpread);
    if (spread > 0) {
      const sign = rateDirection === "minus" ? "−" : "+";
      parts.push(`${rateLabel}${sign}${spread}%`);
    } else {
      parts.push(rateLabel);
    }
    const generated = parts.join(" ");
    if (generated.trim()) setPlanName(generated);
  }, [clientName, insurerName, bankName, policyAmount, policyCurrency, premiumDiscount, rateType, rateDirection, rateSpread]);

  // ── Load plan ──
  const loadPlan = useCallback((plan: import("@/hooks/useSavedPlans").SavedPlan) => {
    const d = plan.data;
    setClientName((d as any).clientName || "");
    setInsurerName((d as any).insurerName || "");
    setBankName((d as any).bankName || "");
    setPlanName(d.planName);
    setPolicyAmount(d.policyAmount);
    setPolicyCurrency(d.policyCurrency as Currency);
    setSurrenderValue(d.surrenderValue);
    setSurrenderCurrency(d.surrenderCurrency as Currency);
    setLoanToValue(d.loanToValue);
    setLoanFees((d as any).loanFees || "");
    setPremiumDiscount(d.premiumDiscount);
    setRateType(d.rateType as RateType);
    setRateDirection(d.rateDirection as RateDirection);
    setRateSpread(d.rateSpread);
    setCashValues(d.cashValues.length === 10 ? d.cashValues : [...d.cashValues, ...Array(10 - d.cashValues.length).fill("")]);
    setCashValueCurrency(d.cashValueCurrency as Currency);
    setCurrentPlanId(plan.id);
  }, []);

  // ── Current plan data ──
  const currentPlanData = useCallback((): PlanData => ({
    planName, policyAmount, policyCurrency, surrenderValue, surrenderCurrency,
    loanToValue, loanFees, premiumDiscount, rateType, rateDirection, rateSpread, cashValues, cashValueCurrency,
    ...({
      clientName, insurerName, bankName,
    } as any),
  }), [planName, policyAmount, policyCurrency, surrenderValue, surrenderCurrency,
    loanToValue, loanFees, premiumDiscount, rateType, rateDirection, rateSpread, cashValues, cashValueCurrency,
    clientName, insurerName, bankName]);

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
      loanFeesPct: parseFloat(loanFees) || 0,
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
    loanFees,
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
        <div className="flex items-center gap-3 px-4 py-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top, 12px))' }}>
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
            {/* 空白占位，按鈕移至 HiborStatusBar 下方 */}
          </div>
        </div>

        <HiborStatusBar />
      </header>

      {/* ── Action Bar：重設/儲存/載入 ── 在 header 下方，避免被手機狀態欄遮擋 */}
      <div className="bg-[oklch(0.28_0.07_255)] flex items-center justify-end gap-1 px-4 py-2">
        <button
          type="button"
          onClick={resetForm}
          className="text-xs text-[oklch(0.70_0.04_255)] hover:text-[oklch(0.78_0.12_85)] px-3 py-1.5 rounded transition-colors"
        >
          重設
        </button>
        <span className="text-[oklch(0.40_0.06_255)] text-xs">|</span>
        <button
          type="button"
          onClick={() => {
            const data = currentPlanData();
            if (currentPlanId) {
              updatePlan(currentPlanId, data);
              toast.success("方案已更新！");
            } else {
              const saved = savePlan(data);
              setCurrentPlanId(saved.id);
              toast.success("方案已儲存！");
            }
          }}
          className="text-xs text-[oklch(0.70_0.04_255)] hover:text-[oklch(0.78_0.12_85)] px-3 py-1.5 rounded transition-colors"
        >
          {currentPlanId ? "更新" : "儲存"}
        </button>
        <span className="text-[oklch(0.40_0.06_255)] text-xs">|</span>
        <Drawer>
          <DrawerTrigger asChild>
            <button
              type="button"
              className="text-xs text-[oklch(0.70_0.04_255)] hover:text-[oklch(0.78_0.12_85)] px-3 py-1.5 rounded transition-colors"
            >
              載入{plans.length > 0 && (
                <span className="ml-1 inline-flex items-center justify-center w-3.5 h-3.5 bg-[oklch(0.78_0.12_85)] text-[oklch(0.15_0.05_255)] rounded-full text-[8px] font-bold">
                  {plans.length}
                </span>
              )}
            </button>
          </DrawerTrigger>
          <DrawerContent className="max-h-[70vh]">
            <DrawerHeader>
              <DrawerTitle style={{ fontFamily: "'Playfair Display', serif" }}>已儲存方案</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pb-6 space-y-2">
              {plans.length === 0 ? (
                <p className="text-sm text-[oklch(0.55_0.03_255)] text-center py-8">尚未儲存任何方案</p>
              ) : (
                plans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      plan.id === currentPlanId
                        ? "border-[oklch(0.78_0.12_85)] bg-[oklch(0.97_0.015_85)]"
                        : "border-[oklch(0.88_0.01_80)] bg-white hover:border-[oklch(0.78_0.12_85)]/50"
                    }`}
                  >
                    <button
                      type="button"
                      className="flex-1 text-left"
                      onClick={() => { loadPlan(plan); toast.success(`已載入「${plan.name}」`); }}
                    >
                      <p className="font-semibold text-sm text-[oklch(0.22_0.07_255)]">{plan.name}</p>
                      <p className="text-xs text-[oklch(0.55_0.03_255)] mt-0.5">
                        {new Date(plan.savedAt).toLocaleString("zh-HK", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => { deletePlan(plan.id); if (plan.id === currentPlanId) setCurrentPlanId(null); toast.success("已刪除方案"); }}
                      className="w-7 h-7 rounded flex items-center justify-center text-[oklch(0.60_0.03_255)] hover:text-[oklch(0.55_0.20_25)] hover:bg-[oklch(0.97_0.005_25)] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {/* ── Main Content ── */}
      <div className="flex-1 lg:flex lg:overflow-hidden">
        {/* ── Input Panel ── */}
        <div className="lg:w-[460px] lg:overflow-y-auto lg:border-r lg:border-[oklch(0.88_0.01_80)] lg:shrink-0">
          <div className="p-4 space-y-5">

            {/* Section 0: Plan Info */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-[oklch(0.50_0.03_255)]">客戶名（可空）</Label>
                    <Input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="陳大文"
                      className="h-9 text-sm bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-[oklch(0.50_0.03_255)]">保險公司</Label>
                    <Input
                      type="text"
                      value={insurerName}
                      onChange={(e) => setInsurerName(e.target.value)}
                      placeholder="中銀人壽"
                      className="h-9 text-sm bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-[oklch(0.50_0.03_255)]">銀行</Label>
                    <Input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="中銀"
                      className="h-9 text-sm bg-white border-[oklch(0.88_0.01_80)] focus:border-[oklch(0.78_0.12_85)]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-[oklch(0.22_0.07_255)]" style={{ fontFamily: "'Playfair Display', serif" }}>
                      方案名稱
                    </Label>
                    <button
                      type="button"
                      onClick={autoGeneratePlanName}
                      className="text-xs text-[oklch(0.78_0.12_85)] hover:text-[oklch(0.68_0.12_85)] px-2 py-0.5 rounded border border-[oklch(0.78_0.12_85)]/40 hover:border-[oklch(0.78_0.12_85)] transition-colors"
                    >
                      自動生成
                    </button>
                  </div>
                  <Input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="例：陳大文 中銀人壽 中銀 HK$1,803,750 細P−2.3%"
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
                    label="貸款手續費"
                    tooltip="銀行貸款手續費，以貸款額百分比計算，例如輸入 1 表示貸款額的 1%"
                    value={loanFees}
                    onChange={setLoanFees}
                    placeholder="0"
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
                  icon={<ChevronDown className="w-4 h-4" />}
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
                  <SaveImageButton result={result} planName={planName} hiborDate={hiborDate} />
                  {result && (
                    <SensitivityAnalysis
                      baseInput={{
                        policyAmount: parseFloat(policyAmount) || 0,
                        policyCurrency,
                        firstDaySurrenderValue: parseFloat(surrenderValue) || 0,
                        surrenderCurrency,
                        loanToValuePct: parseFloat(loanToValue) || 0,
                        loanFeesPct: parseFloat(loanFees) || 0,
                        premiumDiscountPct: parseFloat(premiumDiscount) || 0,
                        rateType,
                        rateDirection,
                        rateSpreadPct: parseFloat(rateSpread) || 0,
                        hiborRate: rates?.oneMonth ?? undefined,
                        cashValues: cashValues.map((v) => v.trim() === "" ? null : parseFloat(v) || null),
                        cashValueCurrency,
                      }}
                      baseRatePct={result.annualRatePct}
                      planName={planName}
                    />
                  )}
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
