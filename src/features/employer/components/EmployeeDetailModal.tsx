import axios from "axios";
import * as Haptics from "expo-haptics";
import {
  Award,
  Briefcase,
  Bus,
  Calendar,
  Car,
  Check,
  ChevronDown,
  Globe,
  Lock,
  Mail,
  MapPin,
  Motorbike,
  Phone,
  RefreshCw,
  Route,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import {
  DocumentViewerCard,
  type PreviewDocumentItem,
} from "@/components/ui/DocumentViewerCard";
import { Spinner } from "@/components/ui/Spinner";
import { CandidateDocumentRow } from "@/features/documents/components/DocumentVisuals";
import { InteractiveAddressMap } from "@/features/profile/components/InteractiveAddressMap";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

import {
  useCancelEmployerEmployeeInvite,
  useEmployerEmployeeProfile,
  useRequestEmployeeDocuments,
  useResendEmployerEmployeeInvite,
  useTerminateEmployerEmployee,
  useUpdateEmployerEmployeePosition,
} from "../hooks/use-employees";
import type {
  CompanyPosition,
  EmployeeMembershipStatus,
} from "../types/employees.types";
import { RequestDocumentsModal } from "./RequestDocumentsModal";

interface EmployeeDetailModalProps {
  idEmpresaEmpleado: number | null;
  positions: CompanyPosition[];
  onClose: () => void;
}

const STATUS_BADGE: Record<
  EmployeeMembershipStatus,
  { label: string; color: string; bg: string }
> = {
  activo: {
    label: "Activo",
    color: "#34C759",
    bg: "rgba(52, 199, 89, 0.14)",
  },
  invitado: {
    label: "Invitación pendiente",
    color: "#FF9F0A",
    bg: "rgba(255, 159, 10, 0.14)",
  },
  rechazado: {
    label: "Invitación rechazada",
    color: "#FF3B30",
    bg: "rgba(255, 59, 48, 0.14)",
  },
  cancelado: {
    label: "Cancelada",
    color: "#8E8E93",
    bg: "rgba(142, 142, 147, 0.16)",
  },
  baja: {
    label: "Baja",
    color: "#8E8E93",
    bg: "rgba(142, 142, 147, 0.16)",
  },
};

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

export function EmployeeDetailModal({
  idEmpresaEmpleado,
  positions,
  onClose,
}: EmployeeDetailModalProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { data, isLoading, isRefetching, error, refetch } =
    useEmployerEmployeeProfile(idEmpresaEmpleado);

  const updatePosMutation = useUpdateEmployerEmployeePosition();
  const resendMutation = useResendEmployerEmployeeInvite();
  const cancelMutation = useCancelEmployerEmployeeInvite();
  const terminateMutation = useTerminateEmployerEmployee();
  const requestDocsMutation = useRequestEmployeeDocuments(idEmpresaEmpleado);

  const [positionMenuOpen, setPositionMenuOpen] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [preselectedDoc, setPreselectedDoc] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentItem | null>(null);

  if (!idEmpresaEmpleado) return null;

  const sheetBg = isDark ? "#000000" : "#F2F2F7";
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(118, 118, 128, 0.1)";

  const emp = data?.empleado;
  const perfil = data?.perfil;
  const direccion = perfil?.direccion ?? null;
  const info = perfil?.informacion ?? null;
  const empleo = perfil?.empleo ?? null;
  const experiencias = perfil?.experiencias ?? [];
  const documentos = data?.documentos ?? [];
  const cv = data?.cv ?? null;
  const commute = data?.ubicacion_traslado ?? null;

  const badge = emp ? STATUS_BADGE[emp.estado] : null;
  const displayName = emp?.usuario?.nombre_completo || "Empleado";
  const initials = displayName.slice(0, 2).toUpperCase();

  const employeeCoords = commute?.candidato
    ? { lat: commute.candidato.lat, lng: commute.candidato.lng }
    : direccion?.latitud != null && direccion?.longitud != null
      ? { lat: direccion.latitud, lng: direccion.longitud }
      : null;
  const companyCoords = commute?.empresa
    ? { lat: commute.empresa.lat, lng: commute.empresa.lng }
    : null;

  const uploadedDocsCount = documentos.filter((d) => d.subido).length;
  const missingDocsCount =
    documentos.filter((d) => !d.subido).length + (cv?.subido ? 0 : 1);

  const handleOpenDocument = (
    url: string | null,
    title: string,
    format?: "pdf" | "image",
  ) => {
    if (!url) return;
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setPreviewDoc({ url, title, format });
  };

  const handleRequestSubmit = async (payload: {
    documentos: string[];
    mensaje?: string;
  }) => {
    try {
      const res = await requestDocsMutation.mutateAsync(payload);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      setRequestModalOpen(false);
      setPreselectedDoc(null);
      Alert.alert("Solicitud enviada", res.mensaje);
    } catch (err) {
      Alert.alert(
        "No se pudo enviar",
        extractErr(err, "Intenta enviar la solicitud nuevamente."),
      );
    }
  };

  const handleChangePosition = async (nextId: number) => {
    if (!emp || nextId === emp.id_puesto) {
      setPositionMenuOpen(false);
      return;
    }

    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setPositionMenuOpen(false);
    try {
      await updatePosMutation.mutateAsync({
        idEmpresaEmpleado: emp.id_empresa_empleado,
        id_puesto: nextId,
      });
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
    } catch (err) {
      Alert.alert(
        "No se pudo cambiar el puesto",
        extractErr(err, "Intenta nuevamente."),
      );
    }
  };

  const handleResend = async () => {
    if (!emp) return;
    try {
      const res = await resendMutation.mutateAsync(emp.id_empresa_empleado);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      Alert.alert("Listo", res.mensaje);
    } catch (err) {
      Alert.alert(
        "No se pudo reenviar",
        extractErr(err, "Intenta nuevamente."),
      );
    }
  };

  const executeCancel = async () => {
    if (!emp) return;
    try {
      await cancelMutation.mutateAsync(emp.id_empresa_empleado);
      onClose();
    } catch (err) {
      Alert.alert(
        "No se pudo cancelar",
        extractErr(err, "Intenta nuevamente."),
      );
    }
  };

  const handleCancelInvite = () => {
    if (!emp) return;
    const msg = `¿Seguro que quieres cancelar la invitación pendiente para ${displayName}?`;
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(msg)) {
        void executeCancel();
      }
      return;
    }
    Alert.alert("Cancelar invitación", msg, [
      { text: "Volver", style: "cancel" },
      {
        text: "Cancelar invitación",
        style: "destructive",
        onPress: () => void executeCancel(),
      },
    ]);
  };

  const executeTerminate = async () => {
    if (!emp) return;
    try {
      await terminateMutation.mutateAsync({
        idEmpresaEmpleado: emp.id_empresa_empleado,
      });
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
      }
      onClose();
    } catch (err) {
      Alert.alert(
        "No se pudo dar de baja",
        extractErr(err, "Intenta nuevamente."),
      );
    }
  };

  const handleTerminate = () => {
    if (!emp) return;
    const msg = `¿Seguro que quieres dar de baja a ${displayName} de tu empresa?`;
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(msg)) {
        void executeTerminate();
      }
      return;
    }
    Alert.alert("Dar de baja", msg, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Dar de baja",
        style: "destructive",
        onPress: () => void executeTerminate(),
      },
    ]);
  };

  const fullAddress = direccion
    ? [
        [direccion.calle, direccion.numero].filter(Boolean).join(" "),
        direccion.colonia,
        direccion.municipio,
        direccion.estado,
        direccion.cp ? `C.P. ${direccion.cp}` : "",
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const canEditPosition =
    Boolean(emp) &&
    (emp?.estado === "activo" || emp?.estado === "invitado") &&
    positions.length > 0;

  return (
    <View style={[styles.screen, { backgroundColor: sheetBg }]}>
      {/* Nav bar estilo iOS */}
      <View
        style={[
          styles.navBar,
          {
            paddingTop:
              Platform.OS === "ios" ? 14 : Math.max(insets.top + 8, 14),
            borderBottomColor: hairline,
          },
        ]}
      >
        <View style={styles.navSideLeft} />
        <Text style={[styles.navTitle, { color: theme.text }]}>Empleado</Text>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [
            styles.navSideRight,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.navDoneText, { color: theme.primary }]}>
            Listo
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <Spinner size={26} strokeWidth={2.5} color={theme.primary} />
        </View>
      ) : error || !emp ? (
        <View style={styles.centerBox}>
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            {extractErr(error, "No fue posible cargar la información.")}
          </Text>
          <AppButton title="Reintentar" onPress={() => void refetch()} />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 36, 48) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={theme.primary}
            />
          }
        >
          {/* Cabecera centrada estilo Apple Contacts */}
          <View style={styles.heroCenter}>
            <ProfileAvatar
              uri={emp.usuario?.foto_perfil}
              initials={initials}
              size={82}
            />
            <Text style={[styles.heroName, { color: theme.text }]}>
              {displayName}
            </Text>
            <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
              {emp.puesto_nombre}
              {emp.area ? ` · ${emp.area}` : ""}
            </Text>
            {badge ? (
              <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusPillText, { color: badge.color }]}>
                  {badge.label}
                </Text>
              </View>
            ) : null}

            {/* Acciones rápidas de contacto estilo iOS Contacts */}
            {data.expediente_disponible &&
            (perfil?.usuario.celular || perfil?.usuario.email) ? (
              <View style={styles.quickActionsRow}>
                {perfil?.usuario.celular ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(`tel:${perfil.usuario.celular}`)
                    }
                    style={({ pressed }) => [
                      styles.quickActionCard,
                      { backgroundColor: cardBg },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Phone size={18} color={theme.primary} />
                    <Text
                      style={[
                        styles.quickActionLabel,
                        { color: theme.primary },
                      ]}
                    >
                      Llamar
                    </Text>
                  </Pressable>
                ) : null}

                {perfil?.usuario.email ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(`mailto:${perfil.usuario.email}`)
                    }
                    style={({ pressed }) => [
                      styles.quickActionCard,
                      { backgroundColor: cardBg },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Mail size={18} color={theme.primary} />
                    <Text
                      style={[
                        styles.quickActionLabel,
                        { color: theme.primary },
                      ]}
                    >
                      Correo
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* Grupo: Organización / Puesto */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              ORGANIZACIÓN
            </Text>
            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              <Pressable
                disabled={!canEditPosition}
                onPress={() => {
                  if (Platform.OS !== "web") {
                    void Haptics.selectionAsync();
                  }
                  setPositionMenuOpen((prev) => !prev);
                }}
                style={({ pressed }) => [
                  styles.kvRow,
                  canEditPosition && pressed && { backgroundColor: subtleFill },
                ]}
              >
                <View style={styles.kvLeft}>
                  <Briefcase size={16} color={theme.primary} />
                  <Text style={[styles.kvLabel, { color: theme.text }]}>
                    Puesto
                  </Text>
                </View>
                <View style={styles.kvRight}>
                  {updatePosMutation.isPending ? (
                    <Spinner size={15} strokeWidth={2.2} color={theme.primary} />
                  ) : (
                    <Text
                      style={[styles.kvValue, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {emp.puesto_nombre}
                    </Text>
                  )}
                  {canEditPosition ? (
                    <View
                      style={[
                        styles.chevronBox,
                        positionMenuOpen && styles.chevronUp,
                      ]}
                    >
                      <ChevronDown size={16} color={theme.textMuted} />
                    </View>
                  ) : null}
                </View>
              </Pressable>

              {positionMenuOpen && canEditPosition ? (
                <View
                  style={{
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: hairline,
                  }}
                >
                  {positions.map((pos, idx) => {
                    const selected = pos.id_puesto === emp.id_puesto;
                    return (
                      <View key={pos.id_puesto}>
                        <Pressable
                          onPress={() => void handleChangePosition(pos.id_puesto)}
                          style={({ pressed }) => [
                            styles.optionRow,
                            pressed && { backgroundColor: subtleFill },
                          ]}
                        >
                          <View style={styles.optionTextCol}>
                            <Text
                              style={[
                                styles.optionTitle,
                                {
                                  color: selected ? theme.primary : theme.text,
                                },
                              ]}
                            >
                              {pos.nombre}
                            </Text>
                            {pos.area ? (
                              <Text
                                style={[
                                  styles.optionSub,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                {pos.area}
                              </Text>
                            ) : null}
                          </View>
                          {selected ? (
                            <Check
                              size={17}
                              color={theme.primary}
                              strokeWidth={2.5}
                            />
                          ) : null}
                        </Pressable>
                        {idx < positions.length - 1 ? (
                          <View
                            style={[
                              styles.insetDivider,
                              { backgroundColor: hairline },
                            ]}
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {emp.area ? (
                <>
                  <View
                    style={[styles.insetDivider, { backgroundColor: hairline }]}
                  />
                  <View style={styles.kvRow}>
                    <Text style={[styles.kvLabel, { color: theme.text }]}>
                      Área
                    </Text>
                    <Text
                      style={[styles.kvValue, { color: theme.textSecondary }]}
                    >
                      {emp.area}
                    </Text>
                  </View>
                </>
              ) : null}

              {emp.fecha_ingreso || emp.fecha_invitacion ? (
                <>
                  <View
                    style={[styles.insetDivider, { backgroundColor: hairline }]}
                  />
                  <View style={styles.kvRow}>
                    <Text style={[styles.kvLabel, { color: theme.text }]}>
                      {emp.fecha_ingreso ? "Fecha de ingreso" : "Invitado el"}
                    </Text>
                    <Text
                      style={[styles.kvValue, { color: theme.textSecondary }]}
                    >
                      {formatDate(emp.fecha_ingreso || emp.fecha_invitacion)}
                    </Text>
                  </View>
                </>
              ) : null}

              {emp.fecha_baja ? (
                <>
                  <View
                    style={[styles.insetDivider, { backgroundColor: hairline }]}
                  />
                  <View style={styles.kvRow}>
                    <Text style={[styles.kvLabel, { color: theme.text }]}>
                      Fecha de baja
                    </Text>
                    <Text style={[styles.kvValue, { color: "#FF3B30" }]}>
                      {formatDate(emp.fecha_baja)}
                    </Text>
                  </View>
                </>
              ) : null}
            </View>
          </View>

          {!data.expediente_disponible ? (
            <>
              <View style={styles.section}>
                <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                  <View style={styles.lockedRow}>
                    <Lock size={17} color={theme.textSecondary} />
                    <Text
                      style={[
                        styles.lockedText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {emp.estado === "invitado"
                        ? "Su información completa y documentos estarán disponibles en cuanto acepte tu invitación."
                        : "El expediente completo solo está disponible mientras el empleado esté activo."}
                    </Text>
                  </View>
                </View>
              </View>

              {emp.estado === "invitado" ? (
                <View style={styles.section}>
                  <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                    <Pressable
                      onPress={() => void handleResend()}
                      disabled={resendMutation.isPending}
                      style={({ pressed }) => [
                        styles.actionRow,
                        pressed && { backgroundColor: subtleFill },
                      ]}
                    >
                      {resendMutation.isPending ? (
                        <Spinner
                          size={16}
                          strokeWidth={2.2}
                          color={theme.primary}
                        />
                      ) : (
                        <>
                          <RefreshCw size={16} color={theme.primary} />
                          <Text
                            style={[
                              styles.actionRowText,
                              { color: theme.primary },
                            ]}
                          >
                            Reenviar invitación
                          </Text>
                        </>
                      )}
                    </Pressable>
                    <View
                      style={[
                        styles.insetDivider,
                        { backgroundColor: hairline },
                      ]}
                    />
                    <Pressable
                      onPress={handleCancelInvite}
                      disabled={cancelMutation.isPending}
                      style={({ pressed }) => [
                        styles.actionRow,
                        pressed && { backgroundColor: subtleFill },
                      ]}
                    >
                      <Text
                        style={[styles.actionRowText, { color: "#FF3B30" }]}
                      >
                        Cancelar invitación
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </>
          ) : (
            <>
              {/* Grupo: Información de contacto */}
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  INFORMACIÓN DE CONTACTO
                </Text>
                <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                  {perfil?.usuario.email ? (
                    <Pressable
                      onPress={() =>
                        void Linking.openURL(`mailto:${perfil.usuario.email}`)
                      }
                      style={({ pressed }) => [
                        styles.detailRow,
                        pressed && { backgroundColor: subtleFill },
                      ]}
                    >
                      <Text
                        style={[
                          styles.detailCaption,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Correo electrónico
                      </Text>
                      <Text
                        style={[styles.detailValue, { color: theme.primary }]}
                      >
                        {perfil.usuario.email}
                      </Text>
                    </Pressable>
                  ) : null}

                  {perfil?.usuario.celular ? (
                    <>
                      <View
                        style={[
                          styles.insetDivider,
                          { backgroundColor: hairline },
                        ]}
                      />
                      <Pressable
                        onPress={() =>
                          void Linking.openURL(`tel:${perfil.usuario.celular}`)
                        }
                        style={({ pressed }) => [
                          styles.detailRow,
                          pressed && { backgroundColor: subtleFill },
                        ]}
                      >
                        <Text
                          style={[
                            styles.detailCaption,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Teléfono
                        </Text>
                        <Text
                          style={[styles.detailValue, { color: theme.primary }]}
                        >
                          {perfil.usuario.celular}
                        </Text>
                      </Pressable>
                    </>
                  ) : null}

                  {fullAddress ? (
                    <>
                      <View
                        style={[
                          styles.insetDivider,
                          { backgroundColor: hairline },
                        ]}
                      />
                      <View style={styles.detailRow}>
                        <Text
                          style={[
                            styles.detailCaption,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Domicilio
                        </Text>
                        <Text
                          style={[styles.detailValue, { color: theme.text }]}
                        >
                          {fullAddress}
                        </Text>
                      </View>
                    </>
                  ) : null}
                </View>
              </View>

              {/* Sobre mí */}
              {info?.historia?.trim() ? (
                <View style={styles.section}>
                  <Text
                    style={[
                      styles.sectionHeader,
                      { color: theme.textSecondary },
                    ]}
                  >
                    SOBRE MÍ
                  </Text>
                  <View
                    style={[
                      styles.groupCard,
                      styles.paddedCard,
                      { backgroundColor: cardBg },
                    ]}
                  >
                    <Text
                      style={[styles.paragraph, { color: theme.textSecondary }]}
                    >
                      {info.historia.trim()}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Ubicación y traslado (mismo mapa y tiempos que perfil de candidato) */}
              {direccion ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text
                      style={[
                        styles.sectionHeader,
                        { color: theme.textSecondary },
                      ]}
                    >
                      UBICACIÓN Y TRASLADO
                    </Text>
                    {commute ? (
                      <View
                        style={[
                          styles.distanceChip,
                          {
                            backgroundColor: theme.primarySoft,
                            borderColor: theme.primaryBorder,
                          },
                        ]}
                      >
                        <Route size={12.5} color={theme.primary} />
                        <Text
                          style={[
                            styles.distanceChipText,
                            { color: theme.primary },
                          ]}
                        >
                          {commute.distancia_texto}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.groupCard,
                      styles.paddedCard,
                      { backgroundColor: cardBg },
                    ]}
                  >
                    {employeeCoords ? (
                      <InteractiveAddressMap
                        coords={employeeCoords}
                        secondaryCoords={companyCoords}
                        primaryLabel="Empleado"
                        secondaryLabel="Tu empresa"
                        distanceBadge={
                          commute
                            ? `${commute.distancia_texto} de tu empresa`
                            : undefined
                        }
                        showRouteLine
                        height={162}
                        readOnly
                      />
                    ) : null}

                    <View style={styles.addressMetaRow}>
                      <View
                        style={[
                          styles.addressIconBox,
                          { backgroundColor: theme.primarySoft },
                        ]}
                      >
                        <MapPin size={16} color={theme.primary} />
                      </View>
                      <View style={styles.flexOne}>
                        <Text
                          style={[styles.addressPrimary, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {[direccion.colonia, direccion.municipio]
                            .filter(Boolean)
                            .join(", ") || direccion.estado}
                        </Text>
                        <Text
                          style={[
                            styles.addressSecondary,
                            { color: theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {[
                            direccion.estado,
                            direccion.cp ? `C.P. ${direccion.cp}` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>
                    </View>

                    {commute ? (
                      <>
                        <View style={styles.commuteGrid}>
                          <View
                            style={[
                              styles.commuteTile,
                              {
                                backgroundColor: theme.inputBackground,
                                borderColor: theme.inputBorder,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.commuteIconBox,
                                { backgroundColor: theme.primarySoft },
                              ]}
                            >
                              <Car size={16} color={theme.primary} />
                            </View>
                            <Text
                              style={[
                                styles.commuteTime,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {commute.tiempos.carro.texto}
                            </Text>
                            <Text
                              style={[
                                styles.commuteLabel,
                                { color: theme.textSecondary },
                              ]}
                            >
                              Carro
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.commuteTile,
                              {
                                backgroundColor: theme.inputBackground,
                                borderColor: theme.inputBorder,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.commuteIconBox,
                                { backgroundColor: "rgba(52, 199, 89, 0.14)" },
                              ]}
                            >
                              <Motorbike size={16} color="#34C759" />
                            </View>
                            <Text
                              style={[
                                styles.commuteTime,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {commute.tiempos.moto.texto}
                            </Text>
                            <Text
                              style={[
                                styles.commuteLabel,
                                { color: theme.textSecondary },
                              ]}
                            >
                              Moto
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.commuteTile,
                              {
                                backgroundColor: theme.inputBackground,
                                borderColor: theme.inputBorder,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.commuteIconBox,
                                { backgroundColor: "rgba(10, 132, 255, 0.14)" },
                              ]}
                            >
                              <Bus size={16} color="#0A84FF" />
                            </View>
                            <Text
                              style={[
                                styles.commuteTime,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {commute.tiempos.transporte_publico.texto}
                            </Text>
                            <Text
                              style={[
                                styles.commuteLabel,
                                { color: theme.textSecondary },
                              ]}
                              numberOfLines={1}
                            >
                              Transporte
                            </Text>
                          </View>
                        </View>

                        <Text
                          style={[
                            styles.mapLegendText,
                            { color: theme.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          Destino: {commute.empresa.etiqueta}
                        </Text>
                      </>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {/* Currículum (CV) */}
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  CURRÍCULUM (CV)
                </Text>
                {cv?.subido && cv.url ? (
                  <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                    <CandidateDocumentRow
                      tipo="cv"
                      title={cv.etiqueta || "Currículum Vitae (CV)"}
                      subtitle="Disponible · Toca para abrir"
                      state="available"
                      onPress={() =>
                        handleOpenDocument(
                          cv.url,
                          cv.etiqueta || "Currículum (CV)",
                          "pdf",
                        )
                      }
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.groupCard,
                      styles.paddedCard,
                      { backgroundColor: cardBg },
                    ]}
                  >
                    <View style={styles.missingRow}>
                      <View style={styles.missingHeaderRow}>
                        <Lock size={15} color={theme.textMuted} />
                        <Text
                          style={[
                            styles.emptyLine,
                            { color: theme.textSecondary },
                          ]}
                        >
                          El empleado aún no ha cargado su CV en Perso.
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setPreselectedDoc("cv");
                          setRequestModalOpen(true);
                        }}
                        style={({ pressed }) => [
                          styles.smallCta,
                          { backgroundColor: theme.primarySoft },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.smallCtaText,
                            { color: theme.primary },
                          ]}
                        >
                          Pedirle que suba su CV
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>

              {/* Formación e idiomas */}
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  FORMACIÓN E IDIOMAS
                </Text>
                <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                  {info?.universidad || info?.titulo || info?.inglesNivel ? (
                    <>
                      {info.universidad ? (
                        <View style={styles.detailRow}>
                          <Text
                            style={[
                              styles.detailCaption,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Universidad / Institución
                          </Text>
                          <Text
                            style={[styles.detailValue, { color: theme.text }]}
                          >
                            {info.universidad}
                          </Text>
                        </View>
                      ) : null}

                      {info.titulo ? (
                        <>
                          {info.universidad ? (
                            <View
                              style={[
                                styles.insetDivider,
                                { backgroundColor: hairline },
                              ]}
                            />
                          ) : null}
                          <View style={styles.detailRow}>
                            <Text
                              style={[
                                styles.detailCaption,
                                { color: theme.textSecondary },
                              ]}
                            >
                              Título o carrera
                            </Text>
                            <Text
                              style={[
                                styles.detailValue,
                                { color: theme.text },
                              ]}
                            >
                              {info.titulo}
                            </Text>
                          </View>
                        </>
                      ) : null}

                      {info.inglesNivel ? (
                        <>
                          {info.universidad || info.titulo ? (
                            <View
                              style={[
                                styles.insetDivider,
                                { backgroundColor: hairline },
                              ]}
                            />
                          ) : null}
                          <View style={styles.detailRow}>
                            <Text
                              style={[
                                styles.detailCaption,
                                { color: theme.textSecondary },
                              ]}
                            >
                              Nivel de inglés
                            </Text>
                            <View style={styles.englishRow}>
                              <Globe size={14} color={theme.primary} />
                              <Text
                                style={[
                                  styles.detailValue,
                                  { color: theme.text },
                                ]}
                              >
                                Nivel {info.inglesNivel}
                              </Text>
                              {info.certificado ? (
                                <View style={styles.certPill}>
                                  <Award size={12} color="#34C759" />
                                  <Text style={styles.certPillText}>
                                    Certificado
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        </>
                      ) : null}
                    </>
                  ) : (
                    <View style={styles.detailRow}>
                      <Text
                        style={[
                          styles.emptyLine,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Sin información académica registrada todavía.
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Trayectoria y experiencia */}
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
                >
                  TRAYECTORIA Y EXPERIENCIA
                </Text>
                <View
                  style={[
                    styles.groupCard,
                    styles.paddedCard,
                    { backgroundColor: cardBg },
                  ]}
                >
                  {empleo?.empresa || empleo?.puesto ? (
                    <View
                      style={[
                        styles.lastJobBox,
                        {
                          backgroundColor: theme.inputBackground,
                          borderColor: theme.inputBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.quoteLabel, { color: theme.textMuted }]}
                      >
                        ÚLTIMO EMPLEO
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {[empleo.puesto, empleo.empresa]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                      {empleo.tiempo ? (
                        <Text
                          style={[
                            styles.detailSubValue,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Duración: {empleo.tiempo}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}

                  {empleo?.empleos ? (
                    <View style={styles.kvBlock}>
                      <Text
                        style={[
                          styles.detailCaption,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Áreas de interés
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {empleo.empleos}
                      </Text>
                    </View>
                  ) : null}

                  {experiencias.length > 0 ? (
                    <View style={styles.timeline}>
                      <Text
                        style={[
                          styles.detailCaption,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Experiencia por años
                      </Text>
                      {experiencias.map((exp) => (
                        <View
                          key={exp.id}
                          style={[
                            styles.timelineItem,
                            { borderLeftColor: theme.primary },
                          ]}
                        >
                          <View style={styles.inlineMeta}>
                            <Calendar size={12} color={theme.primary} />
                            <Text
                              style={[
                                styles.timelineYears,
                                { color: theme.primary },
                              ]}
                            >
                              {[exp.year_one, exp.year_two]
                                .filter(Boolean)
                                .join(" – ") || "Periodo"}
                            </Text>
                          </View>
                          <Text
                            style={[styles.timelineDesc, { color: theme.text }]}
                          >
                            {exp.experiencia}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : !empleo?.empresa && !empleo?.puesto ? (
                    <Text
                      style={[styles.emptyLine, { color: theme.textSecondary }]}
                    >
                      El empleado aún no ha agregado historial de experiencia.
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Documentos oficiales (si no tiene documentos, bloqueados + solicitar que suba) */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text
                    style={[
                      styles.sectionHeader,
                      { color: theme.textSecondary },
                    ]}
                  >
                    DOCUMENTOS OFICIALES
                  </Text>
                  <Text
                    style={[
                      styles.sectionCount,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {uploadedDocsCount}/{documentos.length} cargados
                  </Text>
                </View>

                <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                  {documentos.map((doc, index) => {
                    const canOpen = Boolean(doc.subido && doc.url);
                    return (
                      <CandidateDocumentRow
                        key={doc.tipo}
                        tipo={doc.tipo}
                        title={doc.etiqueta}
                        subtitle={
                          canOpen
                            ? "Disponible · Toca para abrir"
                            : "No cargado aún"
                        }
                        state={canOpen ? "available" : "missing"}
                        showDivider={index < documentos.length - 1}
                        onPress={
                          canOpen
                            ? () =>
                                handleOpenDocument(
                                  doc.url,
                                  doc.etiqueta,
                                  doc.formato,
                                )
                            : undefined
                        }
                      />
                    );
                  })}
                </View>

                {missingDocsCount > 0 ? (
                  <AppButton
                    title="Solicitar que suba documentos"
                    onPress={() => {
                      setPreselectedDoc(null);
                      setRequestModalOpen(true);
                    }}
                  />
                ) : null}
              </View>

              {/* Dar de baja estilo acción destructiva iOS */}
              <View style={styles.section}>
                <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                  <Pressable
                    onPress={handleTerminate}
                    disabled={terminateMutation.isPending}
                    style={({ pressed }) => [
                      styles.actionRow,
                      pressed && { backgroundColor: subtleFill },
                    ]}
                  >
                    <Text style={[styles.actionRowText, { color: "#FF3B30" }]}>
                      Dar de baja de la empresa
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </ScrollView>
      )}

      <RequestDocumentsModal
        visible={requestModalOpen}
        mode="employee"
        candidateName={displayName}
        cvUploaded={Boolean(cv?.subido)}
        documents={documentos}
        preselectedDoc={preselectedDoc}
        submitting={requestDocsMutation.isPending}
        onClose={() => {
          setRequestModalOpen(false);
          setPreselectedDoc(null);
        }}
        onSubmit={handleRequestSubmit}
      />

      <DocumentViewerCard
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flexOne: { flex: 1, gap: 2 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navSideLeft: { minWidth: 64 },
  navSideRight: { minWidth: 64, alignItems: "flex-end" },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
  navDoneText: { fontSize: 16, fontWeight: "600" },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 16,
  },
  errorText: { fontSize: 14, textAlign: "center" },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 22, gap: 22 },
  heroCenter: { alignItems: "center", gap: 6 },
  heroName: {
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginTop: 6,
    textAlign: "center",
  },
  heroSubtitle: { fontSize: 15, textAlign: "center" },
  statusPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 4,
  },
  statusPillText: { fontSize: 12, fontWeight: "600" },
  quickActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    width: "100%",
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  quickActionLabel: { fontSize: 12.5, fontWeight: "600" },
  section: { gap: 8 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 4,
    gap: 8,
  },
  sectionHeader: {
    fontSize: 12.5,
    fontWeight: "600",
    letterSpacing: 0.35,
    paddingHorizontal: 14,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "600",
  },
  groupCard: { borderRadius: 16, overflow: "hidden" },
  paddedCard: { padding: 14, gap: 12 },
  kvRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    minHeight: 48,
    gap: 12,
  },
  kvLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  kvLabel: { fontSize: 15.5, fontWeight: "500" },
  kvRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  kvValue: { fontSize: 15, textAlign: "right" },
  chevronBox: { width: 16, height: 16, flexShrink: 0 },
  chevronUp: { transform: [{ rotate: "180deg" }] },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  optionTextCol: { flex: 1, gap: 1 },
  optionTitle: { fontSize: 15.5, fontWeight: "500" },
  optionSub: { fontSize: 12.5 },
  insetDivider: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  lockedRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  lockedText: { flex: 1, fontSize: 14, lineHeight: 20 },
  detailRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 3,
  },
  detailCaption: { fontSize: 12.5, fontWeight: "500" },
  detailValue: { fontSize: 15.5, fontWeight: "500", lineHeight: 21 },
  detailSubValue: { fontSize: 14, lineHeight: 20 },
  paragraph: { fontSize: 14, lineHeight: 20.5 },
  distanceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  distanceChipText: { fontSize: 12, fontWeight: "700" },
  addressMetaRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  addressIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  addressPrimary: { fontSize: 14.5, fontWeight: "700" },
  addressSecondary: { fontSize: 12.5 },
  commuteGrid: { flexDirection: "row", gap: 9 },
  commuteTile: {
    flex: 1,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 5,
  },
  commuteIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  commuteTime: { fontSize: 14.5, fontWeight: "800", letterSpacing: -0.2 },
  commuteLabel: { fontSize: 11.5, fontWeight: "600" },
  mapLegendText: { fontSize: 11.5, fontWeight: "500" },
  missingRow: { gap: 10 },
  missingHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  emptyLine: { fontSize: 13.5, lineHeight: 19, flex: 1 },
  smallCta: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
  },
  smallCtaText: { fontSize: 12.5, fontWeight: "700" },
  englishRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
  },
  certPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(52, 199, 89, 0.14)",
  },
  certPillText: { color: "#34C759", fontSize: 11, fontWeight: "700" },
  lastJobBox: {
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 3,
  },
  quoteLabel: { fontSize: 10.5, fontWeight: "700", letterSpacing: 0.6 },
  kvBlock: { gap: 3 },
  timeline: { gap: 10 },
  timelineItem: { borderLeftWidth: 2, paddingLeft: 11, gap: 3 },
  inlineMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  timelineYears: { fontSize: 12, fontWeight: "800" },
  timelineDesc: { fontSize: 13.5, lineHeight: 19 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    gap: 8,
  },
  actionRowText: { fontSize: 16, fontWeight: "500" },
  pressed: { opacity: 0.65 },
});
