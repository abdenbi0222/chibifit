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

interface UseDailyLimitResult {
  hasUsedFree: boolean;
  recordUsage: () => Promise<void>;
  isLoaded: boolean;
}

export function useDailyLimit(): UseDailyLimitResult {
  const [count, setCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled) return;
        if (!raw) {
          setCount(0);
          setIsLoaded(true);
          return;
        }
        try {
          const usage: DailyUsage = JSON.parse(raw);
          const today = todayString();
          if (usage.date === today) {
            setCount(usage.count);
          } else {
            setCount(0);
          }
        } catch {
          setCount(0);
        }
        setIsLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCount(0);
          setIsLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const recordUsage = useCallback(async () => {
    const today = todayString();
    const newCount = count + 1;
    setCount(newCount);
    try {
      const usage: DailyUsage = { date: today, count: newCount };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
    } catch {
      // silently ignore storage errors — the in-memory count still works
    }
  }, [count]);

  return {
    hasUsedFree: count >= 1,
    recordUsage,
    isLoaded,
  };
}
