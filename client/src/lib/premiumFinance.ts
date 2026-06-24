/**
 * Premium Finance Calculator — Core Calculation Logic
 *
 * 保費融資計算邏輯：
 * 1. 實際保費 = 保單金額 × (1 - 保費折扣%)
 * 2. 銀行貸款額 = 首日保證退保價值 × 銀行貸款率%
 * 3. 首期金額 = 實際保費 - 銀行貸款額
 * 4. 每月利息 = 銀行貸款額 × 年利率 / 12
 * 5. 每年利息 = 銀行貸款額 × 年利率
 * 6. 各年退保淨值 = 當年現金價值（HKD）- 銀行貸款額 - 截至當年已付利息總額
 *
 * 利率計算：
 * - 大P（Prime）= 5.25%，細P = 5%
 * - H（HIBOR）= 自動抓取，通常用 1個月 HIBOR
 * - 最終利率 = 基準利率 ± 調整幅度
 */

export const USD_TO_HKD = 7.8;

export type Currency = "HKD" | "USD";
export type RateType = "big_p" | "small_p" | "hibor";
export type RateDirection = "plus" | "minus";

export const BASE_RATES: Record<RateType, number | null> = {
  big_p: 5.25,
  small_p: 5.0,
  hibor: null, // fetched dynamically
};

export interface PremiumFinanceInput {
  /** 保單金額（原始貨幣） */
  policyAmount: number;
  /** 保單貨幣 */
  policyCurrency: Currency;
  /** 首日保證退保價值（原始貨幣） */
  firstDaySurrenderValue: number;
  /** 首日保證退保價值貨幣 */
  surrenderCurrency: Currency;
  /** 銀行貸款率（%，例如 80 表示 80%） */
  loanToValuePct: number;
  /** 保費折扣（%，例如 5 表示 95 折，即扣減 5%） */
  premiumDiscountPct: number;
  /** 利率基準 */
  rateType: RateType;
  /** 利率調整方向 */
  rateDirection: RateDirection;
  /** 利率調整幅度（%，例如 1.5） */
  rateSpreadPct: number;
  /** HIBOR 當前值（%），由外部傳入 */
  hiborRate?: number;
  /** 各年現金價值（原始貨幣），index 0 = 第1年，最多10年 */
  cashValues: (number | null)[];
  /** 現金價值貨幣 */
  cashValueCurrency: Currency;
}

export interface YearlyResult {
  year: number;
  /** 當年現金價值（HKD） */
  cashValueHKD: number | null;
  /** 截至當年已付利息總額（HKD） */
  totalInterestPaidHKD: number;
  /** 退保淨值（HKD）= 現金價值 - 貸款額 - 已付利息 */
  netSurrenderValueHKD: number | null;
  /** 退保淨值是否為正 */
  isProfit: boolean | null;
}

export interface PremiumFinanceResult {
  /** 實際保費（HKD） */
  actualPremiumHKD: number;
  /** 銀行貸款額（HKD） */
  loanAmountHKD: number;
  /** 首期金額（HKD）= 實際保費 - 貸款額 */
  downPaymentHKD: number;
  /** 年利率（%） */
  annualRatePct: number;
  /** 每月利息（HKD） */
  monthlyInterestHKD: number;
  /** 每年利息（HKD） */
  annualInterestHKD: number;
  /** 各年退保分析 */
  yearlyResults: YearlyResult[];
  /** 計算時使用的基準利率（%） */
  baseRatePct: number;
}

/**
 * 將金額轉換為港幣
 */
export function toHKD(amount: number, currency: Currency): number {
  if (currency === "USD") return amount * USD_TO_HKD;
  return amount;
}

/**
 * 格式化港幣金額（加千位分隔符，保留2位小數）
 */
export function formatHKD(amount: number): string {
  return new Intl.NumberFormat("zh-HK", {
    style: "currency",
    currency: "HKD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/**
 * 格式化百分比
 */
export function formatPct(pct: number, decimals = 2): string {
  return `${pct.toFixed(decimals)}%`;
}

/**
 * 核心計算函數
 */
export function calculate(
  input: PremiumFinanceInput
): PremiumFinanceResult | null {
  const {
    policyAmount,
    policyCurrency,
    firstDaySurrenderValue,
    surrenderCurrency,
    loanToValuePct,
    premiumDiscountPct,
    rateType,
    rateDirection,
    rateSpreadPct,
    hiborRate,
    cashValues,
    cashValueCurrency,
  } = input;

  // Validate required inputs
  if (!policyAmount || !firstDaySurrenderValue || !loanToValuePct) return null;

  // 1. 取得基準利率
  let baseRate: number;
  if (rateType === "hibor") {
    if (hiborRate == null || hiborRate <= 0) return null;
    baseRate = hiborRate;
  } else {
    baseRate = BASE_RATES[rateType] as number;
  }

  // 2. 計算最終年利率
  const annualRatePct =
    rateDirection === "minus"
      ? baseRate - rateSpreadPct
      : baseRate + rateSpreadPct;

  if (annualRatePct <= 0) return null;

  // 3. 換算為港幣
  const policyAmountHKD = toHKD(policyAmount, policyCurrency);
  const surrenderValueHKD = toHKD(firstDaySurrenderValue, surrenderCurrency);

  // 4. 實際保費（扣除折扣）
  const actualPremiumHKD = policyAmountHKD * (1 - premiumDiscountPct / 100);

  // 5. 銀行貸款額
  const loanAmountHKD = surrenderValueHKD * (loanToValuePct / 100);

  // 6. 首期金額
  const downPaymentHKD = actualPremiumHKD - loanAmountHKD;

  // 7. 利息計算
  const annualInterestHKD = loanAmountHKD * (annualRatePct / 100);
  const monthlyInterestHKD = annualInterestHKD / 12;

  // 8. 各年退保分析
  const yearlyResults: YearlyResult[] = cashValues.map((cv, idx) => {
    const year = idx + 1;
    const totalInterestPaidHKD = annualInterestHKD * year;

    if (cv == null || cv === 0) {
      return {
        year,
        cashValueHKD: null,
        totalInterestPaidHKD,
        netSurrenderValueHKD: null,
        isProfit: null,
      };
    }

    const cashValueHKD = toHKD(cv, cashValueCurrency);
    const netSurrenderValueHKD =
      cashValueHKD - loanAmountHKD - totalInterestPaidHKD;

    return {
      year,
      cashValueHKD,
      totalInterestPaidHKD,
      netSurrenderValueHKD,
      isProfit: netSurrenderValueHKD >= 0,
    };
  });

  return {
    actualPremiumHKD,
    loanAmountHKD,
    downPaymentHKD,
    annualRatePct,
    monthlyInterestHKD,
    annualInterestHKD,
    yearlyResults,
    baseRatePct: baseRate,
  };
}
