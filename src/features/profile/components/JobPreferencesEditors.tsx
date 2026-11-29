import { AxiosError } from "axios";
import * as Haptics from "expo-haptics";
import {
  Check,
  Clock,
  DollarSign,
  Plus,
  Sparkles,
  Sun,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { AppButton } from "@/components/ui/AppButton";
import type { ApiErrorResponse } from "@/features/auth/types/auth.types";
import {
  VACANCY_CONTRACTS,
  type VacancyContractType,
} from "@/features/employer/types/employer.types";
import {
  JOB_SCHEDULE_OPTIONS,
  JOB_SHIFT_OPTIONS,
  MAX_JOB_TITLES,
  SUGGESTED_JOB_TITLES,
  type PreferredSalaryPeriod,
  type PreferredWorkSchedule,
  type PreferredWorkShift,
  type ProfileJobPreferences,
} from "@/features/profile/types/profile.types";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

function extractErrorMessage(error: unknown, fallback: string) {
  const axiosError = error as AxiosError<ApiErrorResponse> | null;
  return axiosError?.response?.data?.mensaje ?? fallback;
}

const SALARY_PERIOD_OPTIONS: {
  id: PreferredSalaryPeriod;
  label: string;
  presets: number[];
}[] = [
  {
    id: "mensual",
    label: "Mensual",
    presets: [8000, 12000, 18000, 25000, 35000],
  },
  {
    id: "quincenal",
    label: "Quincenal",
    presets: [4000, 6000, 9000, 12500, 18000],
  },
  {
    id: "semanal",
    label: "Semanal",
    presets: [2000, 3000, 4500, 6000, 9000],
  },
];

const CONTRACT_DESCRIPTIONS: Record<VacancyContractType, string> = {
  tiempo_completo: "Jornada completa estándar (40–48 h/semana)",
  medio_tiempo: "Jornada reducida, ideal si estudias u otra actividad",
  tiempo_indeterminado: "Estabilidad laboral a largo plazo",
  practicas: "Aprendiz, becario o prácticas profesionales",
  temporal: "Por temporada, reemplazo o proyecto definido",
  contrato_independiente: "Honorarios, freelance o servicios profesionales",
};

function formatCurrencyDisplay(digits: string) {
  const clean = digits.replace(/\D/g, "");
  if (!clean) return "";
  return Number(clean).toLocaleString("es-MX");
}

/* ========================================================
   1. SUELDO MÍNIMO DESEADO
   ======================================================== */
export function SalaryPreferenceEditor({
  initialValue,
  loading,
  error,
  submitLabel = "Guardar sueldo",
  allowEmpty = false,
  onSave,
}: {
  initialValue?: ProfileJobPreferences | null;
  loading: boolean;
  error: unknown;
  submitLabel?: string;
  allowEmpty?: boolean;
  onSave: (payload: {
    sueldo_minimo: number | null;
    sueldo_periodo: PreferredSalaryPeriod;
  }) => void;
}) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const [periodo, setPeriodo] = useState<PreferredSalaryPeriod>(
    initialValue?.sueldo_periodo ?? "mensual",
  );
  const [rawDigits, setRawDigits] = useState<string>(
    initialValue?.sueldo_minimo ? String(initialValue.sueldo_minimo) : "",
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const activePeriodMeta =
    SALARY_PERIOD_OPTIONS.find((p) => p.id === periodo) ??
    SALARY_PERIOD_OPTIONS[0];

  const segmentTrackBg = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.07)";
  const segmentActiveBg = isDark ? "#2C2C2E" : "#FFFFFF";

  const handleSelectPeriod = (next: PreferredSalaryPeriod) => {
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setPeriodo(next);
  };

  const handleSelectPreset = (amount: number) => {
    Keyboard.dismiss();
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setRawDigits(String(amount));
    setLocalError(null);
  };

  const handleSubmit = () => {
    Keyboard.dismiss();
    const clean = rawDigits.replace(/\D/g, "");
    if (!clean) {
      if (allowEmpty) {
        onSave({ sueldo_minimo: null, sueldo_periodo: periodo });
        return;
      }
      setLocalError("Ingresa un monto mínimo o elige una opción sugerida.");
      return;
    }

    const num = Number(clean);
    if (!Number.isFinite(num) || num < 500) {
      setLocalError("Ingresa un sueldo mínimo válido (desde $500 MXN).");
      return;
    }

    setLocalError(null);
    onSave({ sueldo_minimo: Math.round(num), sueldo_periodo: periodo });
  };

  const errMsg =
    localError ||
    (error
      ? extractErrorMessage(error, "No se pudo guardar tu sueldo deseado.")
      : null);

  return (
    <View style={styles.form}>
      {/* Selector de periodo estilo iOS Segmented Control */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Frecuencia de pago
        </Text>
        <View
          style={[styles.segmentedTrack, { backgroundColor: segmentTrackBg }]}
        >
          {SALARY_PERIOD_OPTIONS.map((opt) => {
            const active = periodo === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => handleSelectPeriod(opt.id)}
                style={[
                  styles.segmentItem,
                  active && [
                    styles.segmentActive,
                    { backgroundColor: segmentActiveBg },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? theme.text : theme.textSecondary,
                      fontWeight: active ? "700" : "500",
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Input grande de monto */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Sueldo mínimo ({activePeriodMeta.label.toLowerCase()})
        </Text>
        <View
          style={[
            styles.salaryInputBox,
            {
              backgroundColor: theme.inputBackground,
              borderColor: localError ? theme.errorBorder : theme.inputBorder,
            },
          ]}
        >
          <View
            style={[
              styles.currencyBadge,
              { backgroundColor: theme.primarySoft },
            ]}
          >
            <DollarSign size={18} color={theme.primary} />
          </View>
          <TextInput
            value={formatCurrencyDisplay(rawDigits)}
            onChangeText={(text) => {
              const digits = text.replace(/\D/g, "").slice(0, 7);
              setRawDigits(digits);
              if (localError) setLocalError(null);
            }}
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            keyboardType="number-pad"
            selectionColor={theme.primary}
            style={[styles.salaryInput, { color: theme.text }]}
          />
          <Text style={[styles.currencySuffix, { color: theme.textSecondary }]}>
            MXN
          </Text>
        </View>
      </View>

      {/* Montos rápidos sugeridos */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Montos sugeridos
        </Text>
        <View style={styles.chipsWrap}>
          {activePeriodMeta.presets.map((amount) => {
            const selected = rawDigits === String(amount);
            return (
              <Pressable
                key={amount}
                onPress={() => handleSelectPreset(amount)}
                style={({ pressed }) => [
                  styles.presetChip,
                  {
                    backgroundColor: selected
                      ? theme.primary
                      : theme.inputBackground,
                    borderColor: selected ? theme.primary : theme.inputBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    { color: selected ? "#FFFFFF" : theme.text },
                  ]}
                >
                  ${amount.toLocaleString("es-MX")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {errMsg ? (
        <View style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>
            {errMsg}
          </Text>
        </View>
      ) : null}

      <AppButton
        title={submitLabel}
        loading={loading}
        onPress={handleSubmit}
      />
    </View>
  );
}

/* ========================================================
   2. TIPOS DE EMPLEO / CONTRATO (SELECCIÓN MÚLTIPLE)
   ======================================================== */
export function ContractTypesEditor({
  initialValue,
  loading,
  error,
  submitLabel = "Guardar tipos de empleo",
  onSave,
}: {
  initialValue?: VacancyContractType[] | null;
  loading: boolean;
  error: unknown;
  submitLabel?: string;
  onSave: (tipos: VacancyContractType[]) => void;
}) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const [selected, setSelected] = useState<VacancyContractType[]>(
    initialValue ?? [],
  );

  const toggleType = (id: VacancyContractType) => {
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";

  return (
    <View style={styles.form}>
      <Text style={[styles.helperCaption, { color: theme.textSecondary }]}>
        Puedes elegir una o varias opciones para filtrar tus vacantes.
      </Text>

      <View
        style={[
          styles.listCard,
          { backgroundColor: cardBg, borderColor: hairline },
        ]}
      >
        {VACANCY_CONTRACTS.map((contract, idx) => {
          const active = selected.includes(contract.id);
          const displayLabel =
            contract.id === "practicas"
              ? "Prácticas / Aprendiz"
              : contract.label;
          return (
            <View key={contract.id}>
              <Pressable
                onPress={() => toggleType(contract.id)}
                style={({ pressed }) => [
                  styles.optionRow,
                  active && { backgroundColor: theme.primarySoft },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.optionTitle,
                      { color: active ? theme.primary : theme.text },
                    ]}
                  >
                    {displayLabel}
                  </Text>
                  <Text
                    style={[
                      styles.optionDesc,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {CONTRACT_DESCRIPTIONS[contract.id]}
                  </Text>
                </View>

                <View
                  style={[
                    styles.checkCircle,
                    {
                      backgroundColor: active ? theme.primary : "transparent",
                      borderColor: active ? theme.primary : theme.textMuted,
                    },
                  ]}
                >
                  {active ? (
                    <Check size={13} color="#FFFFFF" strokeWidth={3} />
                  ) : null}
                </View>
              </Pressable>

              {idx < VACANCY_CONTRACTS.length - 1 ? (
                <View
                  style={[styles.insetDivider, { backgroundColor: hairline }]}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>
            {extractErrorMessage(error, "No se pudieron guardar tus opciones.")}
          </Text>
        </View>
      ) : null}

      <AppButton
        title={submitLabel}
        loading={loading}
        onPress={() => onSave(selected)}
      />
    </View>
  );
}

/* ========================================================
   3. HORARIO LABORAL, TURNOS Y DISPONIBILIDAD INMEDIATA
   ======================================================== */
export function ScheduleAvailabilityEditor({
  initialValue,
  loading,
  error,
  submitLabel = "Guardar disponibilidad",
  onSave,
}: {
  initialValue?: ProfileJobPreferences | null;
  loading: boolean;
  error: unknown;
  submitLabel?: string;
  onSave: (payload: {
    horarios: PreferredWorkSchedule[];
    turnos: PreferredWorkShift[];
    disponible_inmediato: boolean;
  }) => void;
}) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const [horarios, setHorarios] = useState<PreferredWorkSchedule[]>(
    initialValue?.horarios ?? [],
  );
  const [turnos, setTurnos] = useState<PreferredWorkShift[]>(
    initialValue?.turnos ?? [],
  );
  const [disponibleInmediato, setDisponibleInmediato] = useState<boolean>(
    initialValue?.disponible_inmediato ?? true,
  );

  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const trackFalse = isDark
    ? "rgba(255, 255, 255, 0.18)"
    : "rgba(23, 18, 14, 0.16)";

  const toggleHorario = (id: PreferredWorkSchedule) => {
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setHorarios((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleTurno = (id: PreferredWorkShift) => {
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setTurnos((prev) => {
      if (id === "disponibilidad_total") {
        return prev.includes(id) ? [] : ["disponibilidad_total"];
      }
      const withoutAll = prev.filter((item) => item !== "disponibilidad_total");
      return withoutAll.includes(id)
        ? withoutAll.filter((item) => item !== id)
        : [...withoutAll, id];
    });
  };

  return (
    <View style={styles.form}>
      {/* Disponibilidad inmediata */}
      <View
        style={[
          styles.switchCard,
          {
            backgroundColor: cardBg,
            borderColor: disponibleInmediato ? theme.primary : hairline,
          },
        ]}
      >
        <View
          style={[
            styles.switchIconBox,
            { backgroundColor: theme.primarySoft },
          ]}
        >
          <Sparkles size={17} color={theme.primary} />
        </View>
        <View style={styles.flexOne}>
          <Text style={[styles.switchTitle, { color: theme.text }]}>
            Disponible de inmediato
          </Text>
          <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
            {disponibleInmediato
              ? "Las empresas sabrán que puedes incorporarte pronto"
              : "Requiere aviso previo antes de iniciar"}
          </Text>
        </View>
        <Switch
          value={disponibleInmediato}
          onValueChange={(val) => {
            if (Platform.OS !== "web") void Haptics.selectionAsync();
            setDisponibleInmediato(val);
          }}
          trackColor={{ false: trackFalse, true: theme.primary }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Horario laboral deseado */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionTitleRow}>
          <Clock size={14} color={theme.primary} />
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Horario laboral deseado
          </Text>
        </View>
        <View
          style={[
            styles.listCard,
            { backgroundColor: cardBg, borderColor: hairline },
          ]}
        >
          {JOB_SCHEDULE_OPTIONS.map((opt, idx) => {
            const active = horarios.includes(opt.id);
            return (
              <View key={opt.id}>
                <Pressable
                  onPress={() => toggleHorario(opt.id)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    active && { backgroundColor: theme.primarySoft },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.flexOne}>
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: active ? theme.primary : theme.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={[
                        styles.optionDesc,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {opt.description}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      {
                        backgroundColor: active ? theme.primary : "transparent",
                        borderColor: active ? theme.primary : theme.textMuted,
                      },
                    ]}
                  >
                    {active ? (
                      <Check size={13} color="#FFFFFF" strokeWidth={3} />
                    ) : null}
                  </View>
                </Pressable>
                {idx < JOB_SCHEDULE_OPTIONS.length - 1 ? (
                  <View
                    style={[styles.insetDivider, { backgroundColor: hairline }]}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      </View>

      {/* Turnos preferidos */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionTitleRow}>
          <Sun size={14} color={theme.primary} />
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Turnos de preferencia
          </Text>
        </View>
        <View style={styles.chipsWrap}>
          {JOB_SHIFT_OPTIONS.map((opt) => {
            const active = turnos.includes(opt.id);
            return (
              <Pressable
                key={opt.id}
                onPress={() => toggleTurno(opt.id)}
                style={({ pressed }) => [
                  styles.shiftPill,
                  {
                    backgroundColor: active
                      ? theme.primary
                      : theme.inputBackground,
                    borderColor: active ? theme.primary : theme.inputBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.shiftPillTitle,
                    { color: active ? "#FFFFFF" : theme.text },
                  ]}
                >
                  {opt.label}
                </Text>
                <Text
                  style={[
                    styles.shiftPillSub,
                    {
                      color: active
                        ? "rgba(255,255,255,0.82)"
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {opt.detail}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>
            {extractErrorMessage(
              error,
              "No se pudo guardar tu disponibilidad.",
            )}
          </Text>
        </View>
      ) : null}

      <AppButton
        title={submitLabel}
        loading={loading}
        onPress={() =>
          onSave({
            horarios,
            turnos,
            disponible_inmediato: disponibleInmediato,
          })
        }
      />
    </View>
  );
}

/* ========================================================
   4. TÍTULOS DE EMPLEO (HASTA 10 — ELEGIR, AGREGAR O BORRAR)
   ======================================================== */
export function JobTitlesEditor({
  initialValue,
  loading,
  error,
  submitLabel = "Guardar títulos de empleo",
  onSave,
}: {
  initialValue?: string[] | null;
  loading: boolean;
  error: unknown;
  submitLabel?: string;
  onSave: (titulos: string[]) => void;
}) {
  const theme = useTheme();

  const [titles, setTitles] = useState<string[]>(() =>
    (initialValue ?? []).slice(0, MAX_JOB_TITLES),
  );
  const [draft, setDraft] = useState("");
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  const isFull = titles.length >= MAX_JOB_TITLES;

  const addTitle = (raw: string) => {
    const clean = raw.trim().slice(0, 80);
    if (!clean) return;

    const already = titles.some(
      (item) => item.toLowerCase() === clean.toLowerCase(),
    );
    if (already) {
      setDraft("");
      setLimitNotice(null);
      return;
    }

    if (titles.length >= MAX_JOB_TITLES) {
      setLimitNotice(`Puedes elegir hasta ${MAX_JOB_TITLES} títulos de empleo.`);
      return;
    }

    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setTitles((prev) => [...prev, clean]);
    setDraft("");
    setLimitNotice(null);
  };

  const removeTitle = (target: string) => {
    if (Platform.OS !== "web") void Haptics.selectionAsync();
    setTitles((prev) => prev.filter((item) => item !== target));
    setLimitNotice(null);
  };

  const toggleSuggested = (suggestion: string) => {
    const exists = titles.some(
      (item) => item.toLowerCase() === suggestion.toLowerCase(),
    );
    if (exists) {
      removeTitle(
        titles.find((item) => item.toLowerCase() === suggestion.toLowerCase())!,
      );
      return;
    }
    addTitle(suggestion);
  };

  return (
    <View style={styles.form}>
      {/* Input para agregar título personalizado */}
      <View style={styles.sectionBlock}>
        <View style={styles.counterRow}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Agrega un título de empleo
          </Text>
          <Text
            style={[
              styles.counterBadge,
              { color: isFull ? theme.primary : theme.textMuted },
            ]}
          >
            {titles.length} / {MAX_JOB_TITLES}
          </Text>
        </View>

        <View
          style={[
            styles.addInputRow,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={(t) => {
              setDraft(t);
              if (limitNotice) setLimitNotice(null);
            }}
            placeholder="Ej. Barista, Auxiliar Contable, Chofer..."
            placeholderTextColor={theme.textMuted}
            maxLength={80}
            returnKeyType="done"
            selectionColor={theme.primary}
            onSubmitEditing={() => addTitle(draft)}
            style={[styles.addInput, { color: theme.text }]}
          />
          <Pressable
            onPress={() => addTitle(draft)}
            disabled={!draft.trim() || isFull}
            style={({ pressed }) => [
              styles.addPillBtn,
              {
                backgroundColor:
                  draft.trim() && !isFull ? theme.primary : theme.divider,
              },
              pressed && styles.pressed,
            ]}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.addPillText}>Agregar</Text>
          </Pressable>
        </View>

        {limitNotice ? (
          <Text style={[styles.limitText, { color: theme.primary }]}>
            {limitNotice}
          </Text>
        ) : null}
      </View>

      {/* Títulos seleccionados con botón para borrar */}
      {titles.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Tus títulos seleccionados
          </Text>
          <View style={styles.chipsWrap}>
            {titles.map((title) => (
              <Pressable
                key={title}
                onPress={() => removeTitle(title)}
                style={({ pressed }) => [
                  styles.selectedChip,
                  {
                    backgroundColor: theme.primarySoft,
                    borderColor: theme.primaryBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.selectedChipText, { color: theme.primary }]}
                >
                  {title}
                </Text>
                <View
                  style={[
                    styles.removeChipDot,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <X size={10} color="#FFFFFF" strokeWidth={3} />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Sugerencias populares */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Sugerencias populares
        </Text>
        <View style={styles.chipsWrap}>
          {SUGGESTED_JOB_TITLES.map((item) => {
            const active = titles.some(
              (t) => t.toLowerCase() === item.toLowerCase(),
            );
            return (
              <Pressable
                key={item}
                onPress={() => toggleSuggested(item)}
                style={({ pressed }) => [
                  styles.suggestionChip,
                  {
                    backgroundColor: active
                      ? theme.primary
                      : theme.inputBackground,
                    borderColor: active ? theme.primary : theme.inputBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.suggestionChipText,
                    { color: active ? "#FFFFFF" : theme.text },
                  ]}
                >
                  {active ? `✓ ${item}` : `+ ${item}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>
            {extractErrorMessage(
              error,
              "No se pudieron guardar tus títulos de empleo.",
            )}
          </Text>
        </View>
      ) : null}

      <AppButton
        title={submitLabel}
        loading={loading}
        onPress={() => onSave(titles)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { width: "100%", gap: 18 },
  flexOne: { flex: 1, gap: 2 },
  sectionBlock: { gap: 8 },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontSize: 13, fontWeight: "600", marginLeft: 2 },
  helperCaption: { fontSize: 13.5, lineHeight: 19 },
  segmentedTrack: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: { fontSize: 13.5 },
  salaryInputBox: {
    minHeight: 60,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  currencyBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  salaryInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
    paddingVertical: 10,
  },
  currencySuffix: { fontSize: 14, fontWeight: "700" },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetChipText: { fontSize: 13.5, fontWeight: "700" },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  optionTitle: { fontSize: 15.5, fontWeight: "600", letterSpacing: -0.2 },
  optionDesc: { fontSize: 12.5, lineHeight: 17 },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.6,
    alignItems: "center",
    justifyContent: "center",
  },
  insetDivider: { height: StyleSheet.hairlineWidth, marginLeft: 14 },
  switchCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  switchIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  switchTitle: { fontSize: 15.5, fontWeight: "700" },
  switchSub: { fontSize: 12.5, lineHeight: 17 },
  shiftPill: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 1,
  },
  shiftPillTitle: { fontSize: 13.5, fontWeight: "700" },
  shiftPillSub: { fontSize: 11.5 },
  counterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  counterBadge: { fontSize: 12.5, fontWeight: "700" },
  addInputRow: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addInput: { flex: 1, fontSize: 15.5, paddingVertical: 10 },
  addPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
  },
  addPillText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
  limitText: { fontSize: 12.5, fontWeight: "600", marginLeft: 2 },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectedChipText: { fontSize: 13.5, fontWeight: "700" },
  removeChipDot: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  suggestionChipText: { fontSize: 13, fontWeight: "600" },
  errorBox: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  errorText: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
  pressed: { opacity: 0.7 },
});
