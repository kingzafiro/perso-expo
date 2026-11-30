import { BadgeCheck, CalendarCheck2, Check } from "lucide-react-native";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

import type { EmployerPlan } from "../types/employer.types";

interface SubscriptionSuccessModalProps {
  visible: boolean;
  plan: EmployerPlan | null;
  billingCycle: "monthly" | "annual";
  isTrial: boolean;
  trialDays?: number;
  /** Fecha (ya formateada) de fin de prueba o próxima renovación. */
  dateLabel: string | null;
  onContinue: () => void;
}

export function SubscriptionSuccessModal({
  visible,
  plan,
  billingCycle,
  isTrial,
  trialDays = 14,
  dateLabel,
  onContinue,
}: SubscriptionSuccessModalProps) {
  const theme = useTheme();
  const isDark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();

  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cycleLabel = billingCycle === "annual" ? "Anual" : "Mensual";

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onContinue}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBg,
              borderColor: theme.primaryBorder,
              marginBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
            <BadgeCheck size={34} color={theme.primary} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>
            {isTrial ? "¡Tu prueba gratis comenzó!" : "¡Ya estás suscrito!"}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Plan {plan?.name ?? "Perso Empresas"} · {cycleLabel}
          </Text>

          {dateLabel ? (
            <View
              style={[
                styles.datePill,
                {
                  backgroundColor: theme.primarySoft,
                  borderColor: theme.primaryBorder,
                },
              ]}
            >
              <CalendarCheck2 size={14} color={theme.primary} />
              <Text style={[styles.dateText, { color: theme.primary }]}>
                {isTrial
                  ? `${trialDays} días gratis · termina el ${dateLabel}`
                  : `Próxima renovación: ${dateLabel}`}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Tus beneficios
          </Text>
          <ScrollView
            style={styles.benefits}
            showsVerticalScrollIndicator={false}
          >
            {(plan?.features ?? []).map((feature) => (
              <View key={feature} style={styles.benefitRow}>
                <View
                  style={[
                    styles.checkWrap,
                    { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Check size={12} color={theme.primary} />
                </View>
                <Text style={[styles.benefitText, { color: theme.text }]}>
                  {feature}
                </Text>
              </View>
            ))}
          </ScrollView>

          <Text style={[styles.footnote, { color: theme.textSecondary }]}>
            Te enviamos el comprobante a tu correo. Puedes cancelar cuando
            quieras desde los ajustes de suscripciones de tu tienda.
          </Text>

          <Pressable
            onPress={onContinue}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.ctaText}>Empezar a contratar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 22,
    gap: 10,
    maxHeight: "86%",
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
  },
  datePill: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dateText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "800",
  },
  benefits: {
    flexGrow: 0,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 5,
  },
  checkWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  benefitText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  },
  cta: {
    minHeight: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.8,
  },
});
