import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthSheetLayout } from "@/features/auth/components/AuthSheetLayout";
import { useBiometricStatus } from "@/features/auth/hooks/use-biometric-login";
import { AddressEditor } from "@/features/profile/components/AddressEditor";
import {
  useFullProfile,
  useProfileMutations,
} from "@/features/profile/hooks/use-full-profile";

export default function OnboardingUbicacionScreen() {
  const { status: biometricStatus } = useBiometricStatus();
  const hasBiometricStep =
    biometricStatus.isSupported && !biometricStatus.isEnabled;
  const totalSteps = hasBiometricStep ? 8 : 7;

  const { data: profile } = useFullProfile();
  const { address } = useProfileMutations();
  const [scrollEnabled, setScrollEnabled] = useState(true);

  return (
    <AuthSheetLayout
      title="Tu ubicación"
      subtitle="Ubica tu dirección en el mapa para encontrar empleos cercanos a ti."
      showBackButton
      scrollEnabled={scrollEnabled}
      stepIndicator={{ current: 2, total: totalSteps }}
    >
      <View style={styles.container}>
        <AddressEditor
          initialValue={profile?.direccion}
          loading={address.isPending}
          error={address.error}
          onMapInteractionChange={(interacting) =>
            setScrollEnabled(!interacting)
          }
          onSave={(payload) => {
            address.mutate(payload, {
              onSuccess: () => {
                router.push("/(onboarding)/sueldo");
              },
            });
          }}
        />
      </View>
    </AuthSheetLayout>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", gap: 10 },
});
