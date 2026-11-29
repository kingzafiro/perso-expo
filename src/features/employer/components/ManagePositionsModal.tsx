import axios from "axios";
import * as Haptics from "expo-haptics";
import { Briefcase, Pencil, Trash2 } from "lucide-react-native";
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
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

import {
  useCreateEmployerPosition,
  useDeleteEmployerPosition,
  useUpdateEmployerPosition,
} from "../hooks/use-employees";
import type { CompanyPosition } from "../types/employees.types";

interface ManagePositionsModalProps {
  positions: CompanyPosition[];
  onClose: () => void;
  onCreated?: (position: CompanyPosition) => void;
}

function extractErr(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as { mensaje?: string } | undefined)
      ?.mensaje;
    if (msg) return msg;
  }
  return fallback;
}

export function ManagePositionsModal({
  positions,
  onClose,
  onCreated,
}: ManagePositionsModalProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const createMutation = useCreateEmployerPosition();
  const updateMutation = useUpdateEmployerPosition();
  const deleteMutation = useDeleteEmployerPosition();

  const [editing, setEditing] = useState<CompanyPosition | null>(null);
  const [nombre, setNombre] = useState("");
  const [area, setArea] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  const sheetBg = isDark ? "#000000" : "#F2F2F7";
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(118, 118, 128, 0.1)";

  const canSubmit = nombre.trim().length >= 2;
  const saving = createMutation.isPending || updateMutation.isPending;

  const resetForm = () => {
    setEditing(null);
    setNombre("");
    setArea("");
    setDescripcion("");
    setErrorText(null);
  };

  const handleStartEdit = (pos: CompanyPosition) => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setEditing(pos);
    setNombre(pos.nombre);
    setArea(pos.area || "");
    setDescripcion(pos.descripcion || "");
    setErrorText(null);
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const cleanName = nombre.trim();
    if (cleanName.length < 2) {
      setErrorText("Escribe el nombre del puesto (mínimo 2 caracteres).");
      return;
    }

    setErrorText(null);
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          idPuesto: editing.id_puesto,
          input: {
            nombre: cleanName,
            area: area.trim() || undefined,
            descripcion: descripcion.trim() || undefined,
          },
        });
      } else {
        const res = await createMutation.mutateAsync({
          nombre: cleanName,
          area: area.trim() || undefined,
          descripcion: descripcion.trim() || undefined,
        });
        onCreated?.(res.puesto);
      }

      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      resetForm();
    } catch (error) {
      setErrorText(extractErr(error, "No fue posible guardar el puesto."));
    }
  };

  const executeDelete = async (pos: CompanyPosition) => {
    try {
      await deleteMutation.mutateAsync(pos.id_puesto);
      if (editing?.id_puesto === pos.id_puesto) {
        resetForm();
      }
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
      }
    } catch (error) {
      Alert.alert(
        "No se pudo eliminar",
        extractErr(error, "Intenta nuevamente."),
      );
    }
  };

  const handleDelete = (pos: CompanyPosition) => {
    const msg =
      pos.empleados_activos > 0
        ? `Este puesto está asignado a ${pos.empleados_activos} empleado(s). Dejará de aparecer para nuevos ingresos, pero los empleados actuales conservarán su título.`
        : `¿Seguro que deseas eliminar el puesto "${pos.nombre}"?`;

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(msg)) {
        void executeDelete(pos);
      }
      return;
    }

    Alert.alert("Eliminar puesto", msg, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => void executeDelete(pos),
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: sheetBg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Barra de navegación idéntica a Agregar empleado */}
      <View
        style={[
          styles.navBar,
          {
            paddingTop:
              Platform.OS === "ios" ? 14 : Math.max(insets.top + 8, 14),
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
            Cerrar
          </Text>
        </Pressable>

        <Text style={[styles.navTitle, { color: theme.text }]} numberOfLines={1}>
          Puestos de la empresa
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
        {/* SECCIÓN 1: NUEVO PUESTO / EDITAR PUESTO */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              {editing ? "EDITAR PUESTO" : "NUEVO PUESTO"}
            </Text>
            {editing ? (
              <Pressable
                onPress={resetForm}
                hitSlop={8}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <Text
                  style={[styles.headerActionLink, { color: theme.primary }]}
                >
                  Cancelar edición
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            <View style={styles.inputRow}>
              <View
                style={[
                  styles.rowIconBadge,
                  { backgroundColor: theme.primarySoft },
                ]}
              >
                <Briefcase size={16} color={theme.primary} />
              </View>
              <TextInput
                value={nombre}
                onChangeText={(t) => {
                  setNombre(t);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Nombre del puesto (ej. Gerente de Ventas)"
                placeholderTextColor={theme.textMuted}
                maxLength={100}
                selectionColor={theme.primary}
                style={[styles.primaryInput, { color: theme.text }]}
              />
            </View>
            <View style={[styles.insetDivider, { backgroundColor: hairline }]} />
            <TextInput
              value={area}
              onChangeText={setArea}
              placeholder="Área o departamento (opcional)"
              placeholderTextColor={theme.textMuted}
              maxLength={80}
              selectionColor={theme.primary}
              style={[styles.inlineField, { color: theme.text }]}
            />
          </View>

          {!editing ? (
            <Text style={[styles.sectionFooter, { color: theme.textMuted }]}>
              Los puestos que crees aparecerán en el selector al agregar
              empleados.
            </Text>
          ) : null}
        </View>

        {/* SECCIÓN 2: DESCRIPCIÓN (OPCIONAL) — mismo bloque de notas que Agregar empleado */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            DESCRIPCIÓN (OPCIONAL)
          </Text>
          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            <TextInput
              value={descripcion}
              onChangeText={setDescripcion}
              placeholder="Responsabilidades principales del puesto dentro de tu organización."
              placeholderTextColor={theme.textMuted}
              multiline
              maxLength={300}
              selectionColor={theme.primary}
              style={[styles.notesInput, { color: theme.text }]}
            />
          </View>
        </View>

        {errorText ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorText}</Text>
          </View>
        ) : null}

        {/* SECCIÓN 3: PUESTOS REGISTRADOS */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            PUESTOS REGISTRADOS ({positions.length})
          </Text>

          {positions.length === 0 ? (
            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              <View style={styles.emptyRow}>
                <View
                  style={[
                    styles.rowIconBadge,
                    { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Briefcase size={16} color={theme.primary} />
                </View>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>
                    Sin puestos registrados
                  </Text>
                  <Text
                    style={[styles.rowSubtitle, { color: theme.textSecondary }]}
                  >
                    Crea tu primer puesto arriba para asignarlo a tu equipo
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
              {positions.map((pos, idx) => {
                const isEditingThis = editing?.id_puesto === pos.id_puesto;
                return (
                  <View key={pos.id_puesto}>
                    <View
                      style={[
                        styles.positionRow,
                        isEditingThis && {
                          backgroundColor: theme.primarySoft,
                        },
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
                              color: isEditingThis ? theme.primary : theme.text,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {pos.nombre}
                        </Text>
                        <Text
                          style={[
                            styles.rowSubtitle,
                            { color: theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {[
                            pos.area || null,
                            `${pos.empleados_activos} activo${pos.empleados_activos === 1 ? "" : "s"}`,
                            pos.invitados_pendientes > 0
                              ? `${pos.invitados_pendientes} pendiente${pos.invitados_pendientes === 1 ? "" : "s"}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>

                      <View style={styles.positionActions}>
                        <Pressable
                          onPress={() => handleStartEdit(pos)}
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.iconBtn,
                            { backgroundColor: subtleFill },
                            pressed && styles.pressed,
                          ]}
                        >
                          <Pencil size={15} color={theme.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(pos)}
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.iconBtn,
                            { backgroundColor: "rgba(255, 59, 48, 0.12)" },
                            pressed && styles.pressed,
                          ]}
                        >
                          <Trash2 size={15} color="#FF3B30" />
                        </Pressable>
                      </View>
                    </View>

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
          )}
        </View>
      </ScrollView>

      {/* Footer fijo idéntico a Agregar empleado */}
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
          title={editing ? "Guardar cambios" : "Crear puesto"}
          loading={saving}
          disabled={!canSubmit}
          onPress={() => void handleSubmit()}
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
  headerActionLink: { fontSize: 14, fontWeight: "600" },
  sectionFooter: {
    fontSize: 12.5,
    lineHeight: 17,
    paddingHorizontal: 14,
  },
  groupCard: { borderRadius: 16, overflow: "hidden" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    minHeight: 54,
    gap: 12,
  },
  rowIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  inlineField: {
    minHeight: 48,
    paddingHorizontal: 16,
    fontSize: 15.5,
  },
  insetDivider: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  notesInput: {
    minHeight: 92,
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 13,
    fontSize: 15.5,
    lineHeight: 21,
    textAlignVertical: "top",
  },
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
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  positionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowTextCol: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 16, fontWeight: "500", letterSpacing: -0.2 },
  rowSubtitle: { fontSize: 13 },
  positionActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  footerBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.65 },
});
