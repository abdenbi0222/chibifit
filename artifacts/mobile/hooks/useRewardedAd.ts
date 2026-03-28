// Native (iOS / Android) implementation of useRewardedAd.
// Metro uses useRewardedAd.web.ts on web, so this file is never
// bundled for the web platform.

import { AdEventType, RewardedAd, RewardedAdEventType } from "react-native-google-mobile-ads";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// ─── Ad Unit IDs ────────────────────────────────────────────────────────────
// In development (__DEV__), official Google test IDs are used automatically.
//
// Before releasing to production:
//   1. Open your AdMob console at https://apps.admob.com
//   2. Select app ca-app-pub-8345838164321650~8714160855
//   3. Create a new "Rewarded" ad unit for iOS and one for Android
//   4. Replace the placeholder strings below with your real ad unit IDs
//
// ✅ TODO: Replace these with your real production Rewarded Ad Unit IDs
const REWARDED_AD_UNIT_ID_IOS = "YOUR_IOS_REWARDED_UNIT_ID";
const REWARDED_AD_UNIT_ID_ANDROID = "YOUR_ANDROID_REWARDED_UNIT_ID";

const TEST_REWARDED_IOS = "ca-app-pub-3940256099942544/1712485313";
const TEST_REWARDED_ANDROID = "ca-app-pub-3940256099942544/5354046379";

function getAdUnitId(): string {
  if (__DEV__) {
    return Platform.OS === "ios" ? TEST_REWARDED_IOS : TEST_REWARDED_ANDROID;
  }
  return Platform.OS === "ios" ? REWARDED_AD_UNIT_ID_IOS : REWARDED_AD_UNIT_ID_ANDROID;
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
