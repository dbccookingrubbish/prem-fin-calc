/**
 * useHibor — 自動從 HKMA 公開 API 抓取最新 HIBOR 利率
 * API: https://api.hkma.gov.hk/public/market-data-and-statistics/monthly-statistical-bulletin/er-ir/hk-interbank-ir-daily
 * segment=hibor.fixing 提供最新的 HIBOR fixing 數據
 */

import { useEffect, useState } from "react";

export interface HiborRates {
  date: string;
  overnight: number | null;
  oneWeek: number | null;
  oneMonth: number | null;
  threeMonth: number | null;
  sixMonth: number | null;
  twelveMonth: number | null;
}

interface HiborState {
  rates: HiborRates | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

const HKMA_API_URL =
  "https://api.hkma.gov.hk/public/market-data-and-statistics/monthly-statistical-bulletin/er-ir/hk-interbank-ir-daily";

// Cache to avoid repeated API calls within the same session
let cachedRates: HiborRates | null = null;
let cacheTime: number | null = null;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

export function useHibor(): HiborState {
  const [state, setState] = useState<HiborState>({
    rates: cachedRates,
    loading: cachedRates === null,
    error: null,
    lastUpdated: cacheTime ? new Date(cacheTime) : null,
  });

  useEffect(() => {
    const now = Date.now();
    if (cachedRates && cacheTime && now - cacheTime < CACHE_DURATION_MS) {
      setState({
        rates: cachedRates,
        loading: false,
        error: null,
        lastUpdated: new Date(cacheTime),
      });
      return;
    }

    const fetchHibor = async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const res = await fetch(
          `${HKMA_API_URL}?segment=hibor.fixing&offset=0&limit=5`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();

        if (!json.header?.success) {
          throw new Error(json.header?.err_msg || "API error");
        }

        const records = json.result?.records;
        if (!records || records.length === 0) {
          throw new Error("No HIBOR data returned");
        }

        // The API returns oldest first; find the most recent record
        // Sort by date descending to get the latest
        const sorted = [...records].sort(
          (a: { end_of_day: string }, b: { end_of_day: string }) =>
            b.end_of_day.localeCompare(a.end_of_day)
        );
        const latest = sorted[0];

        const rates: HiborRates = {
          date: latest.end_of_day,
          overnight: latest.ir_overnight ?? null,
          oneWeek: latest.ir_1w ?? null,
          oneMonth: latest.ir_1m ?? null,
          threeMonth: latest.ir_3m ?? null,
          sixMonth: latest.ir_6m ?? null,
          twelveMonth: latest.ir_12m ?? null,
        };

        cachedRates = rates;
        cacheTime = Date.now();

        setState({
          rates,
          loading: false,
          error: null,
          lastUpdated: new Date(cacheTime),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setState((prev) => ({
          ...prev,
          loading: false,
          error: `無法取得 HIBOR 數據：${msg}`,
        }));
      }
    };

    fetchHibor();
  }, []);

  return state;
}
