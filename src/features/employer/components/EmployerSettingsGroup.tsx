import { router } from "expo-router";
import { Building2, CreditCard, Shield } from "lucide-react-native";

import {
  SettingsGroup,
  SettingsRow,
} from "@/features/settings/components/SettingsGroup";
import { useEmployerStore } from "@/stores/employer.store";

import { useEmployerSubscriptionInfo } from "../hooks/use-employer-subscription";

/**
 * Entrada de Perso Empresas en la pestaña "Tú".
 *
 * - Con plan activo o cuenta administradora, la fila abre el área de empresa y
 *   muestra el tipo de plan del usuario.
 * - Sin acceso, la fila se muestra bloqueada y se ofrece un acceso aparte para
 *   ver planes y contratar, sin revelar el motivo del bloqueo.
 */
export function EmployerSettingsGroup() {
  const profile = useEmployerStore((state) => state.profile);
  const startEditFromProfile = useEmployerStore(
    (state) => state.startEditFromProfile,
  );
  const subscriptionInfo = useEmployerSubscriptionInfo();

  const companyName = profile?.companyName;
  const lockedSubtitle = companyName
    ? `${companyName} · Publica vacantes y gestiona candidatos`
    : "Publica vacantes y gestiona candidatos";

  const openPlans = () => {
    if (profile) {
      startEditFromProfile();
      router.push("/(employer)/planes");
      return;
    }

    router.push("/(employer)");
  };

  if (!subscriptionInfo.isEntitled) {
    return (
      <SettingsGroup title="Para empresas">
        <SettingsRow
          title="Perso Empresas"
          subtitle={lockedSubtitle}
          value="Ver planes"
          icon={<CreditCard size={18} color="#FFFFFF" />}
          iconBgColor="#2C2724"
          onPress={openPlans}
        />
      </SettingsGroup>
    );
  }

  const isAdminOnly = subscriptionInfo.isAdminOnly;
  const subtitle = isAdminOnly
    ? "Acceso ilimitado a Perso Empresas"
    : companyName
      ? `${companyName} · ${subscriptionInfo.detailLabel}`
      : subscriptionInfo.detailLabel;

  return (
    <SettingsGroup title="Para empresas">
      <SettingsRow
        title="Perso Empresas"
        subtitle={subtitle}
        value={subscriptionInfo.typeLabel ?? undefined}
        icon={
          isAdminOnly ? (
            <Shield size={18} color="#FFFFFF" />
          ) : (
            <Building2 size={18} color="#FFFFFF" />
          )
        }
        iconBgColor={isAdminOnly ? "#F06808" : "#34C759"}
        onPress={() => router.push("/(app)/empresas")}
      />
    </SettingsGroup>
  );
}
