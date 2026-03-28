import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import {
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

function getScoreColor(score: number): string {
  if (score >= 9) return Colors.scoreColors.great;
  if (score >= 7) return Colors.scoreColors.good;
  if (score >= 5) return Colors.scoreColors.okay;
  if (score >= 3) return Colors.scoreColors.needsWork;
  return Colors.scoreColors.poor;
}

function ScoreRing({ score }: { score: number }) {
  const color = getScoreColor(score);
  return (
    <View style={[styles.scoreRingOuter, { borderColor: color }]}>
      <View style={styles.scoreRingInner}>
        <Text style={[styles.scoreNumber, { color }]}>{score.toFixed(1)}</Text>
        <Text style={styles.scoreOutOf}>/ 10</Text>
      </View>
    </View>
  );
}

export default function ResultsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    score: string;
    label: string;
    summary: string;
    tips: string;
    imageUri: string;
  }>();

  const score = parseFloat(params.score ?? "0");
  const label = params.label ?? "";
  const summary = params.summary ?? "";
  const tips: string[] = params.tips ? JSON.parse(params.tips) : [];
  const imageUri = params.imageUri ?? "";

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleTryAnother = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace("/");
  };

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          testID="back-to-home"
          onPress={handleTryAnother}
          style={({ pressed }) => [
            styles.backButton,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Your Analysis</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.outfitThumbnail}
            resizeMode="cover"
          />
        ) : null}

        <View style={styles.scoreSection}>
          <ScoreRing score={score} />
          <Text style={[styles.label, { color: getScoreColor(score) }]}>
            {label}
          </Text>
          <Text style={styles.summary}>{summary}</Text>
        </View>

        <View style={styles.tipsSection}>
          <View style={styles.tipsSectionHeader}>
            <Ionicons name="sparkles" size={16} color={Colors.accent} />
            <Text style={styles.tipsSectionTitle}>Style Tips</Text>
          </View>

          {tips.map((tip, index) => (
            <View key={index} style={styles.tipCard} testID={`tip-${index}`}>
              <View style={styles.tipNumberBadge}>
                <Text style={styles.tipNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomPad + 8 }]}>
        <Pressable
          testID="try-another-button"
          style={({ pressed }) => [
            styles.tryAnotherButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleTryAnother}
        >
          <Ionicons name="camera-outline" size={20} color={Colors.dark} />
          <Text style={styles.tryAnotherText}>Try Another Outfit</Text>
        </Pressable>
      </View>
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
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 24,
  },
  outfitThumbnail: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  scoreSection: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  scoreRingOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
  },
  scoreRingInner: {
    alignItems: "center",
    flexDirection: "row",
    alignContent: "baseline",
  },
  scoreNumber: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  scoreOutOf: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 12,
    marginLeft: 2,
  },
  label: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  summary: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  tipsSection: {
    gap: 10,
  },
  tipsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  tipsSectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
    letterSpacing: 0.5,
  },
  tipCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tipNumberBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  tipNumber: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: Colors.dark,
  },
  tipText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tryAnotherButton: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  tryAnotherText: {
    color: Colors.dark,
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
});
