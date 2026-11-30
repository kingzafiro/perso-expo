import { useEmployerStore } from "@/stores/employer.store";

import { getEmployerPlanById } from "../types/employer.types";

export interface EmployerSubscriptionInfo {
  isAdmin: boolean;
  isAdminOnly: boolean;
  isEntitled: boolean;
  hasRealSubscription: boolean;
  isTrial: boolean;
  planName: string | null;
  billingCycleLabel: string;
  typeLabel: string | null;
  badgeLabel: string | null;
  detailLabel: string;
}

/**
 * Resume el estado de la suscripción de Perso Empresas para mostrarlo en "Tú".
 *
 * - Una cuenta administradora siempre tiene acceso.
 * - Una suscripción real (activa o en prueba) habilita el acceso y muestra su plan.
 * - Sin suscripción ni rol admin, la entrada permanece bloqueada.
 */
export function useEmployerSubscriptionInfo(): EmployerSubscriptionInfo {
  const subscription = useEmployerStore((state) => state.subscription);
  const hasAccess = useEmployerStore((state) => state.hasAccess);
  const isAdmin = useEmployerStore((state) => state.isAdmin);

  const isAdminUnlimited =
    isAdmin &&
    (!subscription ||
      subscription.productId === "perso_admin_unlimited" ||
      !subscription.hasAccess);

  const hasRealSubscription = hasAccess && !isAdminUnlimited;
  const isAdminOnly = isAdmin && !hasRealSubscription;
  const isEntitled = isAdmin || hasRealSubscription;

  const plan = getEmployerPlanById(subscription?.planId);
  const planName = plan?.name ?? null;
  const isTrial = hasRealSubscription && subscription?.status === "trialing";
  const billingCycleLabel =
    subscription?.billingCycle === "annual" ? "Anual" : "Mensual";
  const daysRemaining = subscription?.daysRemaining ?? 0;

  const typeLabel = isAdminOnly
    ? "Administrador"
    : hasRealSubscription
      ? isTrial
        ? `Prueba · ${planName ?? "Perso Pro"} (${daysRemaining}d)`
        : `${planName ?? "Perso Pro"} · ${billingCycleLabel}`
      : null;

  const badgeLabel = isAdminOnly
    ? "ADMIN"
    : hasRealSubscription
      ? isTrial
        ? `PRUEBA · ${planName ?? "Pro"}`
        : `PRO · ${planName ?? "Perso Pro"}`
      : null;

  const detailLabel = isAdminOnly
    ? "Acceso ilimitado a Perso Empresas"
    : hasRealSubscription
      ? isTrial
        ? daysRemaining > 0
          ? `Prueba activa · ${daysRemaining} día${daysRemaining === 1 ? "" : "s"} restante${daysRemaining === 1 ? "" : "s"}`
          : "Prueba activa"
        : "Gestiona vacantes y candidatos"
      : "Publica vacantes y gestiona candidatos";

  return {
    isAdmin,
    isAdminOnly,
    isEntitled,
    hasRealSubscription,
    isTrial,
    planName,
    billingCycleLabel,
    typeLabel,
    badgeLabel,
    detailLabel,
  };
}
