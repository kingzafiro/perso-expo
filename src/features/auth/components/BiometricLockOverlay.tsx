import * as Haptics from "expo-haptics";
import { FingerprintPattern, Lock, ScanFace } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { PersoWordmark } from "@/components/ui/PersoBrandIcon";
import { useBiometricStatus } from "@/features/auth/hooks/use-biometric-login";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { authenticateWithBiometrics } from "@/lib/auth/biometrics";
import { clearSession } from "@/lib/auth/session";
import { useAuthStore } from "@/stores/auth.store";

export function BiometricLockOverlay() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const requiresBiometricUnlock = useAuthStore(
    (state) => state.requiresBiometricUnlock,
  );
  const splashFinished = useAuthStore((state) => state.splashFinished);
  const setRequiresBiometricUnlock = useAuthStore(
    (state) => state.setRequiresBiometricUnlock,
  );
  const user = useAuthStore((state) => state.user);

  const { status: biometricStatus } = useBiometricStatus();

  const [unlocking, setUnlocking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const autoPromptedRef = useRef(false);

  const shouldRender = isAuthenticated && requiresBiometricUnlock;

  const handleUnlock = useCallback(async () => {
    if (unlocking) return;
    setUnlocking(true);
    setErrorMessage(null);

    try {
      const result = await authenticateWithBiometrics({
        label: biometricStatus.label,
        promptMessage: `Desbloquea Perso con ${biometricStatus.label}`,
      });

      if (result.success) {
        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
        }
        setRequiresBiometricUnlock(false);
        return;
      }

      if (!result.cancelled && result.message) {
        setErrorMessage(result.message);
      }
    } finally {
      setUnlocking(false);
    }
  }, [biometricStatus.label, setRequiresBiometricUnlock, unlocking]);

  // Al terminar el splash, dispara Face ID automáticamente una sola vez
  useEffect(() => {
    if (!shouldRender) {
      autoPromptedRef.current = false;
      setErrorMessage(null);
      return;
    }

    if (!splashFinished || autoPromptedRef.current) return;
    autoPromptedRef.current = true;

    const timer = setTimeout(() => {
      void handleUnlock();
    }, 90);

    return () => clearTimeout(timer);
  }, [shouldRender, splashFinished, handleUnlock]);

  if (!shouldRender) return null;

  const bg = isDark ? "#000000" : "#F5F2EF";
  const iconSurface = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(240, 104, 8, 0.10)";
  const iconBorder = isDark
    ? "rgba(255, 255, 255, 0.14)"
    : "rgba(240, 104, 8, 0.22)";

  const BiometricIcon =
    biometricStatus.kind === "face-id" ? (
      <ScanFace size={34} color={theme.primary} strokeWidth={1.9} />
    ) : biometricStatus.kind === "touch-id" ||
      biometricStatus.kind === "fingerprint" ? (
      <FingerprintPattern size={34} color={theme.primary} strokeWidth={1.9} />
    ) : (
      <Lock size={30} color={theme.primary} strokeWidth={2} />
    );

  return (
    <View
      style={[
        styles.overlay,
        {
          backgroundColor: bg,
          paddingTop: Math.max(insets.top + 36, 56),
          paddingBottom: Math.max(insets.bottom + 28, 40),
        },
      ]}
    >
      <View style={styles.topBrand}>
        <PersoWordmark
          width={116}
          color={isDark ? "#FFFFFF" : theme.primary}
        />
      </View>

      <View style={styles.center}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: iconSurface, borderColor: iconBorder },
          ]}
        >
          {BiometricIcon}
        </View>

        <Text style={[styles.title, { color: theme.text }]}>
          Perso protegido
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {user?.email
            ? `Verifica tu identidad con ${biometricStatus.label} para entrar como ${user.email}.`
            : `Verifica tu identidad con ${biometricStatus.label} para continuar.`}
        </Text>

        {errorMessage ? (
          <View style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}>
            <Text style={[styles.errorText, { color: theme.error }]}>
              {errorMessage}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <AppButton
          title={`Desbloquear con ${biometricStatus.label}`}
          loading={unlocking}
          onPress={() => void handleUnlock()}
        />

        <Pressable
          disabled={unlocking}
          onPress={() => void clearSession({ suppressAutoBiometric: true })}
          style={({ pressed }) => [
            styles.logoutBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.logoutText, { color: theme.textSecondary }]}>
            Usar otra cuenta
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9000,
    elevation: 9000,
    paddingHorizontal: 24,
    justifyContent: "space-between",
    alignItems: "center",
  },
  topBrand: {
    alignItems: "center",
  },
  center: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  errorBox: {
    width: "100%",
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  errorText: {
    fontSize: 13.5,
    lineHeight: 18.5,
    textAlign: "center",
    fontWeight: "500",
  },
  actions: {
    width: "100%",
    maxWidth: 420,
    gap: 10,
  },
  logoutBtn: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.65,
  },
});
