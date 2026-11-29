import { Platform } from "react-native";
import Purchases, {
  LOG_LEVEL,
  type PurchasesPackage,
} from "react-native-purchases";

import type {
  RevenueCatCustomerInfo,
  RevenueCatOfferings,
  RevenueCatPackage,
  RevenueCatSdk,
} from "../types/billing.types";
import { registerRevenueCatSdk } from "./revenuecat-adapter";

if (Platform.OS === "ios" || Platform.OS === "android") {
  const sdk: RevenueCatSdk = {
    configure: ({ apiKey, appUserID }) => {
      if (__DEV__) {
        void Purchases.setLogLevel(LOG_LEVEL.DEBUG).catch(() => {});
      }
      Purchases.configure({
        apiKey,
        appUserID: appUserID ?? null,
      });
    },
    logIn: async (appUserID) => {
      const result = await Purchases.logIn(appUserID);
      return {
        customerInfo: result.customerInfo as unknown as RevenueCatCustomerInfo,
      };
    },
    logOut: async () => {
      const info = await Purchases.logOut();
      return info as unknown as RevenueCatCustomerInfo;
    },
    getOfferings: async () => {
      const offerings = await Purchases.getOfferings();
      return offerings as unknown as RevenueCatOfferings;
    },
    purchasePackage: async (pkg: RevenueCatPackage) => {
      const result = await Purchases.purchasePackage(
        pkg as unknown as PurchasesPackage,
      );
      return {
        customerInfo: result.customerInfo as unknown as RevenueCatCustomerInfo,
      };
    },
    restorePurchases: async () => {
      const info = await Purchases.restorePurchases();
      return info as unknown as RevenueCatCustomerInfo;
    },
    getCustomerInfo: async () => {
      const info = await Purchases.getCustomerInfo();
      return info as unknown as RevenueCatCustomerInfo;
    },
  };

  registerRevenueCatSdk(sdk);
}
