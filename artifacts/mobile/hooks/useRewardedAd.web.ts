// Web stub — AdMob is not available on web.
// Metro automatically uses this file on the web platform.

export interface UseRewardedAdResult {
  isReady: boolean;
  isUnsupported: boolean;
  showAd: () => Promise<boolean>;
}

export function useRewardedAd(): UseRewardedAdResult {
  return {
    isReady: false,
    isUnsupported: true,
    showAd: async () => false,
  };
}
