import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  Briefcase,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PersoMark } from "@/components/ui/PersoBrandIcon";
import {
  VACANCY_CONTRACTS,
  type EmployerVacancy,
  type VacancyModality,
} from "@/features/employer/types/employer.types";
import { JobDetailModal } from "@/features/jobs/components/JobDetailModal";
import { JobFeedCard } from "@/features/jobs/components/JobFeedCard";
import {
  usePublicVacancies,
  useToggleFavoriteVacancy,
} from "@/features/jobs/hooks/use-jobs";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import { useFullProfile } from "@/features/profile/hooks/use-full-profile";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/stores/auth.store";

const MODALITY_FILTERS: { id: VacancyModality | "all"; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "presencial", label: "Presencial" },
  { id: "hibrido", label: "Híbrido" },
  { id: "remoto", label: "Remoto" },
];

function getFirstName(nombre?: string | null, email?: string) {
  const clean = (nombre ?? "").trim();
  if (clean) return clean.split(/\s+/)[0];
  if (email) {
    const prefix = email.split("@")[0];
    if (prefix) return prefix.charAt(0).toUpperCase() + prefix.slice(1);
  }
  return "hola";
}

function getInitials(nombre?: string | null, email?: string) {
  const clean = (nombre ?? "").trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (email?.[0] || "P").toUpperCase();
}

