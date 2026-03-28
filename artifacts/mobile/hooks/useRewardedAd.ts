import { AdEventType, RewardedAd, RewardedAdEventType } from "react-native-google-mobile-ads";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// TODO: Replace with your production Rewarded ad unit IDs before release.
// Create them in AdMob console under App ID: ca-app-pub-8345838164321650~8714160855
const REWARDED_AD_UNIT_ID_IOS = "YOUR_IOS_REWARDED_UNIT_ID";
const REWARDED_AD_UNIT_ID_ANDROID = "YOUR_ANDROID_REWARDED_UNIT_ID";

function getAdUnitId(): string {
  if (__DEV__) {
    return Platform.OS === "ios"
      ? "ca-app-pub-3940256099942544/1712485313"
      : "ca-app-pub-3940256099942544/5354046379";
  }
  return Platform.OS === "ios" ? REWARDED_AD_UNIT_ID_IOS : REWARDED_AD_UNIT_ID_ANDROID;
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
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setIsReady(true);
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      setIsReady(false);
      retryTimer = setTimeout(() => {
        adRef.current?.load();
      }, 5000);
    });

    ad.load();

    return () => {
      unsubLoaded();
      unsubError();
      if (retryTimer) clearTimeout(retryTimer);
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
          adRef.current?.load();
          resolve(false);
        })
      );

      adRef.current.show();
    });
  }, [isReady]);

  return { isReady, isUnsupported: false, showAd };
}
