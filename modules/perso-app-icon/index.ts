import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

interface PersoAppIconNativeModule {
  isSupportedAsync(): Promise<boolean>;
  getIconNameAsync(): Promise<string | null>;
  setIconNameAsync(iconName: string | null): Promise<string | null>;
}

const nativeModule =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<PersoAppIconNativeModule>("PersoAppIcon")
    : null;

export function isAlternateIconModuleAvailable(): boolean {
  return Boolean(nativeModule);
}

export async function isAlternateIconSupportedAsync(): Promise<boolean> {
  if (!nativeModule) return false;
  try {
    return await nativeModule.isSupportedAsync();
  } catch {
    return false;
  }
}

export async function getActiveAlternateIconNameAsync(): Promise<
  string | null
> {
  if (!nativeModule) return null;
  try {
    return await nativeModule.getIconNameAsync();
  } catch {
    return null;
  }
}

export async function setAlternateIconNameAsync(
  iconName: string | null,
): Promise<{ ok: boolean; unsupported?: boolean; error?: string }> {
  if (!nativeModule) {
    return { ok: false, unsupported: true };
  }

  try {
    await nativeModule.setIconNameAsync(iconName);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "No fue posible cambiar el ícono de la aplicación.",
    };
  }
}
