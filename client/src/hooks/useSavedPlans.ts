/**
 * useSavedPlans.ts
 * 使用 localStorage 儲存及載入保費融資方案
 */

import { useState, useCallback } from "react";

export interface SavedPlan {
  id: string;
  name: string;
  savedAt: number; // timestamp
  data: PlanData;
}

export interface PlanData {
  planName: string;
  policyAmount: string;
  policyCurrency: string;
  surrenderValue: string;
  surrenderCurrency: string;
  loanToValue: string;
  premiumDiscount: string;
  rateType: string;
  rateDirection: string;
  rateSpread: string;
  cashValues: string[];
  cashValueCurrency: string;
}

const STORAGE_KEY = "pf_saved_plans";

function loadFromStorage(): SavedPlan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SavedPlan[];
  } catch {
    return [];
  }
}

function saveToStorage(plans: SavedPlan[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // storage full or unavailable
  }
}

export function useSavedPlans() {
  const [plans, setPlans] = useState<SavedPlan[]>(() => loadFromStorage());

  const savePlan = useCallback((data: PlanData): SavedPlan => {
    const plan: SavedPlan = {
      id: `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: data.planName || `方案 ${new Date().toLocaleDateString("zh-HK")}`,
      savedAt: Date.now(),
      data,
    };
    setPlans((prev) => {
      const next = [plan, ...prev];
      saveToStorage(next);
      return next;
    });
    return plan;
  }, []);

  const updatePlan = useCallback((id: string, data: PlanData) => {
    setPlans((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? { ...p, name: data.planName || p.name, savedAt: Date.now(), data }
          : p
      );
      saveToStorage(next);
      return next;
    });
  }, []);

  const deletePlan = useCallback((id: string) => {
    setPlans((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveToStorage(next);
      return next;
    });
  }, []);

  return { plans, savePlan, updatePlan, deletePlan };
}
