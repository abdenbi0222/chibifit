import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { setBaseUrl, analyzeOutfit, AnalyzeOutfitRequestMimeType } from "@workspace/api-client-react";

import { AdPromptModal } from "@/components/AdPromptModal";
import { ProUpgradeModal } from "@/components/ProUpgradeModal";
import Colors from "@/constants/colors";
import { useDailyLimit } from "@/hooks/useDailyLimit";
import { useRewardedAd } from "@/hooks/useRewardedAd";
import { useSubscription } from "@/lib/revenuecat";
import { useOutfitHistory } from "@/hooks/useOutfitHistory";

const rawDomain = process.env.EXPO_PUBLIC_DOMAIN;
const domain = rawDomain?.replace(/^https?:\/\//, "").replace(/\/$/, "");
if (!domain) {
  console.error("EXPO_PUBLIC_DOMAIN is not set — API calls will fail");
}
setBaseUrl(domain ? `https://${domain}` : "");

type AppState = "home" | "preview" | "analyzing";
type PendingAction = "camera" | "gallery" | null;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [state, setState] = useState<AppState>("home");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<AnalyzeOutfitRequestMimeType>(AnalyzeOutfitRequestMimeType["image/jpeg"]);
  const [adModalVisible, setAdModalVisible] = useState(false);
  const [proModalVisible, setProModalVisible] = useState(false);

  const pendingActionRef = useRef<PendingAction>(null);

  const { hasUsedFree, checkAndConsumeIfFree, recordAdUsage, isLoaded: limitLoaded } = useDailyLimit();
  const { isReady: adIsReady, isUnsupported: adUnsupported, showAd } = useRewardedAd();
  const { isSubscribed, isLoading: subscriptionLoading } = useSubscription();
  const { entries: historyEntries } = useOutfitHistory();

  useFocusEffect(
    useCallback(() => {
      setState("home");
      setImageUri(null);
      setImageBase64(null);
      setImageMimeType(AnalyzeOutfitRequestMimeType["image/jpeg"]);
    }, [])
  );

  const doPickFromGallery = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please allow access to your photo library to upload outfit photos.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageBase64(asset.base64 ?? null);
      const mimeFromPicker = asset.mimeType as AnalyzeOutfitRequestMimeType | undefined;
      const validMimes: string[] = Object.values(AnalyzeOutfitRequestMimeType);
      const ext = asset.uri.split(".").pop()?.toLowerCase();
      setImageMimeType(
        mimeFromPicker && validMimes.includes(mimeFromPicker)
          ? mimeFromPicker
          : ext === "png"
            ? AnalyzeOutfitRequestMimeType["image/png"]
            : AnalyzeOutfitRequestMimeType["image/jpeg"]
      );
      setState("preview");
    }
  }, []);

  const doTakePhoto = useCallback(async () => {
    if (Platform.OS === "web") {
      Alert.alert("Camera unavailable", "Please use the gallery option on web.");
      return;
    }

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please allow camera access to take outfit photos.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageBase64(asset.base64 ?? null);
      const mimeFromPicker = asset.mimeType as AnalyzeOutfitRequestMimeType | undefined;
      const validMimes: string[] = Object.values(AnalyzeOutfitRequestMimeType);
      setImageMimeType(
        mimeFromPicker && validMimes.includes(mimeFromPicker)
          ? mimeFromPicker
          : AnalyzeOutfitRequestMimeType["image/jpeg"]
      );
      setState("preview");
    }
  }, []);

  const runGatedAction = useCallback(async (action: PendingAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (subscriptionLoading || !limitLoaded) return;

    if (isSubscribed) {
      if (action === "camera") await doTakePhoto();
      else await doPickFromGallery();
      return;
    }

    const wasFree = await checkAndConsumeIfFree();
    if (wasFree) {
      if (action === "camera") await doTakePhoto();
      else await doPickFromGallery();
      return;
    }

    pendingActionRef.current = action;
    setAdModalVisible(true);
  }, [isSubscribed, subscriptionLoading, limitLoaded, checkAndConsumeIfFree, doTakePhoto, doPickFromGallery]);

  const handleWatchAd = useCallback(async () => {
    setAdModalVisible(false);

    if (adUnsupported) {
      Alert.alert(
        "Ads Unavailable",
        "Rewarded ads require a full app build and are not available in Expo Go or the web preview. They will work once the app is published.",
      );
      return;
    }

    if (!adIsReady) {
      Alert.alert(
        "Ad Not Ready",
        "The ad is still loading. Please wait a moment and try again.",
      );
      return;
    }

    const earned = await showAd();

    if (earned) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await recordAdUsage();
      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      if (action === "camera") await doTakePhoto();
      else if (action === "gallery") await doPickFromGallery();
    } else {
      Alert.alert(
        "Ad Not Completed",
        "You need to watch the full ad to unlock another analysis.",
      );
    }
  }, [adUnsupported, adIsReady, showAd, recordAdUsage, doTakePhoto, doPickFromGallery]);

  const handleDeclineAd = useCallback(() => {
    pendingActionRef.current = null;
    setAdModalVisible(false);
  }, []);

  const handleGoPro = useCallback(() => {
    setAdModalVisible(false);
    setProModalVisible(true);
  }, []);

  const handleProSuccess = useCallback(async () => {
    setProModalVisible(false);
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    if (action === "camera") await doTakePhoto();
    else if (action === "gallery") await doPickFromGallery();
  }, [doTakePhoto, doPickFromGallery]);

  const pickFromGallery = () => runGatedAction("gallery");
  const takePhoto = () => runGatedAction("camera");

  const analyzeImage = async () => {
    if (!imageBase64) {
      Alert.alert(
        "Image unavailable",
        "The image data could not be loaded. Please try selecting a different photo.",
        [{ text: "OK", onPress: () => setState("home") }]
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setState("analyzing");

    try {
      const result = await analyzeOutfit({
        imageBase64,
        mimeType: imageMimeType,
      });

      router.push({
        pathname: "/results",
        params: {
          score: String(result.score),
          label: result.label,
          summary: result.summary,
          tips: JSON.stringify(result.tips),
          imageUri: imageUri ?? "",
        },
      });
      setState("preview");
    } catch (err) {
      setState("preview");
      Alert.alert(
        "Analysis failed",
        "Could not analyze the outfit. Please try again.",
      );
    }
  };

  const reset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setImageUri(null);
    setImageBase64(null);
    setState("home");
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!domain) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }]}>
        <Text style={styles.mainEmoji}>⚠️</Text>
        <Text style={[styles.promptText, { textAlign: "center", marginTop: 16 }]}>Config Error</Text>
        <Text style={[styles.tagline, { textAlign: "center", marginTop: 8 }]}>
          The API domain is not configured. Please check your environment setup.
        </Text>
      </View>
    );
  }

  if (state === "home") {
    return (
      <View
        style={[
          styles.container,
          { paddingTop: topPad + 20, paddingBottom: bottomPad + 20 },
        ]}
      >
        <AdPromptModal
          visible={adModalVisible}
          onWatchAd={handleWatchAd}
          onGoPro={handleGoPro}
          onDecline={handleDeclineAd}
        />

        <ProUpgradeModal
          visible={proModalVisible}
          onClose={() => setProModalVisible(false)}
          onSuccess={handleProSuccess}
        />

        <View style={styles.topBar}>
          <View style={{ width: 40 }} />
          <View style={{ flex: 1 }} />
          <Pressable
            testID="history-button"
            style={({ pressed }) => [
              styles.historyButton,
              pressed && { opacity: 0.6 },
            ]}
            onPress={() => router.push("/history")}
          >
            <Ionicons name="time-outline" size={22} color={Colors.textSecondary} />
            {historyEntries.length > 0 && (
              <View style={styles.historyBadge}>
                <Text style={styles.historyBadgeText}>
                  {historyEntries.length > 99 ? "99+" : historyEntries.length}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.header}>
          <Text style={styles.wordmark}>ChibiFit</Text>
          <View style={styles.taglineRow}>
            <Text style={styles.taglineEmoji}>🌸</Text>
            <Text style={styles.tagline}>your AI style advisor</Text>
            <Text style={styles.taglineEmoji}>🌸</Text>
          </View>
          {isSubscribed ? (
            <View style={[styles.usedBadge, { backgroundColor: Colors.accent }]}>
              <Text style={[styles.usedBadgeText, { color: "#fff" }]}>✨ Pro</Text>
            </View>
          ) : limitLoaded && hasUsedFree ? (
            <View style={styles.usedBadge}>
              <Text style={styles.usedBadgeText}>1 free use today ✓</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.iconContainer}>
          <View style={styles.iconBox}>
            <Text style={styles.mainEmoji}>👗</Text>
          </View>
          <View style={styles.floatingStars}>
            <Text style={styles.starEmoji}>✨</Text>
            <Text style={styles.starEmoji}>💕</Text>
            <Text style={styles.starEmoji}>✨</Text>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <Text style={styles.promptText}>
            {isSubscribed
              ? "unlimited analyses unlocked! 🌸"
              : hasUsedFree
                ? "watch an ad to analyze again 🎬"
                : "snap or upload your fit! 🎀"}
          </Text>

          <Pressable
            testID="camera-button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={takePhoto}
          >
            <Ionicons name="camera" size={20} color="#fff" />
            <Text style={styles.primaryButtonText}>Take a Photo</Text>
          </Pressable>

          <Pressable
            testID="gallery-button"
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={pickFromGallery}
          >
            <Ionicons name="images-outline" size={20} color={Colors.accent} />
            <Text style={styles.secondaryButtonText}>Upload from Gallery</Text>
          </Pressable>

          {!isSubscribed && (
            <Pressable
              testID="go-pro-button"
              style={({ pressed }) => [
                styles.proButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setProModalVisible(true)}
            >
              <Text style={styles.proButtonText}>Go Pro ✨</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  if (state === "preview") {
    return (
      <View style={[styles.container, { paddingBottom: bottomPad + 20 }]}>
        <View style={[styles.previewHeader, { paddingTop: topPad + 12 }]}>
          <Pressable
            testID="back-button"
            onPress={reset}
            style={({ pressed }) => [
              styles.backButton,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
          </Pressable>
          <Text style={styles.previewTitle}>Your Outfit 🎀</Text>
          <View style={{ width: 40 }} />
        </View>

        {imageUri && (
          <Image
            source={{ uri: imageUri }}
            style={styles.previewImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.previewActions}>
          <Pressable
            testID="analyze-button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={analyzeImage}
          >
            <Ionicons name="sparkles" size={20} color="#fff" />
            <Text style={styles.primaryButtonText}>Analyze Outfit ✨</Text>
          </Pressable>

          <Pressable
            testID="retake-button"
            style={({ pressed }) => [
              styles.ghostButton,
              pressed && { opacity: 0.6 },
            ]}
            onPress={reset}
          >
            <Text style={styles.ghostButtonText}>Choose Different Photo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.centerContent]}>
      <View style={styles.analyzingContainer}>
        <Text style={styles.analyzingEmoji}>💕</Text>
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginVertical: 12 }} />
        <Text style={styles.analyzingTitle}>analyzing your fit ✨</Text>
        <Text style={styles.analyzingSubtitle}>
          ChibiFit is reviewing your look 🌸
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark,
    paddingHorizontal: 24,
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: 8,
  },
  historyButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  historyBadge: {
    position: "absolute",
    top: 4,
    right: 2,
    backgroundColor: Colors.accent,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  historyBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    lineHeight: 13,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
    gap: 0,
  },
  wordmark: {
    fontSize: 22,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    letterSpacing: 2,
    textShadowColor: Colors.accentLight,
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0,
  },
  taglineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  taglineEmoji: {
    fontSize: 14,
  },
  tagline: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },
  usedBadge: {
    marginTop: 10,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  usedBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textMuted,
  },
  iconContainer: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    gap: 12,
  },
  iconBox: {
    width: 140,
    height: 140,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 3,
    borderColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 0,
    elevation: 4,
  },
  mainEmoji: {
    fontSize: 64,
  },
  floatingStars: {
    flexDirection: "row",
    gap: 16,
  },
  starEmoji: {
    fontSize: 20,
  },
  actionsContainer: {
    gap: 12,
    paddingBottom: 8,
  },
  promptText: {
    textAlign: "center",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  primaryButton: {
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
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: Colors.surface,
    borderRadius: 4,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: Colors.border,
    shadowColor: Colors.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  secondaryButtonText: {
    color: Colors.accent,
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  proButton: {
    backgroundColor: "transparent",
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.accentLight,
  },
  proButtonText: {
    color: Colors.accent,
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
  },
  previewImage: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    marginBottom: 20,
    borderWidth: 3,
    borderColor: Colors.border,
  },
  previewActions: {
    gap: 12,
  },
  ghostButton: {
    paddingVertical: 14,
    alignItems: "center",
  },
  ghostButtonText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
  },
  analyzingContainer: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 24,
  },
  analyzingEmoji: {
    fontSize: 48,
    marginBottom: 4,
  },
  analyzingTitle: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    marginTop: 4,
    textAlign: "center",
    lineHeight: 22,
  },
  analyzingSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
});
