const apiOrigin = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export const env = {
  apiOrigin,
  apiUrl: `${apiOrigin}/api/auth`,
  mapsApiUrl: `${apiOrigin}/api/maps`,
  employerApiUrl: `${apiOrigin}/api/employer`,
  vacanciesApiUrl: `${apiOrigin}/api/vacantes`,
  privacyPolicyUrl:
    process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || `${apiOrigin}/legal/privacidad`,
  termsOfUseUrl:
    process.env.EXPO_PUBLIC_TERMS_URL?.trim() || `${apiOrigin}/legal/terminos`,
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "",
  googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? "",
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "",
  revenueCatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "",
  revenueCatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "",
} as const;
