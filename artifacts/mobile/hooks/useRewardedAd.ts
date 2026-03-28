import { AdEventType, RewardedAd, RewardedAdEventType } from "react-native-google-mobile-ads";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// ─── Ad Unit IDs ─────────────────────────────────────────────────────────────
// Dev: Google official test IDs (never show real ads).
// Production: set EXPO_PUBLIC_ADMOB_REWARDED_IOS / EXPO_PUBLIC_ADMOB_REWARDED_ANDROID
// in your environment/secrets, then rebuild.
// TODO: create Rewarded ad units in AdMob console (App ID: ca-app-pub-8345838164321650~8714160855)

const TEST_REWARDED_IOS = "ca-app-pub-3940256099942544/1712485313";
const TEST_REWARDED_ANDROID = "ca-app-pub-3940256099942544/5354046379";

function getAdUnitId(): string {
  if (__DEV__) {
    return Platform.OS === "ios" ? TEST_REWARDED_IOS : TEST_REWARDED_ANDROID;
  }
  const iosId = process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS;
  const androidId = process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID;
  return Platform.OS === "ios"
    ? (iosId ?? TEST_REWARDED_IOS)
    : (androidId ?? TEST_REWARDED_ANDROID);
}

export interface UseRewardedAdResult {
  isReady: boolean;
  isUnsupported: boolean;
  showAd: () => Promise<boolean>;
}

export function useRewardedAd(): UseRewardedAdResult {
  const [isReady, setIsReady] = useState(false);
  const adRef = useRef<ReturnType<typeof RewardedAd.createForAdRequest> | null>(null);

  useEffect(() => {
    const ad = RewardedAd.createForAdRequest(getAdUnitId(), {
      requestNonPersonalizedAdsOnly: false,
    });
    adRef.current = ad;

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setIsReady(true);
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      setIsReady(false);
    });

    ad.load();

    return () => {
      unsubLoaded();
      unsubError();
    };
  }, []);

  const showAd = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!adRef.current || !isReady) {
        resolve(false);
        return;
      }

      let earned = false;
      const cleanups: Array<() => void> = [];
      const cleanup = () => cleanups.forEach((fn) => fn());

      cleanups.push(
        adRef.current.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
          earned = true;
        })
      );

      cleanups.push(
        adRef.current.addAdEventListener(AdEventType.CLOSED, () => {
          cleanup();
          setIsReady(false);
          adRef.current?.load();
          resolve(earned);
        })
      );

      cleanups.push(
        adRef.current.addAdEventListener(AdEventType.ERROR, () => {
          cleanup();
          resolve(false);
        })
      );

      adRef.current.show();
    });
  }, [isReady]);

  return { isReady, isUnsupported: false, showAd };
}
