export async function initMobileAds(): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { default: mobileAds } = require("react-native-google-mobile-ads") as typeof import("react-native-google-mobile-ads");
    await mobileAds().initialize();
  } catch {
    // Native module unavailable (Expo Go or non-custom builds) — skip init.
  }
}
