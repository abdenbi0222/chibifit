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
    <View style={[vStyles.scoreRingOuter, { borderColor: color }]}>
      <View style={vStyles.scoreRingInner}>
        <Text style={[tStyles.scoreNumber, { color }]}>{score.toFixed(1)}</Text>
        <Text style={tStyles.scoreOutOf}>/ 10</Text>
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
  let tips: string[] = [];
  try {
    tips = params.tips ? JSON.parse(params.tips) : [];
    if (!Array.isArray(tips)) tips = [];
  } catch {
    tips = [];
  }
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
    <View style={[vStyles.container, { paddingBottom: bottomPad }]}>
      <View style={[vStyles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          testID="back-to-home"
          onPress={handleTryAnother}
          style={({ pressed }) => [
            vStyles.backButton,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Text style={tStyles.headerTitle}>Your Analysis</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={vStyles.scrollView}
        contentContainerStyle={vStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={vStyles.outfitThumbnail}
            resizeMode="cover"
          />
        ) : null}

        <View style={vStyles.scoreSection}>
          <ScoreRing score={score} />
          <Text style={[tStyles.label, { color: getScoreColor(score) }]}>
            {label}
          </Text>
          <Text style={tStyles.summary}>{summary}</Text>
        </View>

        <View style={vStyles.tipsSection}>
          <View style={vStyles.tipsSectionHeader}>
            <Ionicons name="sparkles" size={16} color={Colors.accent} />
            <Text style={tStyles.tipsSectionTitle}>Style Tips</Text>
          </View>

          {tips.length === 0 ? (
            <Text style={tStyles.tipText}>No tips available for this outfit.</Text>
          ) : (
            tips.map((tip, index) => (
              <View key={index} style={vStyles.tipCard} testID={`tip-${index}`}>
                <View style={vStyles.tipNumberBadge}>
                  <Text style={tStyles.tipNumber}>{index + 1}</Text>
                </View>
                <Text style={tStyles.tipText}>{tip}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={[vStyles.footer, { paddingBottom: bottomPad + 8 }]}>
        <Pressable
          testID="try-another-button"
          style={({ pressed }) => [
            vStyles.tryAnotherButton,
            pressed && vStyles.buttonPressed,
          ]}
          onPress={handleTryAnother}
        >
          <Ionicons name="camera-outline" size={20} color={Colors.dark} />
          <Text style={tStyles.tryAnotherText}>Try Another Outfit</Text>
        </Pressable>
      </View>
    </View>
  );
}

const vStyles = StyleSheet.create({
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
    gap: 2,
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
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
});

const tStyles = StyleSheet.create({
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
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
  tipsSectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
    letterSpacing: 0.5,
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
  tryAnotherText: {
    color: Colors.dark,
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