export default function InicioScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);

  const [searchText, setSearchText] = useState("");
  const [modalidad, setModalidad] = useState<VacancyModality | "all">("all");
  const [soloPreferencias, setSoloPreferencias] = useState(false);
  const [selectedVacancy, setSelectedVacancy] =
    useState<EmployerVacancy | null>(null);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const { data: fullProfile, refetch: refetchProfile } = useFullProfile();
  const prefs = fullProfile?.preferencias_empleo ?? null;

  const hasJobPreferences = useMemo(() => {
    if (!prefs) return false;
    return Boolean(
      prefs.sueldo_minimo ||
        prefs.tipos_contrato.length > 0 ||
        prefs.titulos_empleo.length > 0,
    );
  }, [prefs]);

  const preferencesSummary = useMemo(() => {
    if (!prefs) return "";
    const parts: string[] = [];
    if (prefs.sueldo_minimo) {
      const periodShort =
        prefs.sueldo_periodo === "quincenal"
          ? "qna"
          : prefs.sueldo_periodo === "semanal"
            ? "sem"
            : "mes";
      parts.push(
        `Desde $${prefs.sueldo_minimo.toLocaleString("es-MX")}/${periodShort}`,
      );
    }
    if (prefs.tipos_contrato.length > 0) {
      const firstLabel =
        VACANCY_CONTRACTS.find((c) => c.id === prefs.tipos_contrato[0])
          ?.label ?? prefs.tipos_contrato[0];
      parts.push(
        prefs.tipos_contrato.length > 1
          ? `${firstLabel} +${prefs.tipos_contrato.length - 1}`
          : firstLabel,
      );
    }
    if (prefs.titulos_empleo.length > 0) {
      parts.push(
        `${prefs.titulos_empleo.length} puesto${prefs.titulos_empleo.length === 1 ? "" : "s"}`,
      );
    }
    return parts.join(" · ");
  }, [prefs]);

  const {
    data: vacancies = [],
    isLoading,
    refetch,
  } = usePublicVacancies({
    q: searchText,
    modalidad,
    soloPreferencias: hasJobPreferences && soloPreferencias,
  });
  const { toggleFavorite } = useToggleFavoriteVacancy();

  const firstName = getFirstName(user?.nombre, user?.email);
  const initials = getInitials(user?.nombre, user?.email);

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    try {
      await Promise.all([refetch(), refetchProfile()]);
    } finally {
      setManualRefreshing(false);
    }
  };

  const handleToggleFavorite = (vacancy: EmployerVacancy) => {
    toggleFavorite(vacancy);
  };

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.08)";

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + 14, 24) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={manualRefreshing}
            onRefresh={() => void handleManualRefresh()}
            tintColor={theme.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <View style={styles.eyebrowRow}>
              <PersoMark width={16} color={theme.primary} />
              <Text style={[styles.eyebrow, { color: theme.primary }]}>
                VACANTES EN PERSO
              </Text>
            </View>
            <Text
              style={[styles.title, { color: theme.text }]}
              numberOfLines={1}
            >
              Hola, {firstName}
            </Text>
          </View>

          <ProfileAvatar
            uri={user?.foto_perfil}
            initials={initials}
            size={44}
            onPress={() => router.push("/(app)/tu/perfil")}
          />
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <Search size={17} color={theme.textMuted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Puesto, ciudad o palabra clave..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
          />
          {searchText.length > 0 ? (
            <Pressable onPress={() => setSearchText("")} hitSlop={8}>
              <X size={16} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {hasJobPreferences ? (
            <Pressable
              onPress={() => {
                if (Platform.OS !== "web") void Haptics.selectionAsync();
                setSoloPreferencias((prev) => !prev);
              }}
              style={[
                styles.filterPill,
                styles.prefPill,
                {
                  backgroundColor: soloPreferencias
                    ? theme.primary
                    : theme.primarySoft,
                  borderColor: soloPreferencias
                    ? theme.primary
                    : theme.primaryBorder,
                },
              ]}
            >
              <Sparkles
                size={13}
                color={soloPreferencias ? "#FFFFFF" : theme.primary}
              />
              <Text
                style={[
                  styles.filterText,
                  { color: soloPreferencias ? "#FFFFFF" : theme.primary },
                ]}
              >
                Para ti
              </Text>
            </Pressable>
          ) : null}

          {MODALITY_FILTERS.map((item) => {
            const active = modalidad === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  if (Platform.OS !== "web") void Haptics.selectionAsync();
                  setModalidad(item.id);
                }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.primary : cardBg,
                    borderColor: active ? theme.primary : cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? "#FFFFFF" : theme.text },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {hasJobPreferences && preferencesSummary ? (
          <Pressable
            onPress={() => {
              if (Platform.OS !== "web") void Haptics.selectionAsync();
              router.push("/(app)/tu/perfil");
            }}
            style={[
              styles.prefsStrip,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <SlidersHorizontal size={14} color={theme.primary} />
            <Text
              style={[styles.prefsStripText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {preferencesSummary}
            </Text>
            <Text style={[styles.prefsStripAction, { color: theme.primary }]}>
              Ajustar
            </Text>
          </Pressable>
        ) : null}

        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : vacancies.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: theme.primarySoft },
              ]}
            >
              <Briefcase size={24} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No encontramos vacantes por ahora
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              {searchText || modalidad !== "all" || soloPreferencias
                ? "Prueba limpiar tus filtros de búsqueda para ver todas las oportunidades."
                : "En cuanto las empresas publiquen nuevas vacantes aparecerán aquí."}
            </Text>
            {soloPreferencias ? (
              <Pressable
                onPress={() => setSoloPreferencias(false)}
                style={[
                  styles.clearPrefsBtn,
                  { backgroundColor: theme.primarySoft },
                ]}
              >
                <Text
                  style={[styles.clearPrefsBtnText, { color: theme.primary }]}
                >
                  Ver todas las vacantes
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.list}>
            {vacancies.map((vacancy) => (
              <JobFeedCard
                key={vacancy.id_vacante}
                vacancy={vacancy}
                onToggleFavorite={() => handleToggleFavorite(vacancy)}
                onPress={() => {
                  if (Platform.OS !== "web") void Haptics.selectionAsync();
                  setSelectedVacancy(vacancy);
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <JobDetailModal
        vacancy={selectedVacancy}
        onClose={() => setSelectedVacancy(null)}
        onApplied={(id) =>
          setSelectedVacancy((prev) =>
            prev && prev.id_vacante === id
              ? { ...prev, ya_postulado: true, estado_postulacion: "enviada" }
              : prev,
          )
        }
        onFavoriteChanged={(id, isFavorite) =>
          setSelectedVacancy((prev) =>
            prev && prev.id_vacante === id
              ? { ...prev, es_favorito: isFavorite }
              : prev,
          )
        }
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
    paddingBottom: 130,
    gap: 14,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    gap: 12,
  },

  headerText: {
    flex: 1,
    gap: 2,
  },

  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -0.6,
  },

  searchBox: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },

  filtersRow: {
    gap: 8,
    paddingVertical: 2,
  },

  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },

  prefPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  prefsStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },

  prefsStripText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "500",
  },

  prefsStripAction: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  clearPrefsBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },

  clearPrefsBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
  },

  filterText: {
    fontSize: 13,
    fontWeight: "700",
  },

  loaderBox: {
    paddingVertical: 48,
    alignItems: "center",
  },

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

  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: "center",
  },

  list: {
    gap: 12,
  },
});
