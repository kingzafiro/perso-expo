import * as Haptics from "expo-haptics";
import {
  Briefcase,
  ChevronRight,
  Clock,
  Plus,
  Users,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Spinner } from "@/components/ui/Spinner";
import { EmployeeDetailModal } from "@/features/employer/components/EmployeeDetailModal";
import { InviteEmployeeModal } from "@/features/employer/components/InviteEmployeeModal";
import { ManagePositionsModal } from "@/features/employer/components/ManagePositionsModal";
import {
  useEmployerEmployees,
  useEmployerPositions,
} from "@/features/employer/hooks/use-employees";
import type { EmployeeMembershipStatus } from "@/features/employer/types/employees.types";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import {
  SettingsGroup,
  SettingsRow,
} from "@/features/settings/components/SettingsGroup";
import { SettingsHeader } from "@/features/settings/components/SettingsHeader";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { useEmployerStore } from "@/stores/employer.store";

type TabFilter = "activos" | "invitados" | "historial";

const STATUS_META: Record<
  EmployeeMembershipStatus,
  { label: string; color: string }
> = {
  activo: { label: "Activo", color: "#34C759" },
  invitado: { label: "Pendiente", color: "#FF9F0A" },
  rechazado: { label: "Rechazada", color: "#FF3B30" },
  cancelado: { label: "Cancelada", color: "#8E8E93" },
  baja: { label: "Baja", color: "#8E8E93" },
};

export default function TusEmpleadosEmpresaScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const hasAccess = useEmployerStore((state) => state.hasAccess);
  const isAdmin = useEmployerStore((state) => state.isAdmin);
  const canEnter = isAdmin || hasAccess;

  const {
    data: employees = [],
    isLoading: loadingEmployees,
    refetch: refetchEmployees,
  } = useEmployerEmployees(canEnter);
  const {
    data: positions = [],
    isLoading: loadingPositions,
    refetch: refetchPositions,
  } = useEmployerPositions(canEnter);

  const [tab, setTab] = useState<TabFilter>("activos");
  const [refreshing, setRefreshing] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [positionsOpen, setPositionsOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null,
  );

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.06)";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.08)";
  const segmentBg = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.07)";
  const segmentActiveBg = isDark ? "#2C2C2E" : "#FFFFFF";

  const counts = useMemo(() => {
    let activos = 0;
    let invitados = 0;
    let historial = 0;
    for (const emp of employees) {
      if (emp.estado === "activo") activos += 1;
      else if (emp.estado === "invitado") invitados += 1;
      else historial += 1;
    }
    return { activos, invitados, historial };
  }, [employees]);

  const filtered = useMemo(() => {
    if (tab === "activos") {
      return employees.filter((e) => e.estado === "activo");
    }
    if (tab === "invitados") {
      return employees.filter((e) => e.estado === "invitado");
    }
    return employees.filter(
      (e) => e.estado !== "activo" && e.estado !== "invitado",
    );
  }, [employees, tab]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchEmployees(), refetchPositions()]);
    } finally {
      setRefreshing(false);
    }
  };

  const openInviteModal = () => {
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setInviteOpen(true);
  };

  const isLoading = loadingEmployees || loadingPositions;

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <SettingsHeader
        title="Tus empleados"
        rightElement={
          <Pressable
            onPress={openInviteModal}
            hitSlop={8}
            style={({ pressed }) => [
              styles.headerAddBtn,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Agregar empleado"
          >
            <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
          </Pressable>
        }
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={theme.primary}
          />
        }
      >
        {/* Bloque de organización: Agregar empleado + Puestos (iOS Grouped Settings) */}
        <SettingsGroup>
          <SettingsRow
            title="Agregar empleado"
            subtitle="Invita a una persona registrada en Perso"
            icon={<Plus size={18} color="#FFFFFF" />}
            iconBgColor={theme.primary}
            showDivider
            onPress={openInviteModal}
          />
          <SettingsRow
            title="Puestos de la empresa"
            subtitle="Catálogo de puestos para tu organización"
            value={positions.length > 0 ? `${positions.length}` : "Crear"}
            icon={<Briefcase size={18} color="#FFFFFF" />}
            iconBgColor="#0A84FF"
            onPress={() => setPositionsOpen(true)}
          />
        </SettingsGroup>

        {/* Segmented Control estilo iOS nativo */}
        <View style={[styles.segmentedTrack, { backgroundColor: segmentBg }]}>
          {(
            [
              { key: "activos", label: `Activos (${counts.activos})` },
              { key: "invitados", label: `Pendientes (${counts.invitados})` },
              { key: "historial", label: `Historial (${counts.historial})` },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  if (Platform.OS !== "web") {
                    void Haptics.selectionAsync();
                  }
                  setTab(item.key);
                }}
                style={[
                  styles.segmentItem,
                  active && [
                    styles.segmentItemActive,
                    { backgroundColor: segmentActiveBg },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? theme.text : theme.textSecondary,
                      fontWeight: active ? "600" : "500",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Lista estilo Apple Contacts */}
        {isLoading ? (
          <View style={styles.loaderBox}>
            <Spinner size={24} strokeWidth={2.5} color={theme.primary} />
          </View>
        ) : filtered.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View
              style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}
            >
              {tab === "invitados" ? (
                <Clock size={22} color={theme.primary} />
              ) : (
                <Users size={22} color={theme.primary} />
              )}
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {tab === "activos"
                ? "Sin empleados activos"
                : tab === "invitados"
                  ? "Sin invitaciones pendientes"
                  : "Sin movimientos en el historial"}
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              {tab === "activos"
                ? "Agrega a tus colaboradores registrados en Perso y aparecerán aquí con su puesto e información."
                : tab === "invitados"
                  ? "Aquí verás a las personas que aún no responden su invitación."
                  : "Aquí aparecerán las bajas y las invitaciones canceladas o rechazadas."}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.listCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            {filtered.map((emp, idx) => {
              const name = emp.usuario?.nombre_completo || "Empleado";
              const initials = name.slice(0, 2).toUpperCase();
              const meta = STATUS_META[emp.estado];
              return (
                <View key={emp.id_empresa_empleado}>
                  <Pressable
                    onPress={() => {
                      if (Platform.OS !== "web") {
                        void Haptics.impactAsync(
                          Haptics.ImpactFeedbackStyle.Light,
                        );
                      }
                      setSelectedEmployeeId(emp.id_empresa_empleado);
                    }}
                    style={({ pressed }) => [
                      styles.empRow,
                      pressed && {
                        backgroundColor: isDark
                          ? "rgba(255, 255, 255, 0.05)"
                          : "rgba(23, 18, 14, 0.035)",
                      },
                    ]}
                  >
                    <ProfileAvatar
                      uri={emp.usuario?.foto_perfil}
                      initials={initials}
                      size={44}
                    />
                    <View style={styles.empTextBlock}>
                      <Text
                        style={[styles.empName, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      <Text
                        style={[
                          styles.empSub,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {emp.puesto_nombre}
                        {emp.area ? ` · ${emp.area}` : ""}
                      </Text>
                    </View>

                    {emp.estado !== "activo" ? (
                      <Text
                        style={[styles.statusCaption, { color: meta.color }]}
                      >
                        {meta.label}
                      </Text>
                    ) : null}

                    <ChevronRight size={17} color={theme.textMuted} />
                  </Pressable>

                  {idx < filtered.length - 1 ? (
                    <View
                      style={[
                        styles.rowDivider,
                        { backgroundColor: hairline },
                      ]}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal: Agregar empleado */}
      <Modal
        visible={inviteOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setInviteOpen(false)}
      >
        <InviteEmployeeModal
          positions={positions}
          onClose={() => setInviteOpen(false)}
          onSuccess={() => setTab("invitados")}
        />
      </Modal>

      {/* Modal: Puestos */}
      <Modal
        visible={positionsOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPositionsOpen(false)}
      >
        <ManagePositionsModal
          positions={positions}
          onClose={() => setPositionsOpen(false)}
        />
      </Modal>

      {/* Modal: Ficha del empleado */}
      <Modal
        visible={selectedEmployeeId !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedEmployeeId(null)}
      >
        <EmployeeDetailModal
          idEmpresaEmpleado={selectedEmployeeId}
          positions={positions}
          onClose={() => setSelectedEmployeeId(null)}
        />
      </Modal>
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
  headerAddBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentedTrack: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentItemActive: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: { fontSize: 12.5, letterSpacing: -0.1 },
  loaderBox: { paddingVertical: 48, alignItems: "center" },
  emptyCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 26,
    alignItems: "center",
    gap: 8,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyDesc: { fontSize: 13.5, lineHeight: 19, textAlign: "center" },
  listCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  empRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  empTextBlock: { flex: 1, gap: 2 },
  empName: { fontSize: 16, fontWeight: "600", letterSpacing: -0.2 },
  empSub: { fontSize: 13.5 },
  statusCaption: { fontSize: 12.5, fontWeight: "600" },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 70,
  },
  pressed: { opacity: 0.72 },
});
