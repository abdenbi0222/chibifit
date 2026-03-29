import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { type OutfitHistoryEntry, useOutfitHistory } from "@/hooks/useOutfitHistory";

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getScoreColor(score: number): string {
  if (score >= 9) return Colors.scoreColors.great;
  if (score >= 7) return Colors.scoreColors.good;
  if (score >= 5) return Colors.scoreColors.okay;
  if (score >= 3) return Colors.scoreColors.needsWork;
  return Colors.scoreColors.poor;
}

function getScoreEmoji(score: number): string {
  if (score >= 9) return "💖";
  if (score >= 7) return "💕";
  if (score >= 5) return "🌸";
  if (score >= 3) return "💫";
  return "🎀";
}

interface HistoryCardProps {
  entry: OutfitHistoryEntry;
  onPress: () => void;
  onDelete: () => void;
}

function HistoryCard({ entry, onPress, onDelete }: HistoryCardProps) {
  const [imageError, setImageError] = useState(false);
  const scoreColor = getScoreColor(entry.score);
  const scoreEmoji = getScoreEmoji(entry.score);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.cardThumbnailWrapper}>
        {entry.imageUri && !imageError ? (
          <Image
            source={{ uri: entry.imageUri }}
            style={styles.cardThumbnail}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <View style={[styles.cardThumbnail, styles.cardThumbnailPlaceholder]}>
            <Text style={styles.cardThumbnailEmoji}>👗</Text>
          </View>
        )}
        <View style={[styles.scoreBadge, { backgroundColor: scoreColor }]}>
          <Text style={styles.scoreBadgeText}>
            {scoreEmoji} {entry.score.toFixed(1)}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={[styles.cardLabel, { color: scoreColor }]} numberOfLines={1}>
          {entry.label}
        </Text>
        <Text style={styles.cardSummary} numberOfLines={2}>
          {entry.summary}
        </Text>
        <Text style={styles.cardDate}>{formatDate(entry.date)}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.deleteButton,
          pressed && { opacity: 0.5 },
        ]}
        onPress={onDelete}
        hitSlop={8}
      >
        <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
      </Pressable>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { entries, isLoading, remove, clearAll } = useOutfitHistory();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleViewEntry = useCallback(
    (entry: OutfitHistoryEntry) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: "/results",
        params: {
          score: String(entry.score),
          label: entry.label,
          summary: entry.summary,
          tips: JSON.stringify(entry.tips),
          imageUri: entry.imageUri,
        },
      });
    },
    [router]
  );

  const handleDelete = useCallback(
    (id: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(
        "Delete Entry",
        "Remove this outfit from your history?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => remove(id),
          },
        ]
      );
    },
    [remove]
  );

  const handleClearAll = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Clear History",
      "This will permanently delete all your outfit history. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => clearAll(),
        },
      ]
    );
  }, [clearAll]);

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>My Looks 🎀</Text>
        {entries.length > 0 ? (
          <Pressable
            onPress={handleClearAll}
            style={({ pressed }) => [
              styles.clearButton,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="trash-outline" size={20} color={Colors.textMuted} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {isLoading ? (
        <View style={styles.centerContent}>
          <Text style={styles.loadingText}>Loading your looks...</Text>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyEmoji}>🌸</Text>
          <Text style={styles.emptyTitle}>No looks yet!</Text>
          <Text style={styles.emptySubtitle}>
            Your outfit analyses will appear here after your first fit check.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.startButton,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => router.back()}
          >
            <Text style={styles.startButtonText}>Start Your First Check 🎀</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.countLabel}>
            {entries.length} {entries.length === 1 ? "look" : "looks"} saved
          </Text>
          {entries.map((entry) => (
            <HistoryCard
              key={entry.id}
              entry={entry}
              onPress={() => handleViewEntry(entry)}
              onDelete={() => handleDelete(entry.id)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    letterSpacing: 1,
  },
  clearButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 22,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
  },
  startButton: {
    backgroundColor: Colors.accent,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderWidth: 3,
    borderColor: Colors.accentDark,
    shadowColor: Colors.accentDark,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  startButtonText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  list: {
    flex: 1,
    paddingHorizontal: 20,
  },
  countLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 16,
    marginBottom: 12,
    textAlign: "center",
  },
  card: {
    flexDirection: "row",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.border,
    marginBottom: 12,
    overflow: "hidden",
    alignItems: "center",
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  cardThumbnailWrapper: {
    position: "relative",
  },
  cardThumbnail: {
    width: 80,
    height: 96,
  },
  cardThumbnailPlaceholder: {
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cardThumbnailEmoji: {
    fontSize: 32,
  },
  scoreBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  scoreBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  cardLabel: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  cardSummary: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  cardDate: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 2,
  },
  deleteButton: {
    width: 44,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
  },
});
