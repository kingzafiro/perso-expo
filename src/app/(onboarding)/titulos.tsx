import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AuthSheetLayout } from "@/features/auth/components/AuthSheetLayout";
import { useBiometricStatus } from "@/features/auth/hooks/use-biometric-login";
import { JobTitlesEditor } from "@/features/profile/components/JobPreferencesEditors";
import {
  useFullProfile,
  useProfileMutations,
} from "@/features/profile/hooks/use-full-profile";
import { useTheme } from "@/hooks/use-theme";

export default function OnboardingTitulosScreen() {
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
    router.push("/(onboarding)/notificaciones");
  };

  return (
    <AuthSheetLayout
      title="¿Qué empleos buscas?"
      subtitle="Agrega hasta 10 títulos de empleo para encontrar las mejores coincidencias para ti."
      showBackButton
      stepIndicator={{ current: 6, total: totalSteps }}
    >
      <View style={styles.container}>
        <JobTitlesEditor
          initialValue={profile?.preferencias_empleo?.titulos_empleo}
          loading={jobPreferences.isPending}
          error={jobPreferences.error}
          submitLabel="Continuar"
          onSave={(titulos_empleo) => {
            if (titulos_empleo.length === 0) {
              router.push("/(onboarding)/notificaciones");
              return;
            }
            jobPreferences.mutate(
              { titulos_empleo },
              {
                onSuccess: () => {
                  router.push("/(onboarding)/notificaciones");
                },
              },
            );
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
