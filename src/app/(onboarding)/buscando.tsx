import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { CheckCircle2, Sparkles } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { PersoAppIcon } from "@/components/ui/PersoBrandIcon";
import { Spinner } from "@/components/ui/Spinner";
import { PUBLIC_JOBS_QUERY_KEY } from "@/features/employer/hooks/use-employer-vacancies";
import { fetchPublicVacanciesApi } from "@/features/jobs/api/jobs.api";
import { fetchFullProfile } from "@/features/profile/api/profile.api";
import { FULL_PROFILE_QUERY_KEY } from "@/features/profile/hooks/use-full-profile";
import { useTheme } from "@/hooks/use-theme";
import { completeOnboarding } from "@/lib/auth/session";

const STATUS_MESSAGES = [
  "Analizando tus preferencias de empleo...",
  "Filtrando vacantes cercanas a tu ubicación...",
  "Preparando tus mejores coincidencias...",
];

export default function OnboardingBuscandoScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();

  const [stepIndex, setStepIndex] = useState(0);
  const [ready, setReady] = useState(false);

  const pulse = useSharedValue(0);
  const floatY = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 1100, easing: Easing.in(Easing.cubic) }),
      ),
      -1,
      false,
    );

    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [floatY, pulse]);

  useEffect(() => {
    let active = true;

    const t1 = setTimeout(() => {
      if (active) setStepIndex(1);
    }, 1550);
    const t2 = setTimeout(() => {
      if (active) setStepIndex(2);
    }, 3150);

    const prefetchAndFinish = async () => {
      const minWait = new Promise((resolve) => setTimeout(resolve, 4700));
      const preload = Promise.allSettled([
        queryClient.prefetchQuery({
          queryKey: FULL_PROFILE_QUERY_KEY,
          queryFn: async () => {
            const res = await fetchFullProfile();
            return res.perfil;
          },
        }),
        queryClient.prefetchQuery({
          queryKey: [...PUBLIC_JOBS_QUERY_KEY, "", "all", "all"],
          queryFn: () => fetchPublicVacanciesApi({ q: "", modalidad: "all" }),
        }),
      ]);

      await Promise.all([minWait, preload]);
      if (!active) return;

      setReady(true);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }

      setTimeout(() => {
        if (active) {
          void completeOnboarding();
        }
      }, 1150);
    };

    void prefetchAndFinish();

    return () => {
      active = false;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [queryClient]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.14 + pulse.value * 0.24,
    transform: [{ scale: 1 + pulse.value * 0.22 }],
  }));

  const iconFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <View style={[styles.screen, { backgroundColor: theme.authBackdrop }]}>
      {/* Orbes ambientales suaves */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[styles.orbPrimary, { backgroundColor: theme.orbPrimary }]}
        />
        <View
          style={[styles.orbSecondary, { backgroundColor: theme.orbSecondary }]}
        />
      </View>

      <View style={styles.center}>
        <View style={styles.emblemWrap}>
          <Animated.View
            style={[
              styles.halo,
              { backgroundColor: ready ? "#34C759" : theme.primary },
              haloStyle,
            ]}
          />
          <Animated.View style={iconFloatStyle}>
            {ready ? (
              <View style={[styles.circle, { backgroundColor: "#34C759" }]}>
                <CheckCircle2 size={38} color="#FFFFFF" />
              </View>
            ) : (
              <PersoAppIcon size={84} borderRadius={24} />
            )}
          </Animated.View>
        </View>

        <View style={styles.textBlock}>
          <View style={styles.eyebrowRow}>
            <Sparkles size={14} color={theme.primary} />
            <Text style={[styles.eyebrow, { color: theme.primary }]}>
              PERSONALIZANDO TU INICIO
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>
            {ready
              ? "¡Todo listo para ti!"
              : "Buscando coincidencias de empleos para ti"}
          </Text>

          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {ready
              ? "Te llevamos a tus vacantes recomendadas..."
              : STATUS_MESSAGES[stepIndex]}
          </Text>
        </View>

        <View style={styles.loaderSlot}>
          {!ready ? (
            <Spinner size={24} strokeWidth={2.5} color={theme.primary} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  orbPrimary: {
    position: "absolute",
    top: -60,
    right: -60,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  orbSecondary: {
    position: "absolute",
    bottom: -40,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  center: {
    alignItems: "center",
    gap: 24,
    maxWidth: 360,
  },
  emblemWrap: {
    width: 112,
    height: 112,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    width: 108,
    height: 108,
    borderRadius: 54,
  },
  circle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#F06808",
    shadowOpacity: 0.32,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  textBlock: {
    alignItems: "center",
    gap: 10,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  eyebrow: {
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  title: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  loaderSlot: {
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});
