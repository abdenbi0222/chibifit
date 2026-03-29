import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import Colors from "@/constants/colors";

interface AdPromptModalProps {
  visible: boolean;
  onWatchAd: () => void;
  onGoPro: () => void;
  onDecline: () => void;
}

export function AdPromptModal({
  visible,
  onWatchAd,
  onGoPro,
  onDecline,
}: AdPromptModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDecline}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🎬</Text>

          <Text style={styles.title}>Get Another{"\n"}Free Analysis!</Text>

          <Text style={styles.body}>
            Watch a short video ad or go Pro for unlimited analyses with no ads.
          </Text>

          <View style={styles.divider} />

          <Pressable
            style={({ pressed }) => [
              styles.watchButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={onWatchAd}
          >
            <Text style={styles.watchButtonText}>Watch Ad 🎬</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.proButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={onGoPro}
          >
            <Text style={styles.proButtonText}>Go Pro ✨</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.declineButton,
              pressed && { opacity: 0.6 },
            ]}
            onPress={onDecline}
          >
            <Text style={styles.declineButtonText}>No, Thanks</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(92, 26, 58, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  card: {
    backgroundColor: Colors.dark,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: Colors.accent,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: "center",
    width: "100%",
    shadowColor: Colors.accentDark,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  emoji: {
    fontSize: 44,
    marginBottom: 16,
  },
  title: {
    fontSize: 13,
    fontFamily: "PressStart2P_400Regular",
    color: Colors.accent,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 16,
  },
  body: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  divider: {
    width: "100%",
    height: 2,
    backgroundColor: Colors.border,
    marginBottom: 20,
  },
  watchButton: {
    backgroundColor: Colors.accent,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: Colors.accentDark,
    shadowColor: Colors.accentDark,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: 12,
  },
  watchButtonText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  proButton: {
    backgroundColor: Colors.surface,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 0,
    elevation: 2,
    marginBottom: 12,
  },
  proButtonText: {
    color: Colors.accent,
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  declineButton: {
    paddingVertical: 10,
    alignItems: "center",
  },
  declineButtonText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
});
