import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AuthSheetLayout } from "@/features/auth/components/AuthSheetLayout";
import { useBiometricStatus } from "@/features/auth/hooks/use-biometric-login";
import { ContractTypesEditor } from "@/features/profile/components/JobPreferencesEditors";
import {
  useFullProfile,
  useProfileMutations,
} from "@/features/profile/hooks/use-full-profile";
import { useTheme } from "@/hooks/use-theme";

export default function OnboardingTipoEmpleoScreen() {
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
    router.push("/(onboarding)/disponibilidad");
  };

  return (
    <AuthSheetLayout
      title="Tipo de empleo"
      subtitle="Selecciona las jornadas o modalidades de contrato que te interesan."
      showBackButton
      stepIndicator={{ current: 4, total: totalSteps }}
    >
      <View style={styles.container}>
        <ContractTypesEditor
          initialValue={profile?.preferencias_empleo?.tipos_contrato}
          loading={jobPreferences.isPending}
          error={jobPreferences.error}
          submitLabel="Continuar"
          onSave={(tipos_contrato) => {
            if (tipos_contrato.length === 0) {
              router.push("/(onboarding)/disponibilidad");
              return;
            }
            jobPreferences.mutate(
              { tipos_contrato },
              {
                onSuccess: () => {
                  router.push("/(onboarding)/disponibilidad");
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
