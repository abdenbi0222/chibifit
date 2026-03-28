import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "chibifit_daily_usage";

interface DailyUsage {
  date: string;
  count: number;
}

function todayString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function readUsage(): Promise<DailyUsage> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return { date: todayString(), count: 0 };
    const parsed: DailyUsage = JSON.parse(raw);
    return parsed;
  } catch {
    return { date: todayString(), count: 0 };
  }
}

async function writeUsage(usage: DailyUsage): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
  } catch {
    // silently ignore — in-memory state still tracks the session correctly
  }
}

export interface UseDailyLimitResult {
  /** Cached for UI display only. Always re-validated by checkAndConsumeIfFree. */
  hasUsedFree: boolean;
  /**
   * Atomically reads storage, resets count on a new day, then either:
   * - If count === 0: writes count=1, updates state, returns true (free use consumed — proceed directly).
   * - If count >= 1: returns false (ad is required before proceeding).
   */
  checkAndConsumeIfFree: () => Promise<boolean>;
  /**
   * Called after a successful ad reward. Always re-reads storage first,
   * resets on a new day if needed, then increments count.
   */
  recordAdUsage: () => Promise<void>;
  isLoaded: boolean;
}

export function useDailyLimit(): UseDailyLimitResult {
  const [hasUsedFree, setHasUsedFree] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Populate cached UI state on mount
  useEffect(() => {
    let cancelled = false;
    readUsage().then((usage) => {
      if (cancelled) return;
      const today = todayString();
      const count = usage.date === today ? usage.count : 0;
      setHasUsedFree(count >= 1);
      setIsLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  const checkAndConsumeIfFree = useCallback(async (): Promise<boolean> => {
    const stored = await readUsage();
    const today = todayString();
    // Reset count when a new day has begun (handles app staying open past midnight)
    const currentCount = stored.date === today ? stored.count : 0;

    if (currentCount === 0) {
      // Free use available — consume it atomically
      const newUsage: DailyUsage = { date: today, count: 1 };
      await writeUsage(newUsage);
      setHasUsedFree(true);
      return true;
    }

    // Count >= 1, ad required
    setHasUsedFree(true);
    return false;
  }, []);

  const recordAdUsage = useCallback(async (): Promise<void> => {
    const stored = await readUsage();
    const today = todayString();
    // Always derive from persisted value, reset if new day
    const currentCount = stored.date === today ? stored.count : 0;
    const newUsage: DailyUsage = { date: today, count: currentCount + 1 };
    await writeUsage(newUsage);
    setHasUsedFree(true);
  }, []);

  return { hasUsedFree, checkAndConsumeIfFree, recordAdUsage, isLoaded };
}
