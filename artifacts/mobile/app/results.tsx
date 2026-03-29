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
import { saveOutfitAnalysis } from "@/hooks/useOutfitHistory";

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

function ScoreRing({ score }: { score: number }) {
  const color = getScoreColor(score);
  const emoji = getScoreEmoji(score);
  return (
    <View style={[vStyles.scoreRingOuter, { borderColor: color, shadowColor: color }]}>
      <View style={vStyles.scoreRingInner}>
        <Text style={vStyles.scoreEmoji}>{emoji}</Text>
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
    if (score > 0 && label) {
      saveOutfitAnalysis({
        imageUri,
        score,
        label,
        summary,
        tips,
      }).catch(() => {});
    }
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
        <Text style={tStyles.headerTitle}>fit check ✨</Text>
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
            <Text style={vStyles.tipsHeaderEmoji}>🌸</Text>
            <Text style={tStyles.tipsSectionTitle}>Style Tips</Text>
            <Text style={vStyles.tipsHeaderEmoji}>🌸</Text>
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
          <Ionicons name="camera-outline" size={20} color="#fff" />
          <Text style={tStyles.tryAnotherText}>Try Another Outfit 🎀</Text>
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
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 3,
    borderColor: Colors.border,
  },
  scoreSection: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    shadowColor: Colors.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  scoreEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  scoreRingOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 8,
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
    justifyContent: "center",
  },
  tipsHeaderEmoji: {
    fontSize: 16,
  },
  tipCard: {
    backgroundColor: Colors.surface,
    borderRadius: 4,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    shadowColor: Colors.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  tipNumberBadge: {
    width: 26,
    height: 26,
    borderRadius: 0,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
    borderWidth: 2,
    borderColor: Colors.accentDark,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: Colors.border,
    backgroundColor: Colors.dark,
  },
  tryAnotherButton: {
    backgroundColor: Colors.accent,
    borderRadius: 4,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: Colors.accentDark,
    shadowColor: Colors.accentDark,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
});

const tStyles = StyleSheet.create({
  headerTitle: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    lineHeight: 20,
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
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  summary: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  tipsSectionTitle: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    lineHeight: 20,
  },
  tipNumber: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  tryAnotherText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
});
