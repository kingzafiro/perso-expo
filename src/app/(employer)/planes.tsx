import axios from "axios";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Crown, ExternalLink, ShieldCheck } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { useBilling } from "@/features/billing/hooks/use-billing";
import { getStoreProductId } from "@/features/billing/lib/revenuecat-client";
import { BillingCycleToggle } from "@/features/employer/components/BillingCycleToggle";
import { CompanyLogo } from "@/features/employer/components/CompanyLogo";
import { PlanCard } from "@/features/employer/components/PlanCard";
import { PurchaseModeToggle } from "@/features/employer/components/PurchaseModeToggle";
import { SubscriptionSuccessModal } from "@/features/employer/components/SubscriptionSuccessModal";
import { SubscriptionComplianceFooter } from "@/features/employer/components/SubscriptionComplianceFooter";
import { TrialHighlightBanner } from "@/features/employer/components/TrialHighlightBanner";
import {
  EMPLOYER_PLANS,
  getEmployerPlanById,
  type BillingCycle,
  type EmployerPlanId,
  type PurchaseMode,
} from "@/features/employer/types/employer.types";
import { SettingsHeader } from "@/features/settings/components/SettingsHeader";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { useEmployerStore } from "@/stores/employer.store";

function formatRenewalDate(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return date.toLocaleDateString("es-MX", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

function extractErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { mensaje?: string } | undefined;
    if (data?.mensaje) return data.mensaje;
  }
  return fallback;
}

