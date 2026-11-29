import axios from "axios";
import * as Haptics from "expo-haptics";
import {
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Plus,
  Search,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { Spinner } from "@/components/ui/Spinner";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

import {
  useCreateEmployerPosition,
  useInviteEmployerEmployee,
  useLookupEmployeeCandidate,
} from "../hooks/use-employees";
import type {
  CompanyPosition,
  LookupEmployeeCandidateResult,
} from "../types/employees.types";

interface InviteEmployeeModalProps {
  positions: CompanyPosition[];
  onClose: () => void;
  onSuccess?: () => void;
}

function extractErr(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as { mensaje?: string } | undefined)
      ?.mensaje;
    if (msg) return msg;
  }
  return fallback;
}

export function InviteEmployeeModal({
  positions,
  onClose,
  onSuccess,
}: InviteEmployeeModalProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const lookupMutation = useLookupEmployeeCandidate();
  const inviteMutation = useInviteEmployerEmployee();
  const createPositionMutation = useCreateEmployerPosition();

  const [identificador, setIdentificador] = useState("");
  const [foundUser, setFoundUser] =
    useState<LookupEmployeeCandidateResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [selectedPositionId, setSelectedPositionId] = useState<number | null>(
    null,
  );
  const [pickerExpanded, setPickerExpanded] = useState(false);

  const [creatingPosition, setCreatingPosition] = useState(false);
  const [newPosName, setNewPosName] = useState("");
  const [newPosArea, setNewPosArea] = useState("");
  const [newPosError, setNewPosError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const sheetBg = isDark ? "#000000" : "#F2F2F7";
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(118, 118, 128, 0.1)";

  const selectedPosition =
    positions.find((p) => p.id_puesto === selectedPositionId) ?? null;

  const blockedReason =
    foundUser?.estado_en_empresa === "activo"
      ? `Ya forma parte de tu equipo como ${foundUser.puesto_actual || "empleado"}.`
      : foundUser?.estado_en_empresa === "invitado"
        ? "Ya tiene una invitación pendiente."
        : null;

  const canSubmit =
    Boolean(foundUser) && !blockedReason && selectedPositionId !== null;

  const handleSearchUser = async () => {
    Keyboard.dismiss();
    const clean = identificador.trim();
    if (clean.length < 5) {
      setLookupError("Ingresa un correo electrónico o teléfono de 10 dígitos.");
      return;
    }

    setLookupError(null);
    setSubmitError(null);
    try {
      const user = await lookupMutation.mutateAsync(clean);
      setFoundUser(user);
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (error) {
      setFoundUser(null);
      setLookupError(
        extractErr(
          error,
          "No encontramos una cuenta registrada en Perso con esos datos.",
        ),
      );
    }
  };

  const handleClearUser = () => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setFoundUser(null);
    setLookupError(null);
    setSubmitError(null);
  };

  const handleSelectPosition = (idPuesto: number) => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setSelectedPositionId(idPuesto);
    setPickerExpanded(false);
    if (submitError) setSubmitError(null);
  };

  const handleCreatePosition = async () => {
    const cleanName = newPosName.trim();
    if (cleanName.length < 2) {
      setNewPosError("Escribe el nombre del puesto.");
      return;
    }

    setNewPosError(null);
    try {
      const res = await createPositionMutation.mutateAsync({
        nombre: cleanName,
        area: newPosArea.trim() || undefined,
      });
      setSelectedPositionId(res.puesto.id_puesto);
      setNewPosName("");
      setNewPosArea("");
      setCreatingPosition(false);
      setPickerExpanded(false);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
    } catch (error) {
      setNewPosError(extractErr(error, "No fue posible crear el puesto."));
    }
  };

  const handleSendInvite = async () => {
    if (!foundUser || blockedReason || !selectedPositionId) return;

    setSubmitError(null);
    try {
      const res = await inviteMutation.mutateAsync({
        id_usuario_objetivo: foundUser.id_usuario,
        id_puesto: selectedPositionId,
      });

      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }

      Alert.alert("Invitación enviada", res.mensaje);
      onSuccess?.();
      onClose();
    } catch (error) {
      setSubmitError(
        extractErr(error, "No fue posible enviar la invitación."),
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: sheetBg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Barra de navegación estilo iOS Sheet */}
      <View
        style={[
          styles.navBar,
          {
            paddingTop: Platform.OS === "ios" ? 14 : Math.max(insets.top + 8, 14),
            borderBottomColor: hairline,
            backgroundColor: sheetBg,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [styles.navSideLeft, pressed && styles.pressed]}
        >
          <Text style={[styles.navCancelText, { color: theme.primary }]}>
            Cancelar
          </Text>
        </Pressable>

        <Text style={[styles.navTitle, { color: theme.text }]} numberOfLines={1}>
          Agregar empleado
        </Text>

        <View style={styles.navSideRight} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* SECCIÓN 1: EMPLEADO */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            EMPLEADO
          </Text>

          {foundUser ? (
            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              <View style={styles.contactRow}>
                <ProfileAvatar
                  uri={foundUser.foto_perfil}
                  initials={foundUser.nombre_completo.slice(0, 2).toUpperCase()}
                  size={52}
                />
                <View style={styles.contactBody}>
                  <View style={styles.contactNameRow}>
                    <Text
                      style={[styles.contactName, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {foundUser.nombre_completo}
                    </Text>
                    {!blockedReason ? (
                      <CheckCircle2 size={16} color="#34C759" />
                    ) : null}
                  </View>
                  <Text
                    style={[styles.contactMeta, { color: theme.textSecondary }]}
                    numberOfLines={1}
                  >
                    {foundUser.email_enmascarado}
                    {foundUser.celular_enmascarado
                      ? ` · ${foundUser.celular_enmascarado}`
                      : ""}
                  </Text>
                  {blockedReason ? (
                    <Text style={styles.warningText}>{blockedReason}</Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleClearUser}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.changeChip,
                    { backgroundColor: subtleFill },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[styles.changeChipText, { color: theme.textSecondary }]}
                  >
                    Cambiar
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              <View style={styles.searchInputRow}>
                <Search size={18} color={theme.textMuted} />
                <TextInput
                  value={identificador}
                  onChangeText={(text) => {
                    setIdentificador(text);
                    if (lookupError) setLookupError(null);
                  }}
                  placeholder="Correo electrónico o teléfono"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="search"
                  selectionColor={theme.primary}
                  onSubmitEditing={() => void handleSearchUser()}
                  style={[styles.searchInput, { color: theme.text }]}
                />
                {identificador.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setIdentificador("");
                      setLookupError(null);
                    }}
                    hitSlop={8}
                    style={[styles.clearDot, { backgroundColor: subtleFill }]}
                  >
                    <X size={12} color={theme.textSecondary} />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => void handleSearchUser()}
                  disabled={lookupMutation.isPending || identificador.trim().length < 5}
                  style={({ pressed }) => [
                    styles.searchPillBtn,
                    {
                      backgroundColor:
                        identificador.trim().length >= 5
                          ? theme.primary
                          : subtleFill,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  {lookupMutation.isPending ? (
                    <Spinner size={15} strokeWidth={2.2} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.searchPillText,
                        {
                          color:
                            identificador.trim().length >= 5
                              ? "#FFFFFF"
                              : theme.textMuted,
                        },
                      ]}
                    >
                      Buscar
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          {lookupError ? (
            <Text style={[styles.sectionError, { color: theme.error }]}>
              {lookupError}
            </Text>
          ) : !foundUser ? (
            <Text style={[styles.sectionFooter, { color: theme.textMuted }]}>
              La persona debe contar con una cuenta registrada en Perso.
            </Text>
          ) : null}
        </View>

        {/* SECCIÓN 2: PUESTO EN LA ORGANIZACIÓN */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              PUESTO EN LA ORGANIZACIÓN
            </Text>
            <Pressable
              onPress={() => {
                if (Platform.OS !== "web") {
                  void Haptics.selectionAsync();
                }
                setCreatingPosition((prev) => !prev);
                setPickerExpanded(false);
                setNewPosError(null);
              }}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text style={[styles.headerActionLink, { color: theme.primary }]}>
                {creatingPosition ? "Listo" : "+ Nuevo puesto"}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            {positions.length === 0 && !creatingPosition ? (
              <Pressable
                onPress={() => setCreatingPosition(true)}
                style={({ pressed }) => [
                  styles.emptyPositionRow,
                  pressed && { backgroundColor: subtleFill },
                ]}
              >
                <View
                  style={[
                    styles.rowIconBadge,
                    { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Plus size={16} color={theme.primary} />
                </View>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: theme.primary }]}>
                    Crear tu primer puesto
                  </Text>
                  <Text
                    style={[styles.rowSubtitle, { color: theme.textSecondary }]}
                  >
                    Aún no tienes puestos registrados en tu empresa
                  </Text>
                </View>
              </Pressable>
            ) : (
              <>
                {positions.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      if (Platform.OS !== "web") {
                        void Haptics.selectionAsync();
                      }
                      setCreatingPosition(false);
                      setPickerExpanded((prev) => !prev);
                    }}
                    style={({ pressed }) => [
                      styles.selectRow,
                      pressed && { backgroundColor: subtleFill },
                    ]}
                  >
                    <View
                      style={[
                        styles.rowIconBadge,
                        { backgroundColor: theme.primarySoft },
                      ]}
                    >
                      <Briefcase size={16} color={theme.primary} />
                    </View>

                    <View style={styles.rowTextCol}>
                      <Text
                        style={[
                          styles.rowTitle,
                          {
                            color: selectedPosition
                              ? theme.text
                              : theme.textMuted,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {selectedPosition
                          ? selectedPosition.nombre
                          : "Seleccionar puesto"}
                      </Text>
                      {selectedPosition?.area ? (
                        <Text
                          style={[
                            styles.rowSubtitle,
                            { color: theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedPosition.area}
                        </Text>
                      ) : null}
                    </View>

                    <ChevronDown
                      size={18}
                      color={theme.textMuted}
                      style={pickerExpanded ? styles.chevronUp : undefined}
                    />
                  </Pressable>
                ) : null}

                {/* Lista desplegable iOS con hairline dividers */}
                {pickerExpanded && positions.length > 0 ? (
                  <View style={[styles.optionsContainer, { borderTopColor: hairline }]}>
                    {positions.map((pos, idx) => {
                      const isSelected = pos.id_puesto === selectedPositionId;
                      return (
                        <View key={pos.id_puesto}>
                          <Pressable
                            onPress={() => handleSelectPosition(pos.id_puesto)}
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
                                    color: isSelected
                                      ? theme.primary
                                      : theme.text,
                                  },
                                ]}
                              >
                                {pos.nombre}
                              </Text>
                              {pos.area ? (
                                <Text
                                  style={[
                                    styles.optionSubtitle,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  {pos.area}
                                </Text>
                              ) : null}
                            </View>
                            {isSelected ? (
                              <Check size={18} color={theme.primary} strokeWidth={2.5} />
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

                {/* Creación rápida en línea estilo Apple Form */}
                {creatingPosition ? (
                  <View
                    style={[
                      positions.length > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: hairline,
                      },
                    ]}
                  >
                    <TextInput
                      value={newPosName}
                      onChangeText={(t) => {
                        setNewPosName(t);
                        if (newPosError) setNewPosError(null);
                      }}
                      placeholder="Nombre del puesto (ej. Gerente de Ventas)"
                      placeholderTextColor={theme.textMuted}
                      maxLength={100}
                      selectionColor={theme.primary}
                      style={[styles.inlineField, { color: theme.text }]}
                    />
                    <View
                      style={[
                        styles.insetDivider,
                        { backgroundColor: hairline },
                      ]}
                    />
                    <TextInput
                      value={newPosArea}
                      onChangeText={setNewPosArea}
                      placeholder="Área o departamento (opcional)"
                      placeholderTextColor={theme.textMuted}
                      maxLength={80}
                      selectionColor={theme.primary}
                      style={[styles.inlineField, { color: theme.text }]}
                    />
                    <View
                      style={[
                        styles.insetDivider,
                        { backgroundColor: hairline },
                      ]}
                    />
                    <Pressable
                      onPress={() => void handleCreatePosition()}
                      disabled={createPositionMutation.isPending}
                      style={({ pressed }) => [
                        styles.inlineSaveRow,
                        pressed && { backgroundColor: subtleFill },
                      ]}
                    >
                      {createPositionMutation.isPending ? (
                        <Spinner size={16} strokeWidth={2.2} color={theme.primary} />
                      ) : (
                        <>
                          <Plus size={16} color={theme.primary} />
                          <Text
                            style={[
                              styles.inlineSaveText,
                              { color: theme.primary },
                            ]}
                          >
                            Guardar y seleccionar puesto
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </>
            )}
          </View>

          {newPosError ? (
            <Text style={[styles.sectionError, { color: theme.error }]}>
              {newPosError}
            </Text>
          ) : null}
        </View>

        {submitError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{submitError}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Footer fijo estilo iOS */}
      <View
        style={[
          styles.footerBar,
          {
            backgroundColor: sheetBg,
            borderTopColor: hairline,
            paddingBottom: Math.max(insets.bottom + 12, 20),
          },
        ]}
      >
        <AppButton
          title="Enviar invitación"
          loading={inviteMutation.isPending}
          disabled={!canSubmit}
          onPress={() => void handleSendInvite()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navSideLeft: { minWidth: 74, alignItems: "flex-start" },
  navSideRight: { minWidth: 74 },
  navCancelText: { fontSize: 16, fontWeight: "500" },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 22, gap: 24 },
  section: { gap: 8 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 4,
  },
  sectionHeader: {
    fontSize: 12.5,
    fontWeight: "600",
    letterSpacing: 0.35,
    paddingHorizontal: 14,
  },
  headerActionLink: {
    fontSize: 14,
    fontWeight: "600",
  },
  sectionFooter: {
    fontSize: 12.5,
    lineHeight: 17,
    paddingHorizontal: 14,
  },
  sectionError: {
    fontSize: 12.5,
    fontWeight: "500",
    paddingHorizontal: 14,
  },
  groupCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 8,
    minHeight: 52,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  clearDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  searchPillBtn: {
    minWidth: 74,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  searchPillText: {
    fontSize: 14,
    fontWeight: "600",
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  contactBody: { flex: 1, gap: 2 },
  contactNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  contactName: { fontSize: 16.5, fontWeight: "700", letterSpacing: -0.25, flexShrink: 1 },
  contactMeta: { fontSize: 13.5 },
  warningText: { fontSize: 12.5, fontWeight: "600", color: "#FF9F0A", marginTop: 2 },
  changeChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  changeChipText: { fontSize: 12.5, fontWeight: "600" },
  selectRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 54,
    gap: 12,
  },
  emptyPositionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextCol: { flex: 1, gap: 1 },
  rowTitle: { fontSize: 16, fontWeight: "500", letterSpacing: -0.2 },
  rowSubtitle: { fontSize: 13 },
  chevronUp: { transform: [{ rotate: "180deg" }] },
  optionsContainer: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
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
  optionSubtitle: { fontSize: 12.5 },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  inlineField: {
    minHeight: 48,
    paddingHorizontal: 16,
    fontSize: 15.5,
  },
  inlineSaveRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 16,
  },
  inlineSaveText: { fontSize: 15, fontWeight: "600" },
  errorBanner: {
    backgroundColor: "rgba(255, 59, 48, 0.12)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  errorBannerText: {
    color: "#FF3B30",
    fontSize: 13.5,
    fontWeight: "600",
    textAlign: "center",
  },
  footerBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.65 },
});
