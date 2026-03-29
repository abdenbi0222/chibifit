import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import Colors from "@/constants/colors";
import { REVENUECAT_ENTITLEMENT_IDENTIFIER, useSubscription } from "@/lib/revenuecat";

interface ProUpgradeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProUpgradeModal({
  visible,
  onClose,
  onSuccess,
}: ProUpgradeModalProps) {
  const { offerings, isLoading: subscriptionLoading, purchase, restore, isPurchasing, isRestoring } =
    useSubscription();

  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pkg =
    offerings?.current?.availablePackages.find(
      (p) => p.identifier === "$rc_lifetime"
    ) ??
    offerings?.current?.availablePackages[0] ??
    null;
  const priceString = pkg?.product.priceString ?? "—";
  const productTitle = pkg?.product.title ?? null;
  const offeringsUnavailable = !subscriptionLoading && !pkg;

  const handlePurchasePress = () => {
    setError(null);
    if (__DEV__) {
      setConfirmingPurchase(true);
    } else {
      executePurchase();
    }
  };

  const executePurchase = async () => {
    setConfirmingPurchase(false);
    if (!pkg) return;
    try {
      await purchase(pkg);
      onSuccess();
    } catch {
      setError("Purchase could not be completed. Please try again.");
    }
  };

  const handleRestore = async () => {
    setError(null);
    try {
      const customerInfo = await restore();
      if (customerInfo.entitlements.active[REVENUECAT_ENTITLEMENT_IDENTIFIER]) {
        onSuccess();
      } else {
        setError("No active Pro subscription found. Purchase ChibiFit Pro to unlock it.");
      }
    } catch {
      setError("Could not restore purchases. Please try again.");
    }
  };

  const handleClose = () => {
    setConfirmingPurchase(false);
    setError(null);
    onClose();
  };

  const busy = isPurchasing || isRestoring;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {confirmingPurchase ? (
            <>
              <Text style={styles.emoji}>✨</Text>
              <Text style={styles.title}>Confirm Purchase</Text>
              <Text style={styles.body}>
                You are about to purchase {productTitle ?? pkg?.product.title ?? "this product"} for {priceString}.
                {"\n"}(Test store — no real charge)
              </Text>
              <View style={styles.divider} />
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={executePurchase}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryButtonText}>Yes, Purchase ✨</Text>
                )}
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && { opacity: 0.6 },
                ]}
                onPress={() => setConfirmingPurchase(false)}
              >
                <Text style={styles.ghostButtonText}>Cancel</Text>
              </Pressable>
            </>
          ) : offeringsUnavailable ? (
            <>
              <Text style={styles.emoji}>😕</Text>
              <Text style={styles.title}>Upgrade{"\n"}Unavailable</Text>
              <Text style={styles.body}>
                The Pro upgrade could not be loaded right now. Please check
                your connection and try again later.
              </Text>
              <View style={styles.divider} />
              <Pressable
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && { opacity: 0.6 },
                ]}
                onPress={handleClose}
              >
                <Text style={styles.ghostButtonText}>Close</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.emoji}>👑</Text>
              {productTitle ? (
                <Text style={styles.title}>{productTitle}</Text>
              ) : (
                <ActivityIndicator
                  color={Colors.accent}
                  style={{ marginBottom: 16 }}
                />
              )}
              <Text style={styles.body}>
                Unlock unlimited outfit analyses and skip all ads — forever, for
                a single one-time purchase.
              </Text>

              <View style={styles.featureList}>
                <Text style={styles.featureItem}>✨ Unlimited analyses</Text>
                <Text style={styles.featureItem}>🚫 No ads, ever</Text>
                <Text style={styles.featureItem}>💕 One-time purchase</Text>
              </View>

              <View style={styles.divider} />

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  busy && styles.buttonDisabled,
                ]}
                onPress={handlePurchasePress}
                disabled={busy || !pkg}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Unlock for {priceString} ✨
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.restoreButton,
                  pressed && { opacity: 0.6 },
                ]}
                onPress={handleRestore}
                disabled={busy}
              >
                <Text style={styles.restoreButtonText}>Restore Purchase</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && { opacity: 0.6 },
                ]}
                onPress={handleClose}
              >
                <Text style={styles.ghostButtonText}>Maybe Later</Text>
              </Pressable>
            </>
          )}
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
    marginBottom: 16,
  },
  featureList: {
    alignSelf: "stretch",
    gap: 8,
    marginBottom: 20,
  },
  featureItem: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  divider: {
    width: "100%",
    height: 2,
    backgroundColor: Colors.border,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.error,
    textAlign: "center",
    marginBottom: 12,
  },
  primaryButton: {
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
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  restoreButton: {
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 4,
  },
  restoreButtonText: {
    color: Colors.accent,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    textDecorationLine: "underline",
  },
  ghostButton: {
    paddingVertical: 10,
    alignItems: "center",
  },
  ghostButtonText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
  },
});
