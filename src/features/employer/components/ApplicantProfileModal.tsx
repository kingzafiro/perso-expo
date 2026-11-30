import axios from "axios";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  Award,
  Bus,
  Calendar,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  Lock,
  Mail,
  MapPin,
  Motorbike,
  Phone,
  Route,
  Send,
  TicketCheck,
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
  AppSelectField,
  type SelectOption,
} from "@/components/ui/AppSelectField";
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
  useApplicantFullProfile,
  useRequestApplicantDocuments,
} from "../hooks/use-applicant-profile";
import { useUpdateApplicantStatus } from "../hooks/use-employer-vacancies";
import { useScheduleApplicantInterview } from "../hooks/use-interviews";
import type { ApplicationStatus } from "../types/employer.types";
import type { ScheduleInterviewInput } from "../types/interviews.types";
import { getInterviewStatusColors } from "./EmployerInterviewRegistry";
import { RequestDocumentsModal } from "./RequestDocumentsModal";
import { ScheduleInterviewOverlay } from "./ScheduleInterviewOverlay";

interface ApplicantProfileModalProps {
  idPostulacion: number | null;
  idVacante: number | null;
  onBack?: () => void;
  onClose: () => void;
  onOpenRegistry?: (idEntrevista: number) => void;
}

const STATUS_SELECT_OPTIONS: SelectOption<ApplicationStatus>[] = [
  {
    value: "en_revision",
    label: "En revisión",
    description: "El perfil está siendo evaluado por tu equipo.",
  },
  {
    value: "entrevista",
    label: "Entrevista",
    description: "El candidato avanza a etapa de entrevista.",
  },
  {
    value: "contratado",
    label: "Contratado",
    description: "El candidato fue seleccionado para la vacante.",
  },
  {
    value: "descartada",
    label: "Descartada",
    description: "Finalizar el proceso para esta postulación.",
  },
];

const APPLICATION_STATUS_BADGE: Record<
  ApplicationStatus,
  { label: string; color: string; bg: string }
> = {
  enviada: {
    label: "Postulación recibida",
    color: "#8E8E93",
    bg: "rgba(142, 142, 147, 0.16)",
  },
  en_revision: {
    label: "En revisión",
    color: "#0A84FF",
    bg: "rgba(10, 132, 255, 0.14)",
  },
  entrevista: {
    label: "Entrevista",
    color: "#F06808",
    bg: "rgba(240, 104, 8, 0.14)",
  },
  contratado: {
    label: "Contratado",
    color: "#34C759",
    bg: "rgba(52, 199, 89, 0.14)",
  },
  descartada: {
    label: "Descartada",
    color: "#FF3B30",
    bg: "rgba(255, 59, 48, 0.14)",
  },
};

