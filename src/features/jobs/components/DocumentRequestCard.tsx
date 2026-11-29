import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  BadgeCheck,
  CheckCircle2,
  Lock,
  ShieldCheck,
  ShieldOff,
  UploadCloud,
} from "lucide-react-native";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppButton } from "@/components/ui/AppButton";
import { Spinner } from "@/components/ui/Spinner";
import {
  getDocumentColor,
  getDocumentIcon,
} from "@/features/documents/components/DocumentVisuals";
import { CompanyLogo } from "@/features/employer/components/CompanyLogo";
import type { DocumentAccessRequest } from "@/features/employer/types/applicant-profile.types";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

interface DocumentRequestCardProps {
  request: DocumentAccessRequest;
  companyLogoUrl?: string | null;
  loading?: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRevoke: () => void;
}

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return date.toLocaleDateString("es-MX", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return null;
  }
}

export function DocumentRequestCard({
  request,
  companyLogoUrl,
  loading = false,
  onApprove,
  onReject,
  onRevoke,
}: DocumentRequestCardProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const cardBg = isDark ? "#181513" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.07)";
  const insetBg = isDark
    ? "rgba(255, 255, 255, 0.04)"
    : "rgba(23, 18, 14, 0.03)";
  const dividerColor = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(60, 60, 67, 0.11)";

  const missingCount = request.documentos_solicitados.filter(
    (d) => d.subido === false,
  ).length;
  const totalDocs = request.documentos_solicitados.length;

  const isPending = request.estado === "pendiente";
  const isApproved = request.estado === "aprobada";
  const isRejected = request.estado === "rechazada";

  const statusMeta = isApproved
    ? {
        label: "Autorizado",
        text: isDark ? "#4CD964" : "#1F8A3D",
        bg: isDark ? "rgba(52, 199, 89, 0.16)" : "rgba(52, 199, 89, 0.12)",
      }
    : isPending
      ? {
          label: "Pendiente",
          text: isDark ? "#FFB340" : "#B25E00",
          bg: isDark ? "rgba(255, 159, 10, 0.16)" : "rgba(255, 159, 10, 0.12)",
        }
      : isRejected
        ? {
            label: "Rechazada",
            text: theme.textSecondary,
            bg: insetBg,
          }
        : {
            label: "Revocado",
            text: isDark ? "#FF6961" : "#C92A22",
            bg: isDark
              ? "rgba(255, 69, 58, 0.14)"
              : "rgba(255, 59, 48, 0.09)",
          };

  const dateLabel = formatShortDate(
    request.respondido_at ?? request.createdAt,
  );
  const destructiveColor = isDark ? "#FF453A" : "#D92D20";
  const greenTitleColor = isDark ? "#4CD964" : "#1B7F37";

  const triggerHaptic = () => {
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: cardBg, borderColor: cardBorder },
      ]}
    >
      {/* Cabecera de empresa con logotipo y estado */}
      <View style={styles.headerRow}>
        <CompanyLogo
          uri={request.empresa?.logo_url || companyLogoUrl}
          size={46}
          borderRadius={14}
        />

        <View style={styles.companyInfo}>
          <View style={styles.companyNameRow}>
            <Text
              style={[styles.companyName, { color: theme.text }]}
              numberOfLines={1}
            >
              {request.empresa?.nombre_comercial || "Empresa en Perso"}
            </Text>
            {request.empresa?.verificada ? (
              <BadgeCheck size={15} color="#34C759" />
            ) : null}
          </View>

          {request.vacante?.titulo ? (
            <Text
              style={[styles.vacancySub, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {request.vacante.titulo}
            </Text>
          ) : request.empresa?.industria ? (
            <Text
              style={[styles.vacancySub, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {request.empresa.industria}
            </Text>
          ) : null}
        </View>

        <View style={[styles.statusPill, { backgroundColor: statusMeta.bg }]}>
          <Text style={[styles.statusPillText, { color: statusMeta.text }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      {/* Mensaje de la empresa o contexto */}
      {request.mensaje ? (
        <View
          style={[
            styles.messageCallout,
            {
              backgroundColor: insetBg,
              borderLeftColor: theme.primary,
            },
          ]}
        >
          <Text style={[styles.messageText, { color: theme.textSecondary }]}>
            “{request.mensaje}”
          </Text>
        </View>
      ) : isPending ? (
        <Text style={[styles.contextNote, { color: theme.textSecondary }]}>
          Solicita permiso para revisar estos documentos de tu expediente.
        </Text>
      ) : null}

      {/* Lista agrupada de documentos con los colores e íconos oficiales */}
      <View style={styles.docsBlock}>
        <View style={styles.docsHeaderRow}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            DOCUMENTOS SOLICITADOS
          </Text>
          <Text style={[styles.docsCount, { color: theme.textMuted }]}>
            {totalDocs} {totalDocs === 1 ? "documento" : "documentos"}
          </Text>
        </View>

        <View
          style={[
            styles.docsGroup,
            { backgroundColor: insetBg, borderColor: cardBorder },
          ]}
        >
          {request.documentos_solicitados.map((doc, index) => {
            const uploaded = doc.subido !== false;
            const iconColor = getDocumentColor(doc.tipo);
            const isLast = index === totalDocs - 1;

            return (
              <View key={doc.tipo}>
                <View style={styles.docRow}>
                  <View
                    style={[
                      styles.docIconBadge,
                      {
                        backgroundColor: iconColor,
                        opacity: uploaded ? 1 : 0.65,
                      },
                    ]}
                  >
                    {getDocumentIcon(doc.tipo, 15, "#FFFFFF")}
                  </View>

                  <View style={styles.flexOne}>
                    <Text
                      numberOfLines={1}
                      style={[styles.docTitle, { color: theme.text }]}
                    >
                      {doc.etiqueta}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.docStatus,
                        {
                          color: !uploaded
                            ? theme.primary
                            : isApproved
                              ? "#34C759"
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      {!uploaded
                        ? "Pendiente por subir"
                        : isApproved
                          ? "Visible para esta empresa"
                          : "Listo en tu expediente"}
                    </Text>
                  </View>

                  {!uploaded ? (
                    <Pressable
                      onPress={() => {
                        triggerHaptic();
                        router.push("/(app)/tu/documentos");
                      }}
                      style={({ pressed }) => [
                        styles.uploadLink,
                        { backgroundColor: theme.primarySoft },
                        pressed && styles.pressed,
                      ]}
                    >
                      <UploadCloud size={13} color={theme.primary} />
                      <Text
                        style={[
                          styles.uploadLinkText,
                          { color: theme.primary },
                        ]}
                      >
                        Subir
                      </Text>
                    </Pressable>
                  ) : isApproved ? (
                    <CheckCircle2 size={17} color="#34C759" />
                  ) : isPending ? (
                    <CheckCircle2 size={16} color={theme.textMuted} />
                  ) : (
                    <Lock size={15} color={theme.textMuted} />
                  )}
                </View>

                {!isLast ? (
                  <View
                    style={[
                      styles.docDivider,
                      { backgroundColor: dividerColor },
                    ]}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      </View>

      {missingCount > 0 && (isPending || isApproved) ? (
        <Text style={[styles.missingHint, { color: theme.textSecondary }]}>
          Te{" "}
          {missingCount === 1
            ? "falta subir 1 documento"
            : `faltan subir ${missingCount} documentos`}
          . Puedes cargarlo en Mis documentos y al autorizar quedará visible
          para esta empresa.
        </Text>
      ) : null}

      {/* Panel de decisión / estado de privacidad */}
      {isPending ? (
        <View style={styles.actions}>
          <AppButton
            title="Autorizar acceso"
            loading={loading}
            onPress={() => {
              triggerHaptic();
              onApprove();
            }}
          />
          <Pressable
            disabled={loading}
            onPress={() => {
              triggerHaptic();
              onReject();
            }}
            style={({ pressed }) => [
              styles.secondaryActionBtn,
              { backgroundColor: insetBg, borderColor: cardBorder },
              pressed && styles.pressed,
            ]}
          >
            {loading ? (
              <Spinner
                size={16}
                strokeWidth={2.2}
                color={theme.textSecondary}
              />
            ) : (
              <Text
                style={[
                  styles.secondaryActionText,
                  { color: theme.textSecondary },
                ]}
              >
                Rechazar solicitud
              </Text>
            )}
          </Pressable>
        </View>
      ) : isApproved ? (
        <View
          style={[
            styles.accessControlPanel,
            {
              backgroundColor: isDark
                ? "rgba(52, 199, 89, 0.10)"
                : "rgba(52, 199, 89, 0.07)",
              borderColor: isDark
                ? "rgba(52, 199, 89, 0.24)"
                : "rgba(52, 199, 89, 0.22)",
            },
          ]}
        >
          <View style={styles.accessStatusRow}>
            <View style={styles.shieldIconBox}>
              <ShieldCheck size={18} color="#FFFFFF" />
            </View>

            <View style={styles.flexOne}>
              <Text
                style={[styles.accessStatusTitle, { color: greenTitleColor }]}
              >
                Acceso autorizado
              </Text>
              <Text
                style={[
                  styles.accessStatusSubtitle,
                  { color: theme.textSecondary },
                ]}
              >
                {dateLabel
                  ? `Activo desde el ${dateLabel} · Puedes retirarlo cuando quieras`
                  : "Esta empresa puede consultar los documentos seleccionados"}
              </Text>
            </View>
          </View>

          <Pressable
            disabled={loading}
            onPress={() => {
              triggerHaptic();
              onRevoke();
            }}
            accessibilityRole="button"
            accessibilityLabel="Revocar acceso a documentos"
            style={({ pressed }) => [
              styles.revokeActionBtn,
              {
                backgroundColor: isDark
                  ? "rgba(255, 69, 58, 0.16)"
                  : "rgba(255, 59, 48, 0.09)",
                borderColor: isDark
                  ? "rgba(255, 69, 58, 0.30)"
                  : "rgba(255, 59, 48, 0.22)",
              },
              pressed && styles.pressed,
            ]}
          >
            {loading ? (
              <Spinner size={16} strokeWidth={2.2} color={destructiveColor} />
            ) : (
              <>
                <ShieldOff size={15} color={destructiveColor} />
                <Text
                  style={[styles.revokeActionText, { color: destructiveColor }]}
                >
                  Revocar acceso
                </Text>
              </>
            )}
          </Pressable>
        </View>
      ) : (
        <View
          style={[
            styles.closedPanel,
            { backgroundColor: insetBg, borderColor: cardBorder },
          ]}
        >
          <View
            style={[
              styles.closedIconBox,
              {
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.08)"
                  : "rgba(23, 18, 14, 0.06)",
              },
            ]}
          >
            {isRejected ? (
              <Lock size={15} color={theme.textMuted} />
            ) : (
              <ShieldOff size={15} color={destructiveColor} />
            )}
          </View>
          <View style={styles.flexOne}>
            <Text style={[styles.closedTitle, { color: theme.text }]}>
              {isRejected ? "Solicitud rechazada" : "Acceso revocado"}
            </Text>
            <Text
              style={[styles.closedSubtitle, { color: theme.textSecondary }]}
            >
              Tus documentos permanecen privados
              {dateLabel ? ` · ${dateLabel}` : ""}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  companyInfo: {
    flex: 1,
    gap: 2,
  },

  companyNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  companyName: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.25,
    flexShrink: 1,
  },

  vacancySub: {
    fontSize: 13,
  },

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },

  statusPillText: {
    fontSize: 11.5,
    fontWeight: "700",
  },

  contextNote: {
    fontSize: 13.5,
    lineHeight: 19,
  },

  messageCallout: {
    borderLeftWidth: 2.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  messageText: {
    fontSize: 13,
    lineHeight: 19,
  },

  docsBlock: {
    gap: 7,
  },

  docsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },

  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  docsCount: {
    fontSize: 11.5,
    fontWeight: "600",
  },

  docsGroup: {
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },

  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  docIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  flexOne: {
    flex: 1,
    gap: 1,
  },

  docTitle: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: -0.15,
  },

  docStatus: {
    fontSize: 12,
    fontWeight: "500",
  },

  docDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 51,
  },

  uploadLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  uploadLinkText: {
    fontSize: 12,
    fontWeight: "700",
  },

  missingHint: {
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: 2,
  },

  actions: {
    gap: 8,
    marginTop: 2,
  },

  secondaryActionBtn: {
    minHeight: 43,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },

  secondaryActionText: {
    fontSize: 14,
    fontWeight: "600",
  },

  accessControlPanel: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 11,
  },

  accessStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  shieldIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#34C759",
    alignItems: "center",
    justifyContent: "center",
  },

  accessStatusTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },

  accessStatusSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },

  revokeActionBtn: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
  },

  revokeActionText: {
    fontSize: 13.5,
    fontWeight: "700",
  },

  closedPanel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },

  closedIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  closedTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    letterSpacing: -0.15,
  },

  closedSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },

  pressed: {
    opacity: 0.72,
  },
});
