import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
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

import Colors from "@/constants/colors";

const rawDomain = process.env.EXPO_PUBLIC_DOMAIN;
const domain = rawDomain?.replace(/^https?:\/\//, "").replace(/\/$/, "");
if (!domain) {
  console.error("EXPO_PUBLIC_DOMAIN is not set — API calls will fail");
}
setBaseUrl(domain ? `https://${domain}` : "");

type AppState = "home" | "preview" | "analyzing";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [state, setState] = useState<AppState>("home");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<AnalyzeOutfitRequestMimeType>(AnalyzeOutfitRequestMimeType["image/jpeg"]);

  useFocusEffect(
    useCallback(() => {
      setState("home");
      setImageUri(null);
      setImageBase64(null);
      setImageMimeType(AnalyzeOutfitRequestMimeType["image/jpeg"]);
    }, [])
  );

  const pickFromGallery = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
  };

  const takePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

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
  };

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
        <Ionicons name="warning-outline" size={48} color={Colors.accent} />
        <Text style={[styles.promptText, { textAlign: "center", marginTop: 16 }]}>Configuration Error</Text>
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
        <View style={styles.header}>
          <Text style={styles.wordmark}>STYLIST</Text>
          <Text style={styles.tagline}>Your personal AI fashion advisor</Text>
        </View>

        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="shirt-outline" size={64} color={Colors.accent} />
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <Text style={styles.promptText}>Upload or capture your outfit</Text>

          <Pressable
            testID="camera-button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={takePhoto}
          >
            <Ionicons name="camera" size={20} color={Colors.dark} />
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
          <Text style={styles.previewTitle}>Your Outfit</Text>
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
            <Ionicons name="sparkles" size={20} color={Colors.dark} />
            <Text style={styles.primaryButtonText}>Analyze Outfit</Text>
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
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.analyzingTitle}>Analyzing your outfit…</Text>
        <Text style={styles.analyzingSubtitle}>
          Our AI stylist is reviewing your look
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
  header: {
    alignItems: "center",
    marginBottom: 48,
  },
  wordmark: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.accent,
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 6,
    letterSpacing: 0.3,
  },
  iconContainer: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  actionsContainer: {
    gap: 12,
    paddingBottom: 8,
  },
  promptText: {
    textAlign: "center",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  primaryButton: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  primaryButtonText: {
    color: Colors.dark,
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  secondaryButton: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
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
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  previewImage: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    marginBottom: 20,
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
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  analyzingContainer: {
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
  },
  analyzingTitle: {
    fontSize: 22,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
    marginTop: 16,
  },
  analyzingSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