export default function EmployerPlansScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const draft = useEmployerStore((state) => state.draft);
  const existingProfile = useEmployerStore((state) => state.profile);
  const subscription = useEmployerStore((state) => state.subscription);
  const hasAccess = useEmployerStore((state) => state.hasAccess);
  const isAdmin = useEmployerStore((state) => state.isAdmin);
  const sandboxEnabled = useEmployerStore((state) => state.sandboxEnabled);
  const syncFromServer = useEmployerStore((state) => state.syncFromServer);
  const saveProfileToServer = useEmployerStore(
    (state) => state.saveProfileToServer,
  );
  const syncSubscriptionWithServer = useEmployerStore(
    (state) => state.syncSubscriptionWithServer,
  );
  const activateSandboxTrial = useEmployerStore(
    (state) => state.activateSandboxTrial,
  );

  const {
    packagesByProductId,
    purchasePlan,
    restorePurchases,
    openManageSubscriptions,
    isNativeStoreReady,
  } = useBilling();

  useEffect(() => {
    void syncFromServer();
  }, [syncFromServer]);

  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    subscription?.billingCycle ?? "monthly",
  );
  const [selectedPlanId, setSelectedPlanId] = useState<EmployerPlanId>(
    subscription?.planId ?? "profesional",
  );
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>("trial");
  const [processing, setProcessing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    isTrial: boolean;
    dateLabel: string | null;
    planId: EmployerPlanId;
    cycle: BillingCycle;
  } | null>(null);

  const showSuccess = (isTrial: boolean, expirationDate?: string | null) => {
    const state = useEmployerStore.getState().subscription;
    const iso =
      expirationDate ??
      (isTrial
        ? (state?.trialEndsAt ?? state?.currentPeriodEnd)
        : state?.currentPeriodEnd);
    setSuccessInfo({
      isTrial,
      dateLabel: formatRenewalDate(iso),
      planId: selectedPlan.id,
      cycle: billingCycle,
    });
  };

  const isAdminUnlimited =
    isAdmin && subscription?.productId === "perso_admin_unlimited";
  const hasActiveSubscription = Boolean(
    hasAccess &&
      subscription &&
      subscription.hasAccess &&
      !isAdminUnlimited,
  );
  const activePlan = getEmployerPlanById(subscription?.planId);
  const activeCycleLabel =
    subscription?.billingCycle === "annual" ? "Anual" : "Mensual";
  const isCurrentSelection =
    hasActiveSubscription &&
    subscription?.planId === selectedPlanId &&
    subscription?.billingCycle === billingCycle;

  const selectedPlan =
    EMPLOYER_PLANS.find((p) => p.id === selectedPlanId) ?? EMPLOYER_PLANS[1];
  const directProductId = getStoreProductId(
    selectedPlan.id,
    billingCycle,
    true,
  );
  const directStorePackage = packagesByProductId[directProductId];
  const canOfferDirectPurchase =
    Boolean(directStorePackage) || (__DEV__ && !isNativeStoreReady);
  const effectivePurchaseMode: PurchaseMode = canOfferDirectPurchase
    ? purchaseMode
    : "trial";
  const isTrialCheckout =
    !hasActiveSubscription && effectivePurchaseMode === "trial";
  const isDirectCheckout =
    !hasActiveSubscription && effectivePurchaseMode === "direct";
  const selectedProductId = getStoreProductId(
    selectedPlan.id,
    billingCycle,
    isDirectCheckout,
  );
  const selectedStorePackage = packagesByProductId[selectedProductId];
  const displayPrice =
    billingCycle === "annual"
      ? selectedPlan.annualMonthlyPrice
      : selectedPlan.monthlyPrice;
  const formattedStorePrice = selectedStorePackage?.priceString
    ? `${selectedStorePackage.priceString}/${billingCycle === "annual" ? "año" : "mes"}`
    : `$${displayPrice.toFixed(2)} USD/mes${billingCycle === "annual" ? " (facturado anualmente)" : ""}`;

  const renewalDateLabel = formatRenewalDate(
    subscription?.status === "trialing"
      ? subscription?.trialEndsAt ?? subscription?.currentPeriodEnd
      : subscription?.currentPeriodEnd,
  );

  const companyName =
    existingProfile?.companyName || draft.companyName || "tu empresa";

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.08)";

  const exitToHome = () => {
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace("/(app)");
    }
  };

  const ensureCompanyProfileSaved = async () => {
    if (existingProfile?.id_empresa) return;
    await saveProfileToServer({
      selectedPlanId: selectedPlan.id,
      billingCycle,
    });
  };

  const runSandboxTrial = async () => {
    setProcessing(true);
    try {
      await ensureCompanyProfileSaved();
      await activateSandboxTrial(selectedPlan.id, billingCycle);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      showSuccess(true);
    } catch (error) {
      Alert.alert(
        "No se pudo activar la prueba",
        extractErrorMessage(
          error,
          "Verifica que la migración de base de datos esté aplicada.",
        ),
      );
    } finally {
      setProcessing(false);
    }
  };

  const runSandboxDirectPurchase = async () => {
    setProcessing(true);
    try {
      await ensureCompanyProfileSaved();
      const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000,
      ).toISOString();
      await syncSubscriptionWithServer({
        planId: selectedPlan.id,
        billingCycle,
        productId: directProductId,
        isTrial: false,
        expirationDate: expiresAt,
        platform: Platform.OS === "ios" ? "ios" : "android",
      });
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      showSuccess(false, expiresAt);
    } catch (error) {
      Alert.alert(
        "No se pudo simular la compra",
        extractErrorMessage(
          error,
          "Verifica que la migración de base de datos esté aplicada.",
        ),
      );
    } finally {
      setProcessing(false);
    }
  };

  const handlePurchase = async () => {
    if (processing) return;

    if (isDirectCheckout && !isNativeStoreReady) {
      if (__DEV__ && sandboxEnabled) {
        Alert.alert(
          "Compra directa en modo desarrollo",
          "La tienda real no está disponible en Expo Go. ¿Deseas simular una compra directa sin prueba para probar el flujo?",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Simular compra",
              onPress: () => {
                void runSandboxDirectPurchase();
              },
            },
          ],
        );
        return;
      }

      Alert.alert(
        "Compra inmediata no disponible",
        "La compra sin prueba requiere un Development Build o la app instalada desde App Store/Google Play. En Expo Go solo está disponible la prueba local.",
      );
      return;
    }

    if (isDirectCheckout && !directStorePackage) {
      Alert.alert(
        "Compra inmediata no disponible",
        `Para cobrar sin prueba necesitas configurar el producto ${directProductId} en App Store, Google Play y RevenueCat.`,
      );
      return;
    }

    setProcessing(true);

    try {
      await ensureCompanyProfileSaved();
      const outcome = await purchasePlan(selectedPlan.id, billingCycle, {
        skipTrial: isDirectCheckout,
      });

      if (outcome.cancelled) {
        return;
      }

      if (outcome.ok) {
        await syncSubscriptionWithServer({
          planId: selectedPlan.id,
          billingCycle,
          productId: outcome.productId,
          isTrial: outcome.isTrial,
          expirationDate: outcome.expirationDate,
          platform: Platform.OS === "ios" ? "ios" : "android",
        });

        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
        }

        showSuccess(Boolean(outcome.isTrial), outcome.expirationDate);
        return;
      }

      if (isDirectCheckout) {
        Alert.alert(
          "Compra inmediata no completada",
          outcome.mode === "sandbox-required" || outcome.mode === "unavailable"
            ? "La compra sin prueba requiere la tienda real (Development Build o app instalada). La prueba local de 14 días solo está disponible en el modo con prueba."
            : outcome.message ||
                "No fue posible completar el cobro en este momento.",
        );
        return;
      }

      if (__DEV__ && outcome.mode === "sandbox-required" && sandboxEnabled) {
        if (Platform.OS === "web") {
          await runSandboxTrial();
          return;
        }

        Alert.alert(
          "Modo prueba local (Expo Go)",
          "Las compras reales de App Store y Google Play se procesarán con RevenueCat al compilar tu Development Build.\n\n¿Deseas activar ahora la prueba gratis de 14 días en modo desarrollo para explorar Perso Empresas?",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Activar 14 días (prueba)",
              onPress: () => {
                void runSandboxTrial();
              },
            },
          ],
        );
        return;
      }

      Alert.alert(
        "Suscripción no completada",
        outcome.message ||
          "No fue posible iniciar tu suscripción en este momento.",
      );
    } catch (error) {
      Alert.alert(
        "No se pudo completar la compra",
        extractErrorMessage(
          error,
          "No pudimos completar la compra. Intenta de nuevo.",
        ),
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    setRestoring(true);

    try {
      const outcome = await restorePurchases();

      if (outcome.hasActiveEntitlement) {
        await syncSubscriptionWithServer({
          productId: outcome.productId,
          isTrial: outcome.isTrial,
          expirationDate: outcome.expirationDate,
          platform: Platform.OS === "ios" ? "ios" : "android",
        });
        Alert.alert("Compras restauradas", outcome.message, [
          {
            text: "Ir a Empresas",
            onPress: () => router.replace("/(app)/empresas"),
          },
        ]);
        return;
      }

      Alert.alert("Restaurar compras", outcome.message);
    } catch (error) {
      Alert.alert(
        "Error al restaurar",
        extractErrorMessage(error, "No fue posible restaurar tus compras."),
      );
    } finally {
      setRestoring(false);
    }
  };

  const handleSaveForLater = async () => {
    setProcessing(true);
    try {
      await ensureCompanyProfileSaved();
      exitToHome();
    } catch {
      exitToHome();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <SettingsHeader title="Planes y suscripción" />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 36, 56) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {hasActiveSubscription && activePlan ? (
          <View
            style={[
              styles.currentSubCard,
              {
                backgroundColor: isDark
                  ? "rgba(52, 199, 89, 0.11)"
                  : "rgba(52, 199, 89, 0.08)",
                borderColor: isDark
                  ? "rgba(52, 199, 89, 0.28)"
                  : "rgba(52, 199, 89, 0.24)",
              },
            ]}
          >
            <View style={styles.currentSubTop}>
              <View style={styles.currentSubIcon}>
                <Crown size={18} color="#FFFFFF" />
              </View>
              <View style={styles.flexOne}>
                <Text
                  style={[
                    styles.currentSubKicker,
                    { color: isDark ? "#4CD964" : "#1B7F37" },
                  ]}
                >
                  SUSCRIPCIÓN ACTUAL
                </Text>
                <Text style={[styles.currentSubTitle, { color: theme.text }]}>
                  Perso Pro · {activePlan.name} ({activeCycleLabel})
                </Text>
              </View>
              <View style={styles.currentSubStatusPill}>
                <Text style={styles.currentSubStatusText}>
                  {subscription?.status === "trialing"
                    ? `Prueba · ${subscription.daysRemaining}d`
                    : "Activa"}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.currentSubMeta, { color: theme.textSecondary }]}
            >
              {subscription?.status === "trialing"
                ? renewalDateLabel
                  ? `Tu prueba gratis termina el ${renewalDateLabel}.`
                  : "Prueba gratis activa."
                : subscription?.willRenew
                  ? renewalDateLabel
                    ? `Renovación automática el ${renewalDateLabel}.`
                    : "Renovación automática activa."
                  : renewalDateLabel
                    ? `Cancelada · Activa hasta el ${renewalDateLabel}.`
                    : "Suscripción activa."}
              {" "}
              {activePlan.maxActiveVacancies === null
                ? "Vacantes ilimitadas."
                : `Hasta ${activePlan.maxActiveVacancies} vacantes activas.`}
            </Text>

            <Pressable
              onPress={() => void openManageSubscriptions()}
              style={({ pressed }) => [
                styles.manageStoreBtn,
                {
                  backgroundColor: cardBg,
                  borderColor: cardBorder,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.manageStoreText, { color: theme.text }]}>
                Administrar suscripción en tienda
              </Text>
              <ExternalLink size={14} color={theme.textSecondary} />
            </Pressable>
          </View>
        ) : isAdminUnlimited ? (
          <View
            style={[
              styles.currentSubCard,
              {
                backgroundColor: theme.primarySoft,
                borderColor: theme.primaryBorder,
              },
            ]}
          >
            <View style={styles.currentSubTop}>
              <View
                style={[
                  styles.currentSubIcon,
                  { backgroundColor: theme.primary },
                ]}
              >
                <Crown size={18} color="#FFFFFF" />
              </View>
              <View style={styles.flexOne}>
                <Text
                  style={[styles.currentSubKicker, { color: theme.primary }]}
                >
                  CUENTA ADMINISTRADORA
                </Text>
                <Text style={[styles.currentSubTitle, { color: theme.text }]}>
                  Acceso ilimitado habilitado
                </Text>
              </View>
            </View>
            <Text
              style={[styles.currentSubMeta, { color: theme.textSecondary }]}
            >
              Tu cuenta tiene acceso de administrador a Perso Empresas. También
              puedes probar compras reales seleccionando cualquier plan abajo.
            </Text>
          </View>
        ) : isTrialCheckout ? (
          <TrialHighlightBanner trialDays={selectedPlan.trialDays} />
        ) : null}

        <View
          style={[
            styles.companySummary,
            {
              backgroundColor: cardBg,
              borderColor: cardBorder,
            },
          ]}
        >
          <CompanyLogo
            uri={existingProfile?.logoUrl}
            size={40}
            borderRadius={12}
          />
          <View style={styles.flexOne}>
            <Text
              style={[styles.companyName, { color: theme.text }]}
              numberOfLines={1}
            >
              {companyName}
            </Text>
            <Text
              style={[styles.companyMeta, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {[
                existingProfile?.industry || draft.industry,
                existingProfile?.city || draft.city,
              ]
                .filter(Boolean)
                .join(" · ") || "Perfil de empresa listo"}
            </Text>
          </View>
          <ShieldCheck size={18} color={theme.success} />
        </View>

        <BillingCycleToggle value={billingCycle} onChange={setBillingCycle} />

        {!hasActiveSubscription && canOfferDirectPurchase ? (
          <PurchaseModeToggle
            value={effectivePurchaseMode}
            onChange={setPurchaseMode}
            trialDays={selectedPlan.trialDays}
          />
        ) : null}

        <View style={styles.plansList}>
          {EMPLOYER_PLANS.map((plan) => {
            const productId = getStoreProductId(
              plan.id,
              billingCycle,
              isDirectCheckout,
            );
            const isPlanCurrent =
              hasActiveSubscription &&
              subscription?.planId === plan.id &&
              subscription?.billingCycle === billingCycle;
            return (
              <PlanCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                selected={selectedPlanId === plan.id}
                isCurrent={isPlanCurrent}
                hasActiveSubscription={hasActiveSubscription}
                showTrial={isTrialCheckout}
                storePackage={packagesByProductId[productId]}
                onSelect={() => setSelectedPlanId(plan.id)}
              />
            );
          })}
        </View>

        <View style={styles.actions}>
          <AppButton
            title={
              isCurrentSelection
                ? `Tu plan actual · ${selectedPlan.name}`
                : hasActiveSubscription
                  ? `Cambiar a ${selectedPlan.name}`
                  : isTrialCheckout
                    ? `Iniciar ${selectedPlan.trialDays} días gratis · ${selectedPlan.name}`
                    : `Comprar ahora · ${selectedPlan.name}`
            }
            disabled={isCurrentSelection}
            loading={processing}
            onPress={handlePurchase}
          />
          <Text style={[styles.afterTrialText, { color: theme.textSecondary }]}>
            {isCurrentSelection
              ? `Actualmente activo (${activeCycleLabel})`
              : hasActiveSubscription
                ? `Nuevo precio al cambiar: ${formattedStorePrice}`
                : isTrialCheckout
                  ? `Después de ${selectedPlan.trialDays} días: ${formattedStorePrice}`
                  : `Cobro hoy: ${formattedStorePrice}`}
          </Text>

          <SubscriptionComplianceFooter
            restoring={restoring}
            disabled={processing}
            trialDays={isTrialCheckout ? selectedPlan.trialDays : null}
            onRestore={handleRestore}
            onSaveForLater={handleSaveForLater}
          />
        </View>
      </ScrollView>

      <SubscriptionSuccessModal
        visible={successInfo !== null}
        plan={getEmployerPlanById(successInfo?.planId) ?? null}
        billingCycle={successInfo?.cycle ?? "monthly"}
        isTrial={successInfo?.isTrial ?? false}
        trialDays={selectedPlan.trialDays}
        dateLabel={successInfo?.dateLabel ?? null}
        onContinue={() => {
          // Una sola transición: volver a Empresas dentro de (app) en vez de
          // reemplazar la pantalla (evitaba el doble deslizamiento).
          router.dismissTo("/(app)/empresas");
          setSuccessInfo(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
  },

  companySummary: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  companyIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  flexOne: {
    flex: 1,
    gap: 2,
  },

  companyName: {
    fontSize: 15,
    fontWeight: "700",
  },

  companyMeta: {
    fontSize: 12.5,
  },

  plansList: {
    gap: 11,
  },

  actions: {
    gap: 8,
    marginTop: 4,
  },

  afterTrialText: {
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
  },

  currentSubCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },

  currentSubTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  currentSubIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#34C759",
    alignItems: "center",
    justifyContent: "center",
  },

  currentSubKicker: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },

  currentSubTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    letterSpacing: -0.25,
  },

  currentSubStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#34C759",
  },

  currentSubStatusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  currentSubMeta: {
    fontSize: 12.5,
    lineHeight: 18,
  },

  manageStoreBtn: {
    minHeight: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  manageStoreText: {
    fontSize: 13,
    fontWeight: "700",
  },

  pressed: {
    opacity: 0.72,
  },
});
