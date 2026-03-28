// Native (iOS / Android) implementation of useRewardedAd.
// Metro uses useRewardedAd.web.ts on web, so this file is never
// bundled for the web platform.

import { AdEventType, RewardedAd, RewardedAdEventType } from "react-native-google-mobile-ads";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// ─── Ad Unit IDs ────────────────────────────────────────────────────────────
// Official Google test IDs — safe for development.
// Replace the PROD_* values with your real Rewarded Ad Unit IDs before release.
// Create a Rewarded Ad Unit in your AdMob console under:
//   App ID: ca-app-pub-8345838164321650~8714160855
const TEST_REWARDED_IOS = "ca-app-pub-3940256099942544/1712485313";
const TEST_REWARDED_ANDROID = "ca-app-pub-3940256099942544/5354046379";

// TODO: Replace with your production Rewarded Ad Unit IDs before release
const PROD_REWARDED_IOS = "YOUR_IOS_REWARDED_UNIT_ID";
const PROD_REWARDED_ANDROID = "YOUR_ANDROID_REWARDED_UNIT_ID";

function getAdUnitId(): string {
  if (__DEV__) {
    return Platform.OS === "ios" ? TEST_REWARDED_IOS : TEST_REWARDED_ANDROID;
  }
  return Platform.OS === "ios" ? PROD_REWARDED_IOS : PROD_REWARDED_ANDROID;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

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
