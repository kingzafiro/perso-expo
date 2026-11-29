import * as Haptics from "expo-haptics";
import {
  Building2,
  FileText,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react-native";
import type { ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

interface ApplicationTermsOverlayProps {
  visible: boolean;
  companyName?: string | null;
  vacancyTitle?: string | null;
  accepted: boolean;
  onAcceptAndClose: () => void;
  onClose: () => void;
}

interface TermsSectionItem {
  id: string;
  title: string;
  icon: ReactNode;
  iconBg: string;
  bullets: string[];
}

export function ApplicationTermsOverlay({
  visible,
  companyName,
  vacancyTitle,
  accepted,
  onAcceptAndClose,
  onClose,
}: ApplicationTermsOverlayProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  if (!visible) return null;

  const employerLabel = companyName?.trim() || "la empresa";
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const sectionBg = isDark ? "#2C2C2E" : "#F2F2F7";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(118, 118, 128, 0.12)";

  const cardWidth = Math.min(screenWidth - 24, 540);
  const cardHeight = Math.min(
    screenHeight - Math.max(insets.top + insets.bottom + 48, 88),
    720,
  );

  const sections: TermsSectionItem[] = [
    {
      id: "shared_info",
      title: "1. Información que compartes al postularte",
      icon: <FileText size={16} color={theme.primary} />,
      iconBg: theme.primarySoft,
      bullets: [
        `Tu perfil profesional (nombre, foto, experiencia, escolaridad, nivel de inglés y ubicación general para estimar traslados) será visible para ${employerLabel}.`,
        "Tu Currículum Vitae (CV) en PDF y tu mensaje de presentación se comparten automáticamente para evaluar tu perfil.",
        "Tus datos de contacto (teléfono verificado y correo electrónico) estarán disponibles únicamente para dar seguimiento a tu postulación.",
      ],
    },
    {
      id: "allowed_actions",
      title: "2. Lo que las empresas pueden hacer",
      icon: <Building2 size={16} color="#0A84FF" />,
      iconBg: "rgba(10, 132, 255, 0.14)",
      bullets: [
        "Revisar tu perfil y CV, así como actualizar el estado de tu proceso (En revisión, Entrevista, Contratado o Descartada).",
        "Contactarte por llamada telefónica o correo electrónico respecto a esta vacante.",
        "Programar entrevistas presenciales o en línea y enviarte actualizaciones del proceso.",
        "Enviarte una invitación para integrarte a su equipo de empleados dentro de Perso en caso de ser seleccionado.",
      ],
    },
    {
      id: "protected_docs",
      title: "3. Protección de tu INE y documentos oficiales",
      icon: <ShieldCheck size={16} color="#34C759" />,
      iconBg: "rgba(52, 199, 89, 0.14)",
      bullets: [
        "Tu INE y el resto de tus documentos oficiales (CURP, RFC, Constancia de Situación Fiscal, NSS, acta de nacimiento, comprobante de domicilio, etc.) permanecen bloqueados y NO se comparten automáticamente al postularte.",
        "Si la empresa necesita consultar alguno para validar tu identidad o avanzar en tu contratación, deberá enviarte una solicitud formal.",
        "Tú decides si aprobar o rechazar cada solicitud y puedes revocar el acceso en cualquier momento desde Tú → Solicitudes de documentos.",
      ],
    },
    {
      id: "prohibited",
      title: "4. Lo que las empresas NO pueden hacer",
      icon: <ShieldAlert size={16} color="#FF3B30" />,
      iconBg: "rgba(255, 59, 48, 0.14)",
      bullets: [
        "Usar tus datos personales o documentos para fines distintos al reclutamiento de esta vacante, ni venderlos o transferirlos a terceros no autorizados.",
        "Visualizar tu INE u otros documentos oficiales sin tu autorización expresa.",
        "Exigir pagos, depósitos, compra de material o cuotas para postularte o asistir a una entrevista.",
      ],
    },
    {
      id: "rights",
      title: "5. Tus derechos y seguridad",
      icon: <Lock size={16} color="#5856D6" />,
      iconBg: "rgba(88, 86, 214, 0.14)",
      bullets: [
        "El uso de tu información debe apegarse a la legislación aplicable en materia de protección de datos personales (LFPDPPP) y a las políticas de Perso.",
        "Si detectas prácticas indebidas, información engañosa o mal uso de tus datos, puedes reportar la vacante directamente desde el detalle del empleo.",
      ],
    },
  ];

  const handleClose = () => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    onClose();
  };

  const handleAccept = () => {
    if (Platform.OS !== "web") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onAcceptAndClose();
  };

  return (
    <View
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top + 12, 20),
          paddingBottom: Math.max(insets.bottom + 12, 20),
        },
      ]}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={handleClose}
        accessibilityLabel="Cerrar términos y condiciones"
      />

      <View
        style={[
          styles.card,
          {
            width: cardWidth,
            height: cardHeight,
            backgroundColor: cardBg,
            borderColor: hairline,
          },
        ]}
      >
        {/* Cabecera */}
        <View style={[styles.header, { borderBottomColor: hairline }]}>
          <View
            style={[
              styles.headerIcon,
              { backgroundColor: theme.primarySoft },
            ]}
          >
            <ShieldCheck size={17} color={theme.primary} />
          </View>

          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              Términos y condiciones
            </Text>
            <Text
              style={[styles.subtitle, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {vacancyTitle
                ? `${employerLabel} · ${vacancyTitle}`
                : `Uso de tu información por ${employerLabel}`}
            </Text>
          </View>

          <Pressable
            onPress={handleClose}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: subtleFill },
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Cerrar"
          >
            <X size={16} color={theme.text} />
          </Pressable>
        </View>

        {/* Contenido desplazable */}
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.introText, { color: theme.textSecondary }]}>
            Al enviar tu postulación en Perso, confirmas que conoces y aceptas
            las condiciones bajo las cuales las empresas pueden consultar y
            tratar tu información durante el proceso de selección:
          </Text>

          {sections.map((section) => (
            <View
              key={section.id}
              style={[styles.sectionCard, { backgroundColor: sectionBg }]}
            >
              <View style={styles.sectionHeader}>
                <View
                  style={[
                    styles.sectionIconBox,
                    { backgroundColor: section.iconBg },
                  ]}
                >
                  {section.icon}
                </View>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {section.title}
                </Text>
              </View>

              <View style={styles.bulletList}>
                {section.bullets.map((bullet, idx) => (
                  <View key={`${section.id}-${idx}`} style={styles.bulletRow}>
                    <View
                      style={[
                        styles.bulletDot,
                        { backgroundColor: theme.textMuted },
                      ]}
                    />
                    <Text
                      style={[
                        styles.bulletText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {bullet}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Pie fijo */}
        <View style={[styles.footer, { borderTopColor: hairline }]}>
          <AppButton
            title={accepted ? "Términos aceptados" : "Entendido y aceptar"}
            onPress={handleAccept}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 70,
    backgroundColor: "rgba(0, 0, 0, 0.56)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  card: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.25,
  },
  subtitle: {
    fontSize: 12,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    padding: 15,
    gap: 12,
  },
  introText: {
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  sectionCard: {
    borderRadius: 16,
    padding: 13,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  sectionIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.15,
  },
  bulletList: {
    gap: 7,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18.5,
  },
  footer: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.65,
  },
});
