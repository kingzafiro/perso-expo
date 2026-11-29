import axios from "axios";
import * as Haptics from "expo-haptics";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  Check,
  MapPin,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppButton } from "@/components/ui/AppButton";
import { Spinner } from "@/components/ui/Spinner";
import { CompanyLogo } from "@/features/employer/components/CompanyLogo";
import {
  useMyCompanies,
  useRespondMyCompanyInvite,
} from "@/features/employer/hooks/use-employees";
import type { UserCompanyMembership } from "@/features/employer/types/employees.types";
import { SettingsHeader } from "@/features/settings/components/SettingsHeader";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

function extractErr(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as { mensaje?: string } | undefined)
      ?.mensaje;
    if (msg) return msg;
  }
  return fallback;
}

function formatDate(iso: string | null) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function MisEmpresasScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const {
    data: memberships = [],
    isLoading,
    isRefetching,
    refetch,
  } = useMyCompanies();
  const respondMutation = useRespondMyCompanyInvite();
  const [busyId, setBusyId] = useState<number | null>(null);

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.08)";

  const pendingInvites = memberships.filter((m) => m.estado === "invitado");
  const activeCompanies = memberships.filter((m) => m.estado === "activo");
  const pastItems = memberships.filter(
    (m) => m.estado !== "invitado" && m.estado !== "activo",
  );

  const executeAction = async (
    item: UserCompanyMembership,
    accion: "aceptar" | "rechazar",
  ) => {
    setBusyId(item.id_empresa_empleado);
    try {
      const res = await respondMutation.mutateAsync({
        idEmpresaEmpleado: item.id_empresa_empleado,
        accion,
      });
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      Alert.alert("Actualizado", res.mensaje);
    } catch (error) {
      Alert.alert(
        "No se pudo completar",
        extractErr(error, "Intenta nuevamente."),
      );
    } finally {
      setBusyId(null);
    }
  };

  const confirmAction = (
    item: UserCompanyMembership,
    accion: "aceptar" | "rechazar",
  ) => {
    const companyName = item.empresa?.nombre_comercial || "esta empresa";

    if (accion === "aceptar") {
      const msg = `Al aceptar te unirás a ${companyName} como "${item.puesto_nombre}" y la empresa podrá ver tu perfil y expediente de empleado.`;
      if (Platform.OS === "web") {
        if (typeof window !== "undefined" && window.confirm(msg)) {
          void executeAction(item, "aceptar");
        }
        return;
      }
      Alert.alert("Aceptar invitación", msg, [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Aceptar y unirme",
          onPress: () => void executeAction(item, "aceptar"),
        },
      ]);
      return;
    }

    const msg = `¿Seguro que deseas rechazar la invitación de ${companyName}? No tendrán acceso a tu información.`;
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(msg)) {
        void executeAction(item, "rechazar");
      }
      return;
    }
    Alert.alert("Rechazar invitación", msg, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Rechazar",
        style: "destructive",
        onPress: () => void executeAction(item, "rechazar"),
      },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <SettingsHeader title="Mi empresa e invitaciones" />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={theme.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loaderBox}>
            <Spinner size={26} strokeWidth={2.6} color={theme.primary} />
          </View>
        ) : memberships.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View
              style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}
            >
              <Building2 size={24} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Aún no tienes invitaciones de empresas
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Cuando una empresa te agregue como empleado usando tu correo o
              celular de Perso, recibirás una notificación y podrás aceptar aquí
              para unirte a su equipo.
            </Text>
          </View>
        ) : (
          <>
            {/* Invitaciones pendientes */}
            {pendingInvites.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  INVITACIONES PENDIENTES ({pendingInvites.length})
                </Text>

                {pendingInvites.map((item) => {
                  const busy = busyId === item.id_empresa_empleado;
                  return (
                    <View
                      key={item.id_empresa_empleado}
                      style={[
                        styles.card,
                        {
                          backgroundColor: cardBg,
                          borderColor: theme.primaryBorder,
                        },
                      ]}
                    >
                      <View style={styles.companyRow}>
                        <CompanyLogo
                          uri={item.empresa?.logo_url}
                          size={48}
                          borderRadius={14}
                        />
                        <View style={styles.companyTextCol}>
                          <View style={styles.companyNameRow}>
                            <Text
                              style={[
                                styles.companyName,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {item.empresa?.nombre_comercial || "Empresa"}
                            </Text>
                            {item.empresa?.verificada ? (
                              <BadgeCheck size={16} color="#34C759" />
                            ) : null}
                          </View>
                          {item.empresa?.ciudad ? (
                            <View style={styles.metaInline}>
                              <MapPin size={12} color={theme.textSecondary} />
                              <Text
                                style={[
                                  styles.metaText,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                {item.empresa.industria} · {item.empresa.ciudad}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>

                      <View
                        style={[
                          styles.positionBox,
                          { backgroundColor: theme.primarySoft },
                        ]}
                      >
                        <Briefcase size={15} color={theme.primary} />
                        <Text
                          style={[
                            styles.positionBoxText,
                            { color: theme.primary },
                          ]}
                        >
                          Puesto: {item.puesto_nombre}
                          {item.area ? ` · ${item.area}` : ""}
                        </Text>
                      </View>

                      {item.mensaje_invitacion ? (
                        <Text
                          style={[
                            styles.inviteMessage,
                            { color: theme.textSecondary },
                          ]}
                        >
                          “{item.mensaje_invitacion}”
                        </Text>
                      ) : null}

                      <View style={styles.inviteActions}>
                        <View style={styles.acceptWrap}>
                          <AppButton
                            title="Aceptar y unirme"
                            icon={<Check size={17} color="#FFFFFF" />}
                            loading={busy}
                            onPress={() => confirmAction(item, "aceptar")}
                          />
                        </View>
                        <Pressable
                          disabled={busy}
                          onPress={() => confirmAction(item, "rechazar")}
                          style={[
                            styles.rejectBtn,
                            { borderColor: "rgba(255, 59, 48, 0.35)" },
                          ]}
                        >
                          <X size={18} color="#FF3B30" />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Empresas donde eres empleado activo */}
            {activeCompanies.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  MI EQUIPO ACTUAL ({activeCompanies.length})
                </Text>

                {activeCompanies.map((item) => (
                  <View
                    key={item.id_empresa_empleado}
                    style={[
                      styles.card,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                    ]}
                  >
                    <View style={styles.companyRow}>
                      <CompanyLogo
                        uri={item.empresa?.logo_url}
                        size={48}
                        borderRadius={14}
                      />
                      <View style={styles.companyTextCol}>
                        <View style={styles.companyNameRow}>
                          <Text
                            style={[styles.companyName, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {item.empresa?.nombre_comercial || "Empresa"}
                          </Text>
                          {item.empresa?.verificada ? (
                            <BadgeCheck size={16} color="#34C759" />
                          ) : null}
                        </View>
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>
                            Empleado activo
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.positionBox,
                        { backgroundColor: theme.inputBackground },
                      ]}
                    >
                      <Briefcase size={15} color={theme.primary} />
                      <Text
                        style={[styles.positionBoxText, { color: theme.text }]}
                      >
                        {item.puesto_nombre}
                        {item.area ? ` · ${item.area}` : ""}
                      </Text>
                    </View>

                    {item.fecha_ingreso ? (
                      <View style={styles.metaInline}>
                        <Calendar size={13} color={theme.textSecondary} />
                        <Text
                          style={[
                            styles.metaText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Desde {formatDate(item.fecha_ingreso)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}

            {/* Historial */}
            {pastItems.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  HISTORIAL
                </Text>

                {pastItems.map((item) => (
                  <View
                    key={item.id_empresa_empleado}
                    style={[
                      styles.card,
                      styles.pastCard,
                      { backgroundColor: cardBg, borderColor: cardBorder },
                    ]}
                  >
                    <View style={styles.companyRow}>
                      <CompanyLogo
                        uri={item.empresa?.logo_url}
                        size={40}
                        borderRadius={12}
                      />
                      <View style={styles.companyTextCol}>
                        <Text
                          style={[styles.companyName, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {item.empresa?.nombre_comercial || "Empresa"}
                        </Text>
                        <Text
                          style={[
                            styles.metaText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {item.puesto_nombre} ·{" "}
                          {item.estado === "rechazado" ? "Rechazada" : "Baja"}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 120,
    gap: 18,
  },
  loaderBox: { paddingVertical: 48, alignItems: "center" },
  emptyCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: "center",
    gap: 9,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontWeight: "800", textAlign: "center" },
  emptyDesc: { fontSize: 13.5, lineHeight: 19.5, textAlign: "center" },
  sectionBlock: { gap: 10 },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  pastCard: { opacity: 0.78 },
  companyRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  companyTextCol: { flex: 1, gap: 4 },
  companyNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  companyName: { fontSize: 16.5, fontWeight: "800", flexShrink: 1 },
  metaInline: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 13 },
  positionBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  positionBoxText: { fontSize: 14, fontWeight: "700", flex: 1 },
  inviteMessage: { fontSize: 13.5, lineHeight: 19, fontStyle: "italic" },
  inviteActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  acceptWrap: { flex: 1 },
  rejectBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    backgroundColor: "rgba(255, 59, 48, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  activePill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(52, 199, 89, 0.14)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activePillText: { fontSize: 11.5, fontWeight: "700", color: "#34C759" },
});
