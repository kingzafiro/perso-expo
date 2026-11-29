import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AuthSheetLayout } from "@/features/auth/components/AuthSheetLayout";
import { useBiometricStatus } from "@/features/auth/hooks/use-biometric-login";
import { ScheduleAvailabilityEditor } from "@/features/profile/components/JobPreferencesEditors";
import {
  useFullProfile,
  useProfileMutations,
} from "@/features/profile/hooks/use-full-profile";
import { useTheme } from "@/hooks/use-theme";

export default function OnboardingDisponibilidadScreen() {
  const theme = useTheme();
  const { status: biometricStatus } = useBiometricStatus();
  const hasBiometricStep =
    biometricStatus.isSupported && !biometricStatus.isEnabled;
  const totalSteps = hasBiometricStep ? 8 : 7;

  const { data: profile } = useFullProfile();
  const { jobPreferences } = useProfileMutations();

  const handleSkip = () => {
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.push("/(onboarding)/titulos");
  };

  return (
    <AuthSheetLayout
      title="Horario y turnos"
      subtitle="Indica tu horario ideal, turnos preferidos y si puedes comenzar de inmediato."
      showBackButton
      stepIndicator={{ current: 5, total: totalSteps }}
    >
      <View style={styles.container}>
        <ScheduleAvailabilityEditor
          initialValue={profile?.preferencias_empleo}
          loading={jobPreferences.isPending}
          error={jobPreferences.error}
          submitLabel="Continuar"
          onSave={(payload) => {
            jobPreferences.mutate(payload, {
              onSuccess: () => {
                router.push("/(onboarding)/titulos");
              },
            });
          }}
        />

        <Pressable
          onPress={handleSkip}
          disabled={jobPreferences.isPending}
          style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
        >
          <Text style={[styles.skipText, { color: theme.textSecondary }]}>
            Omitir por ahora
          </Text>
        </Pressable>
      </View>
    </AuthSheetLayout>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", gap: 10 },
  skipBtn: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  skipText: { fontSize: 15, fontWeight: "600" },
  pressed: { opacity: 0.65 },
});
