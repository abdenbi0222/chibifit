import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "chibifit_history";
const MAX_ENTRIES = 50;

export interface OutfitHistoryEntry {
  id: string;
  date: string;
  imageUri: string;
  score: number;
  label: string;
  summary: string;
  tips: string[];
}

async function loadEntries(): Promise<OutfitHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as OutfitHistoryEntry[];
  } catch {
    return [];
  }
}

async function persistEntries(entries: OutfitHistoryEntry[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export async function saveOutfitAnalysis(
  entry: Omit<OutfitHistoryEntry, "id" | "date">
): Promise<void> {
  const entries = await loadEntries();
  const newEntry: OutfitHistoryEntry = {
    id: Date.now().toString(),
    date: new Date().toISOString(),
    ...entry,
  };
  const updated = [newEntry, ...entries].slice(0, MAX_ENTRIES);
  await persistEntries(updated);
}

export async function deleteOutfitAnalysis(id: string): Promise<void> {
  const entries = await loadEntries();
  await persistEntries(entries.filter((e) => e.id !== id));
}

export async function clearAllHistory(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export function useOutfitHistory() {
  const [entries, setEntries] = useState<OutfitHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    const data = await loadEntries();
    setEntries(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(
    async (id: string) => {
      await deleteOutfitAnalysis(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    },
    []
  );

  const clearAll = useCallback(async () => {
    await clearAllHistory();
    setEntries([]);
  }, []);

  return { entries, isLoading, refresh, remove, clearAll };
}
