import { Appearance, Platform } from "react-native";
import { create } from "zustand";

import {
  getActiveAlternateIconNameAsync,
  setAlternateIconNameAsync,
} from "../../modules/perso-app-icon";
import {
  getNotificationPreferencesApi,
  updateNotificationPreferencesApi,
} from "@/features/notifications/api/notifications.api";
import type { NotificationPreferences } from "@/features/notifications/types/notifications.types";
import { secureStorage } from "@/lib/storage/secure-storage";

export type { NotificationPreferences };

export type ColorSchemePreference = "system" | "light" | "dark";

export type PersoAppIconId =
  | "default"
  | "obsidian"
  | "christmas"
  | "pearl"
  | "midnight"
  | "gold"
  | "emerald"
  | "amethyst"
  | "titanium";

export const PERSO_IOS_ICON_NAME: Record<PersoAppIconId, string | null> = {
  default: null,
  obsidian: "PersoObsidian",
  christmas: "PersoChristmas",
  pearl: "PersoPearl",
  midnight: "PersoMidnight",
  gold: "PersoGold",
  emerald: "PersoEmerald",
  amethyst: "PersoAmethyst",
  titanium: "PersoTitanium",
};

const VALID_ICON_IDS = new Set<string>(Object.keys(PERSO_IOS_ICON_NAME));

function resolveIconIdFromNativeName(
  nativeName: string | null,
): PersoAppIconId | null {
  if (nativeName === null) return "default";
  for (const [id, name] of Object.entries(PERSO_IOS_ICON_NAME)) {
    if (name === nativeName) return id as PersoAppIconId;
  }
  return null;
}

const COLOR_SCHEME_KEY = "perso_color_scheme";
const APP_ICON_KEY = "perso_app_icon";
const NOTIFICATIONS_KEY = "perso_notifications";

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  empleos: true,
  postulaciones: true,
  correo: true,
  seguridad: true,
};

function applyNativeColorScheme(preference: ColorSchemePreference) {
  if (Platform.OS === "web") return;

  try {
    Appearance.setColorScheme(
      preference === "system" ? "unspecified" : preference,
    );
  } catch {
    // Ignorar en entornos que no soporten override nativo
  }
}

interface PreferencesState {
  colorScheme: ColorSchemePreference;
  appIcon: PersoAppIconId;
  notifications: NotificationPreferences;
  hydrated: boolean;
}

export interface SetAppIconResult {
  ok: boolean;
  unsupported?: boolean;
  error?: string;
}

interface PreferencesActions {
  hydrate: () => Promise<void>;
  setColorScheme: (preference: ColorSchemePreference) => Promise<void>;
  setAppIcon: (icon: PersoAppIconId) => Promise<SetAppIconResult>;
  setNotificationPreference: (
    key: keyof NotificationPreferences,
    value: boolean,
  ) => Promise<void>;
  setNotificationsBulk: (
    patch: Partial<NotificationPreferences>,
  ) => Promise<void>;
  syncNotificationsFromServer: () => Promise<void>;
}

export const usePreferencesStore = create<
  PreferencesState & PreferencesActions
>((set, get) => ({
  colorScheme: "system",
  appIcon: "default",
  notifications: DEFAULT_NOTIFICATIONS,
  hydrated: false,

  hydrate: async () => {
    try {
      const [storedScheme, storedIcon, storedNotifications, nativeIconName] =
        await Promise.all([
          secureStorage.getItem(COLOR_SCHEME_KEY),
          secureStorage.getItem(APP_ICON_KEY),
          secureStorage.getItem(NOTIFICATIONS_KEY),
          Platform.OS === "ios"
            ? getActiveAlternateIconNameAsync()
            : Promise.resolve(null),
        ]);

      const colorScheme: ColorSchemePreference =
        storedScheme === "light" ||
        storedScheme === "dark" ||
        storedScheme === "system"
          ? storedScheme
          : "system";

      const fallbackStoredIcon: PersoAppIconId =
        storedIcon && VALID_ICON_IDS.has(storedIcon)
          ? (storedIcon as PersoAppIconId)
          : "default";

      const nativeResolved =
        Platform.OS === "ios"
          ? resolveIconIdFromNativeName(nativeIconName)
          : null;
      const appIcon: PersoAppIconId =
        nativeIconName !== null && nativeResolved
          ? nativeResolved
          : fallbackStoredIcon;

      let notifications = DEFAULT_NOTIFICATIONS;
      if (storedNotifications) {
        try {
          notifications = {
            ...DEFAULT_NOTIFICATIONS,
            ...JSON.parse(storedNotifications),
          };
        } catch {
          notifications = DEFAULT_NOTIFICATIONS;
        }
      }

      applyNativeColorScheme(colorScheme);

      set({
        colorScheme,
        appIcon,
        notifications,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setColorScheme: async (preference) => {
    applyNativeColorScheme(preference);
    set({ colorScheme: preference });

    try {
      await secureStorage.setItem(COLOR_SCHEME_KEY, preference);
    } catch {
      // No bloquear UI si falla persistencia
    }
  },

  setAppIcon: async (icon) => {
    const previous = get().appIcon;
    const nativeName = PERSO_IOS_ICON_NAME[icon] ?? null;

    if (Platform.OS === "ios") {
      const res = await setAlternateIconNameAsync(nativeName);
      if (!res.ok) {
        // Si el módulo nativo aún no está enlazado (ej. Expo Go / build viejo), avisamos claramente
        if (res.unsupported) {
          return { ok: false, unsupported: true };
        }
        set({ appIcon: previous });
        return {
          ok: false,
          error:
            res.error || "No se pudo cambiar el ícono de la aplicación en iOS.",
        };
      }
    }

    set({ appIcon: icon });

    try {
      await secureStorage.setItem(APP_ICON_KEY, icon);
    } catch {
      // No bloquear UI si falla persistencia
    }

    return { ok: true };
  },

  setNotificationPreference: async (key, value) => {
    const next = {
      ...get().notifications,
      [key]: value,
    };

    set({ notifications: next });

    try {
      await secureStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next));
    } catch {
      // No bloquear UI si falla persistencia local
    }

    try {
      const accessToken = await secureStorage.getAccessToken();
      if (accessToken) {
        await updateNotificationPreferencesApi({ [key]: value });
      }
    } catch {
      // No bloquear UI si falla sincronización remota
    }
  },

  setNotificationsBulk: async (patch) => {
    const next = {
      ...get().notifications,
      ...patch,
    };

    set({ notifications: next });

    try {
      await secureStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next));
    } catch {
      // No bloquear UI si falla persistencia local
    }

    try {
      const accessToken = await secureStorage.getAccessToken();
      if (accessToken) {
        await updateNotificationPreferencesApi(patch);
      }
    } catch {
      // No bloquear UI si falla sincronización remota
    }
  },

  syncNotificationsFromServer: async () => {
    try {
      const accessToken = await secureStorage.getAccessToken();
      if (!accessToken) return;

      const remote = await getNotificationPreferencesApi();
      const merged = {
        ...DEFAULT_NOTIFICATIONS,
        ...remote,
      };

      set({ notifications: merged });
      await secureStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(merged));
    } catch {
      // Mantener preferencias locales si falla red o backend
    }
  },
}));