const REQUEST_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  pendiente: {
    label: "Pendiente de respuesta",
    color: "#FF9F0A",
    bg: "rgba(255, 159, 10, 0.14)",
  },
  aprobada: {
    label: "Acceso autorizado",
    color: "#34C759",
    bg: "rgba(52, 199, 89, 0.14)",
  },
  rechazada: {
    label: "Rechazada",
    color: "#FF3B30",
    bg: "rgba(255, 59, 48, 0.14)",
  },
  revocada: {
    label: "Acceso revocado",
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

export function ApplicantProfileModal({
  idPostulacion,
  idVacante,
  onBack,
  onClose,
  onOpenRegistry,
}: ApplicantProfileModalProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { data, isLoading, isRefetching, error, refetch } =
    useApplicantFullProfile(idPostulacion, idVacante);
  const updateStatus = useUpdateApplicantStatus(idVacante);
  const requestDocs = useRequestApplicantDocuments(idPostulacion);
  const scheduleInterview = useScheduleApplicantInterview(
    idPostulacion,
    idVacante,
  );

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [preselectedDoc, setPreselectedDoc] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] =
    useState<ApplicationStatus | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentItem | null>(null);

  if (!idPostulacion) return null;

  const sheetBg = isDark ? "#000000" : "#F2F2F7";
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(118, 118, 128, 0.1)";

  const usuario = data?.perfil.usuario;
  const fullName = usuario
    ? [usuario.nombre, usuario.apellido_paterno, usuario.apellido_materno]
        .filter(Boolean)
        .join(" ")
        .trim() || usuario.email
    : "Postulante";
  const initials = fullName.slice(0, 2).toUpperCase();

  const direccion = data?.perfil.direccion;
  const ubicacionLabel = direccion
    ? [
        direccion.colonia,
        direccion.municipio,
        direccion.estado,
        direccion.cp ? `C.P. ${direccion.cp}` : "",
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const commute = data?.ubicacion_traslado ?? null;
  const candidateCoords = commute?.candidato
    ? { lat: commute.candidato.lat, lng: commute.candidato.lng }
    : direccion?.latitud != null && direccion?.longitud != null
      ? { lat: direccion.latitud, lng: direccion.longitud }
      : null;
  const companyCoords = commute?.empresa
    ? { lat: commute.empresa.lat, lng: commute.empresa.lng }
    : null;

  const info = data?.perfil.informacion;
  const empleo = data?.perfil.empleo;
  const experiencias = data?.perfil.experiencias ?? [];
  const documentos = data?.documentos ?? [];
  const solicitudes = data?.solicitudes ?? [];
  const cv = data?.cv;
  const entrevistaActiva = data?.entrevista_activa ?? null;
  const isInterviewStage = data?.postulacion.estado === "entrevista";
  const entrevistaStatusMeta = entrevistaActiva
    ? getInterviewStatusColors(
        entrevistaActiva.estado,
        theme,
        entrevistaActiva.aceptacion,
      )
    : null;
  const statusBadge = data
    ? APPLICATION_STATUS_BADGE[data.postulacion.estado]
    : null;

  const handleOpenInterviewRegistry = () => {
    if (!entrevistaActiva) return;
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    if (onOpenRegistry) {
      onOpenRegistry(entrevistaActiva.id_entrevista);
      return;
    }
    const highlight = String(entrevistaActiva.id_entrevista);
    onClose();
    setTimeout(() => {
      router.push({
        pathname: "/(app)/empresas/entrevistas",
        params: { highlight },
      });
    }, 140);
  };

  const handleScheduleInterviewSubmit = async (
    input: ScheduleInterviewInput,
  ) => {
    try {
      const res = await scheduleInterview.mutateAsync(input);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      setInterviewModalOpen(false);
      await refetch();
      Alert.alert(
        "Entrevista agendada",
        res.mensaje || "El pase fue generado y enviado al candidato.",
      );
    } catch (err) {
      Alert.alert(
        "No se pudo agendar",
        extractErr(err, "No fue posible programar la entrevista."),
      );
    }
  };

  const uploadedDocsCount = documentos.filter((d) => d.subido).length;
  const authorizedDocsCount = documentos.filter((d) => d.autorizado).length;

  const openDocumentUrl = (
    url: string | null | undefined,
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
      const res = await requestDocs.mutateAsync(payload);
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

  const handleStatusChange = async (estado: ApplicationStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(estado);
    try {
      await updateStatus.mutateAsync({ idPostulacion, estado });
      await refetch();
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      // Al pasar a "Entrevista", abre directo el formulario para agendarla.
      if (estado === "entrevista" && !entrevistaActiva) {
        setInterviewModalOpen(true);
      }
    } catch (err) {
      Alert.alert("Error", extractErr(err, "No se pudo actualizar el estado."));
    } finally {
      setUpdatingStatus(null);
    }
  };

  const confirmStatusChange = (nextStatus: ApplicationStatus) => {
    if (!data || updatingStatus || nextStatus === data.postulacion.estado) {
      return;
    }

    const nextOption = STATUS_SELECT_OPTIONS.find(
      (opt) => opt.value === nextStatus,
    );
    const label = nextOption?.label ?? nextStatus;
    const message = `¿Estás seguro de cambiar el estado de ${fullName} a "${label}"?`;

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) {
        void handleStatusChange(nextStatus);
      }
      return;
    }

    Alert.alert("¿Estás seguro?", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sí, cambiar",
        style: nextStatus === "descartada" ? "destructive" : "default",
        onPress: () => {
          void handleStatusChange(nextStatus);
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: sheetBg }]}>
      {/* Barra de navegación estilo iOS Sheet */}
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
        <View style={styles.navSideLeft}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={10}
              style={({ pressed }) => [
                styles.navBackBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Volver a postulantes"
            >
              <ChevronLeft size={20} color={theme.primary} />
              <Text style={[styles.navActionText, { color: theme.primary }]}>
                Volver
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={[styles.navTitle, { color: theme.text }]} numberOfLines={1}>
          Candidato
        </Text>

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
        <View style={styles.loaderBox}>
          <Spinner size={26} strokeWidth={2.6} color={theme.primary} />
        </View>
      ) : !data ? (
        <View style={styles.loaderBox}>
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            {extractErr(
              error,
              "No se pudo cargar el perfil del postulante.",
            )}
          </Text>
          <View style={styles.retryWrap}>
            <AppButton title="Reintentar" onPress={() => void refetch()} />
          </View>
        </View>
      ) : (
        <ScrollView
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
          {/* 0. Banner de entrevista activa */}
          {entrevistaActiva && entrevistaStatusMeta ? (
            <Pressable
              onPress={handleOpenInterviewRegistry}
              accessibilityRole="button"
              accessibilityLabel="Ver entrevista activa en registros"
              style={({ pressed }) => [
                styles.activeInterviewBanner,
                {
                  backgroundColor: cardBg,
                  borderColor: theme.primaryBorder,
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.activeInterviewBannerIcon,
                  { backgroundColor: theme.primarySoft },
                ]}
              >
                <TicketCheck size={18} color={theme.primary} />
              </View>

              <View style={styles.flexOne}>
                <View style={styles.activeBannerTopLine}>
                  <Text
                    style={[styles.activeBannerTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    Entrevista activa
                  </Text>
                  <View
                    style={[
                      styles.interviewStatusPill,
                      { backgroundColor: entrevistaStatusMeta.bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.interviewStatusText,
                        { color: entrevistaStatusMeta.color },
                      ]}
                    >
                      {entrevistaStatusMeta.label}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.activeBannerSub,
                    { color: theme.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {entrevistaActiva.fecha_hora
                    ? `${entrevistaActiva.fecha_hora} · Ir a registros`
                    : "Toca para abrir en registros"}
                </Text>
              </View>

              <ChevronRight size={17} color={theme.primary} />
            </Pressable>
          ) : null}

          {/* 1. Cabecera centrada estilo Apple Contacts (igual que Empleado) */}
          <View style={styles.heroCenter}>
            <ProfileAvatar
              uri={usuario?.foto_perfil}
              initials={initials}
              size={82}
            />
            <Text style={[styles.heroName, { color: theme.text }]}>
              {fullName}
            </Text>
            {data.vacante?.titulo ? (
              <Text
                style={[styles.heroSubtitle, { color: theme.textSecondary }]}
              >
                {data.vacante.titulo}
              </Text>
            ) : null}
            {statusBadge ? (
              <View
                style={[styles.statusPill, { backgroundColor: statusBadge.bg }]}
              >
                <Text
                  style={[styles.statusPillText, { color: statusBadge.color }]}
                >
                  {statusBadge.label}
                </Text>
              </View>
            ) : null}

            {/* Acciones rápidas: Llamar y Correo */}
            {usuario?.celular || usuario?.email ? (
              <View style={styles.quickActionsRow}>
                {usuario?.celular ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(`tel:${usuario.celular}`)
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

                {usuario?.email ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(`mailto:${usuario.email}`)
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

          {/* 1.2 Proceso de selección */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              PROCESO
            </Text>
            <View
              style={[
                styles.groupCard,
                styles.paddedCard,
                { backgroundColor: cardBg },
              ]}
            >
              <View style={styles.statusSelectWrap}>
                <AppSelectField
                  label="Estado del proceso"
                  modalTitle="Estado del proceso"
                  placeholder="Selecciona un estado"
                  value={data.postulacion.estado}
                  options={STATUS_SELECT_OPTIONS}
                  onChange={confirmStatusChange}
                  inline
                />
                {updatingStatus ? (
                  <View style={styles.updatingRow}>
                    <Spinner size={14} strokeWidth={2.2} color={theme.primary} />
                    <Text
                      style={[
                        styles.updatingText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Actualizando estado...
                    </Text>
                  </View>
                ) : null}
              </View>

              {data.postulacion.mensaje_presentacion ? (
                <View
                  style={[
                    styles.quoteBox,
                    { backgroundColor: theme.inputBackground },
                  ]}
                >
                  <Text
                    style={[styles.quoteLabel, { color: theme.textMuted }]}
                  >
                    MENSAJE DE PRESENTACIÓN
                  </Text>
                  <Text style={[styles.quoteText, { color: theme.text }]}>
                    “{data.postulacion.mensaje_presentacion}”
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* 1.3 Información de contacto (igual que en Empleado) */}
          {usuario?.email || usuario?.celular || ubicacionLabel ? (
            <View style={styles.section}>
              <Text
                style={[styles.sectionHeader, { color: theme.textSecondary }]}
              >
                INFORMACIÓN DE CONTACTO
              </Text>
              <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                {usuario?.email ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(`mailto:${usuario.email}`)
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
                    <Text style={[styles.detailValue, { color: theme.primary }]}>
                      {usuario.email}
                    </Text>
                  </Pressable>
                ) : null}

                {usuario?.celular ? (
                  <>
                    {usuario.email ? (
                      <View
                        style={[
                          styles.insetDivider,
                          { backgroundColor: hairline },
                        ]}
                      />
                    ) : null}
                    <Pressable
                      onPress={() =>
                        void Linking.openURL(`tel:${usuario.celular}`)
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
                        {usuario.celular}
                      </Text>
                    </Pressable>
                  </>
                ) : null}

                {ubicacionLabel ? (
                  <>
                    {usuario?.email || usuario?.celular ? (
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
                        Domicilio
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {ubicacionLabel}
                      </Text>
                    </View>
                  </>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* 1.4 Sobre mí */}
          {info?.historia?.trim() ? (
            <View style={styles.section}>
              <Text
                style={[styles.sectionHeader, { color: theme.textSecondary }]}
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

          {/* 1.5 Ubicación y traslado */}
          {direccion ? (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[styles.sectionHeader, { color: theme.textSecondary }]}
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
                {candidateCoords ? (
                  <InteractiveAddressMap
                    coords={candidateCoords}
                    secondaryCoords={companyCoords}
                    primaryLabel="Candidato"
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
                          style={[styles.commuteTime, { color: theme.text }]}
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
                          style={[styles.commuteTime, { color: theme.text }]}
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
                          style={[styles.commuteTime, { color: theme.text }]}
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
                      style={[styles.mapLegendText, { color: theme.textMuted }]}
                      numberOfLines={1}
                    >
                      Destino: {commute.empresa.etiqueta}
                    </Text>
                  </>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* 2. Agendar entrevista */}
          {isInterviewStage && !entrevistaActiva ? (
            <View style={styles.section}>
              <Text
                style={[styles.sectionHeader, { color: theme.textSecondary }]}
              >
                AGENDAR ENTREVISTA
              </Text>
              <View
                style={[
                  styles.groupCard,
                  styles.paddedCard,
                  { backgroundColor: cardBg },
                ]}
              >
                <Text
                  style={[styles.privacyNotice, { color: theme.textSecondary }]}
                >
                  Envía la ubicación de tu oficina, fecha, hora y genera un pase
                  QR único para confirmar la llegada del candidato.
                </Text>
                <AppButton
                  title="Agendar entrevista y enviar QR"
                  onPress={() => setInterviewModalOpen(true)}
                />
              </View>
            </View>
          ) : null}

          {/* 3. Currículum Vitae (CV) */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              CURRÍCULUM (CV)
            </Text>
            {cv?.subido && cv.url ? (
              <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
                <CandidateDocumentRow
                  tipo="cv"
                  title={cv.etiqueta || "Currículum Vitae (CV)"}
                  subtitle="PDF disponible · Toca para abrir"
                  state="available"
                  onPress={() =>
                    openDocumentUrl(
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
                      style={[styles.emptyLine, { color: theme.textSecondary }]}
                    >
                      El candidato aún no ha cargado su CV en Perso.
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
                      style={[styles.smallCtaText, { color: theme.primary }]}
                    >
                      Pedirle que suba su CV
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* 4. Formación e idiomas */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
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
                      <Text style={[styles.detailValue, { color: theme.text }]}>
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
                          style={[styles.detailValue, { color: theme.text }]}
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
                            style={[styles.detailValue, { color: theme.text }]}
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
                    style={[styles.emptyLine, { color: theme.textSecondary }]}
                  >
                    Sin información académica registrada todavía.
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* 5. Trayectoria y experiencia */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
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
                  <Text style={[styles.quoteLabel, { color: theme.textMuted }]}>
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
                  El candidato aún no ha agregado historial de experiencia.
                </Text>
              ) : null}
            </View>
          </View>

          {/* 6. Documentos oficiales */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[styles.sectionHeader, { color: theme.textSecondary }]}
              >
                DOCUMENTOS OFICIALES
              </Text>
              <Text
                style={[styles.sectionCount, { color: theme.textSecondary }]}
              >
                {authorizedDocsCount}/{uploadedDocsCount} autorizados
              </Text>
            </View>

            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              {documentos.map((doc, index) => {
                const canOpen = Boolean(doc.autorizado && doc.url);
                const state = canOpen
                  ? "available"
                  : doc.subido
                    ? "locked"
                    : "missing";
                const subtitle =
                  doc.autorizado && doc.subido
                    ? "Autorizado · Toca para abrir"
                    : doc.autorizado && !doc.subido
                      ? "Autorizado · Falta que lo suba"
                      : doc.subido
                        ? "Cargado · Requiere autorización"
                        : "No cargado aún";

                return (
                  <CandidateDocumentRow
                    key={doc.tipo}
                    tipo={doc.tipo}
                    title={doc.etiqueta}
                    subtitle={subtitle}
                    state={state}
                    showDivider={index < documentos.length - 1}
                    onPress={
                      canOpen
                        ? () =>
                            openDocumentUrl(doc.url, doc.etiqueta, doc.formato)
                        : undefined
                    }
                  />
                );
              })}
            </View>

            <Text
              style={[styles.sectionFooter, { color: theme.textSecondary }]}
            >
              Por privacidad, los documentos oficiales solo son visibles cuando
              el candidato autoriza tu solicitud. Tiene {uploadedDocsCount}{" "}
              cargados y {authorizedDocsCount} autorizados para tu empresa.
            </Text>

            <AppButton
              title="Solicitar acceso o pedir documentos"
              onPress={() => {
                setPreselectedDoc(null);
                setRequestModalOpen(true);
              }}
            />

            {solicitudes.length > 0 ? (
              <View
                style={[
                  styles.groupCard,
                  styles.paddedCard,
                  { backgroundColor: cardBg },
                ]}
              >
                <View style={styles.requestsHistory}>
                  <Text
                    style={[styles.smallLabel, { color: theme.textSecondary }]}
                  >
                    Solicitudes enviadas
                  </Text>
                  {solicitudes.map((sol) => {
                    const meta =
                      REQUEST_STATUS_META[sol.estado] ??
                      REQUEST_STATUS_META.pendiente;
                    return (
                      <View
                        key={sol.id_solicitud}
                        style={[
                          styles.requestRow,
                          {
                            backgroundColor: theme.inputBackground,
                            borderColor: theme.inputBorder,
                          },
                        ]}
                      >
                        <View style={styles.requestTopRow}>
                          <View style={styles.inlineMeta}>
                            {sol.estado === "aprobada" ? (
                              <CheckCircle2 size={13} color={meta.color} />
                            ) : (
                              <Send size={12} color={meta.color} />
                            )}
                            <Text
                              style={[
                                styles.requestStateText,
                                { color: meta.color },
                              ]}
                            >
                              {meta.label}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.requestCount,
                              { color: theme.textMuted },
                            ]}
                          >
                            {sol.documentos_solicitados.length} doc(s)
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.requestDocsList,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {sol.documentos_solicitados
                            .map((d) => d.etiqueta)
                            .join(" · ")}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}

      <ScheduleInterviewOverlay
        visible={interviewModalOpen}
        candidateName={fullName}
        vacancyTitle={data?.vacante?.titulo}
        submitting={scheduleInterview.isPending}
        onClose={() => setInterviewModalOpen(false)}
        onSubmit={handleScheduleInterviewSubmit}
      />

      <RequestDocumentsModal
        visible={requestModalOpen}
        candidateName={fullName}
        cvUploaded={Boolean(cv?.subido)}
        documents={documentos}
        preselectedDoc={preselectedDoc}
        submitting={requestDocs.isPending}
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
  container: { flex: 1 },
  flexOne: { flex: 1, gap: 2 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navSideLeft: { minWidth: 74, alignItems: "flex-start" },
  navSideRight: { minWidth: 74, alignItems: "flex-end" },
  navBackBtn: { flexDirection: "row", alignItems: "center", marginLeft: -4 },
  navActionText: { fontSize: 16, fontWeight: "500" },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
  navDoneText: { fontSize: 16, fontWeight: "600" },
  loaderBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 14,
  },
  errorText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  retryWrap: { width: "100%", maxWidth: 220 },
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
  sectionCount: { fontSize: 12, fontWeight: "600" },
  groupCard: { borderRadius: 16, overflow: "hidden" },
  paddedCard: { padding: 14, gap: 12 },
  insetDivider: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  detailRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 3 },
  detailCaption: { fontSize: 12.5, fontWeight: "500" },
  detailValue: { fontSize: 15.5, fontWeight: "500", lineHeight: 21 },
  detailSubValue: { fontSize: 14, lineHeight: 20 },
  quoteBox: { borderRadius: 13, padding: 12, gap: 4 },
  quoteLabel: { fontSize: 10.5, fontWeight: "700", letterSpacing: 0.6 },
  quoteText: { fontSize: 13.5, lineHeight: 19 },
  statusSelectWrap: { gap: 8 },
  updatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingLeft: 2,
  },
  updatingText: { fontSize: 12, fontWeight: "600" },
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
  kvBlock: { gap: 3 },
  timeline: { gap: 10 },
  timelineItem: { borderLeftWidth: 2, paddingLeft: 11, gap: 3 },
  inlineMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  timelineYears: { fontSize: 12, fontWeight: "800" },
  timelineDesc: { fontSize: 13.5, lineHeight: 19 },
  privacyNotice: { fontSize: 12.5, lineHeight: 18 },
  sectionFooter: {
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  smallLabel: { fontSize: 12, fontWeight: "700" },
  requestsHistory: { gap: 8 },
  requestRow: {
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 11,
    gap: 4,
  },
  requestTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  requestStateText: { fontSize: 12, fontWeight: "700" },
  requestCount: { fontSize: 11.5, fontWeight: "600" },
  requestDocsList: { fontSize: 12, lineHeight: 17 },
  pressed: { opacity: 0.65 },
  activeInterviewBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  activeInterviewBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activeBannerTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  activeBannerTitle: { fontSize: 14, fontWeight: "800", letterSpacing: -0.2 },
  activeBannerSub: { fontSize: 12, fontWeight: "500", marginTop: 2 },
  interviewStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  interviewStatusText: { fontSize: 11, fontWeight: "700" },
});
