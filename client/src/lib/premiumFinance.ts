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
 * IRR 計算（以客人角度）：
 * - 現金流：第0年 = -首期金額（投入），第1~N年 = -每年利息（持續支出），
 *   第N年退保時額外加回 退保淨值（即現金價值 - 貸款額）
 * - 用 Newton-Raphson 法求解 NPV=0 時的折現率
 *
 * Simple Interest Rate：
 * - 退保淨值 / 首期金額 / 年數 × 100%
 * - 即每年平均回報率（未考慮時間價值）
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
  /** 貸款手續費（%，例如 1 表示銀行貸款額的 1%） */
  loanFeesPct: number;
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
  /** 退保價值（HKD）= 現金價值 - 貸款額 */
  surrenderValueHKD: number | null;
  /** 截至當年已付利息總額（HKD） */
  totalInterestPaidHKD: number;
  /** 退保淨值（HKD）= 現金價值 - 貸款額 - 已付利息 */
  netSurrenderValueHKD: number | null;
  /** 退保淨值是否為正（回本） */
  isProfit: boolean | null;
  /** 利潤（HKD）= 退保淨值 - 首期金額（負數返回 null） */
  profitHKD: number | null;
  /**
   * IRR（%）：以首期金額為投入，每年付利息，第N年退保收回（現金價值-貸款額）
   * 若無法計算則為 null
   */
  irr: number | null;
  /**
   * Simple Interest Rate（%）：退保淨值 / 首期金額 / 年數 × 100
   * 即每年平均簡單回報率
   */
  simpleInterestRate: number | null;
}

export interface PremiumFinanceResult {
  /** 實際保費（HKD） */
  actualPremiumHKD: number;
  /** 銀行貸款額（HKD） */
  loanAmountHKD: number;
  /** 貸款手續費（HKD）= 貸款額 × 手續費% */
  loanFeesHKD: number;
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
 * 格式化港幣金額（加千位分隔符）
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
 * 計算 NPV（淨現值）
 * cashFlows[0] = 第0年現金流（通常為負，即投入）
 * cashFlows[1..N] = 第1~N年現金流
 * rate = 折現率（小數，例如 0.05 = 5%）
 */
function npv(cashFlows: number[], rate: number): number {
  return cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);
}

/**
 * 計算 IRR（內部回報率）使用 Newton-Raphson 迭代法
 *
 * 現金流定義（客人角度，按月計算）：
 * - 第 0 期：付首期（負）
 * - 第 1 至 N×12 期：每月月頭付利息（負）
 * - 第 N×12 期額外加回：退保收回 = 現金價值 − 貸款額（還清本金）
 *
 * 輸出年化 IRR = (1 + 月利率)^12 − 1
 */
export function calculateIRR(
  downPaymentHKD: number,
  monthlyInterestHKD: number,
  cashValueHKD: number,
  loanAmountHKD: number,
  years: number
): number | null {
  if (downPaymentHKD <= 0 || years <= 0) return null;

  const totalMonths = years * 12;

  // 退保時收回：現金價值 − 貸款額
  const surrenderProceeds = cashValueHKD - loanAmountHKD;

  // 構建月度現金流（月頭付息， Annuity Due）
  //
  // 時間軸：
  //   t=0 : 付首期 + 第1個月利息（同一天）
  //   t=1 : 第2個月利息
  //   t=2 : 第3個月利息
  //   ...
  //   t=totalMonths-1 : 最後一個月利息 + 退保收回（現金價值−貸款額）
  //
  // 整個數組共 totalMonths 個元素（t=0..totalMonths-1）
  const cashFlows: number[] = new Array(totalMonths).fill(0);
  // t=0: 首期 + 第1個月利息
  cashFlows[0] = -downPaymentHKD - monthlyInterestHKD;
  // t=1..totalMonths-2: 兩至倒數第二個月的利息
  for (let t = 1; t <= totalMonths - 2; t++) {
    cashFlows[t] = -monthlyInterestHKD;
  }
  // t=totalMonths-1: 最後一個月利息 + 退保收回
  cashFlows[totalMonths - 1] = -monthlyInterestHKD + surrenderProceeds;

  // 檢查是否有正負現金流（否則 IRR 無解）
  const hasPositive = cashFlows.some((cf) => cf > 0);
  const hasNegative = cashFlows.some((cf) => cf < 0);
  if (!hasPositive || !hasNegative) return null;

  // Newton-Raphson 迭代（求月利率）
  let r = 0.005; // 初始猜測 0.5%/月
  const MAX_ITER = 300;
  const TOLERANCE = 1e-10;

  for (let i = 0; i < MAX_ITER; i++) {
    const n = npv(cashFlows, r);
    const dn = cashFlows.reduce(
      (acc, cf, t) => acc - (t * cf) / Math.pow(1 + r, t + 1),
      0
    );
    if (Math.abs(dn) < 1e-14) break;
    const newR = r - n / dn;
    if (Math.abs(newR - r) < TOLERANCE) {
      r = newR;
      break;
    }
    r = newR;
    if (r < -0.9999) r = -0.9999;
    if (r > 10) r = 10; // 月利率上限 1000%
  }

  // 驗證收斂
  const finalNpv = npv(cashFlows, r);
  if (Math.abs(finalNpv) > downPaymentHKD * 0.01) return null;

  // 年化 IRR = 月利率 × 12（簡單年化，即名義年利率 APR）
  const annualIRR = r * 12 * 100;
  return annualIRR;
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
    loanFeesPct,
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

  // 5b. 貸款手續費
  const loanFeesHKD = loanAmountHKD * ((loanFeesPct || 0) / 100);

  // 6. 首期金額
  const downPaymentHKD = actualPremiumHKD - loanAmountHKD;

  // 7. 利息計算
  const annualInterestHKD = loanAmountHKD * (annualRatePct / 100);
  const monthlyInterestHKD = annualInterestHKD / 12;

  // 8. 各年退保分析（含 IRR 及 Simple Interest Rate）
  const yearlyResults: YearlyResult[] = cashValues.map((cv, idx) => {
    const year = idx + 1;
    const totalInterestPaidHKD = annualInterestHKD * year;

    if (cv == null || cv === 0) {
      return {
        year,
        cashValueHKD: null,
        surrenderValueHKD: null,
        totalInterestPaidHKD,
        netSurrenderValueHKD: null,
        isProfit: null,
        profitHKD: null,
        irr: null,
        simpleInterestRate: null,
      };
    }

    const cashValueHKD = toHKD(cv, cashValueCurrency);
    // 退保價值 = 現金價值 - 貸款額
    const surrenderValueHKD = cashValueHKD - loanAmountHKD;
    // 退保淨值 = 現金價值 - 貸款額 - 已付利息 - 貸款手續費
    const netSurrenderValueHKD =
      cashValueHKD - loanAmountHKD - totalInterestPaidHKD - loanFeesHKD;
    const isProfit = netSurrenderValueHKD >= 0;
    // 利潤 = 退保淨值 - 首期金額（負數返回 null）
    const rawProfit = netSurrenderValueHKD - downPaymentHKD;
    const profitHKD = rawProfit > 0 ? rawProfit : null;

    // IRR：按月計算，每月月頭付利息，最後輸出年化 IRR
    let irr: number | null = null;
    if (downPaymentHKD > 0) {
      irr = calculateIRR(
        downPaymentHKD,
        monthlyInterestHKD,
        cashValueHKD,
        loanAmountHKD,
        year
      );
    }

    // Simple Interest Rate = (退保淨值 - 首期) / 首期 × 100%
    // 即客人以首期為本金，退保時的總回報率（未考慮時間價值）
    // 只有正數才有意義，負數返回 null（不顯示）
    let simpleInterestRate: number | null = null;
    if (downPaymentHKD > 0) {
      const raw = ((netSurrenderValueHKD - downPaymentHKD) / downPaymentHKD) * 100;
      simpleInterestRate = raw > 0 ? raw : null;
    }

    return {
      year,
      cashValueHKD,
      surrenderValueHKD,
      totalInterestPaidHKD,
      netSurrenderValueHKD,
      isProfit,
      profitHKD,
      irr,
      simpleInterestRate,
    };
  });

  return {
    actualPremiumHKD,
    loanAmountHKD,
    loanFeesHKD,
    downPaymentHKD,
    annualRatePct,
    monthlyInterestHKD,
    annualInterestHKD,
    yearlyResults,
    baseRatePct: baseRate,
  };
}
