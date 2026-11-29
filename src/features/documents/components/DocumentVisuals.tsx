import * as Haptics from "expo-haptics";
import {
  Award,
  BadgeCheck,
  Briefcase,
  CreditCard,
  Eye,
  FileBadge2,
  FileSpreadsheet,
  FileText,
  Globe,
  Home,
  IdCard,
  Languages,
  Landmark,
  Lock,
  ShieldCheck,
} from "lucide-react-native";
import { type ReactNode } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

import {
  DOCUMENT_META,
  type DocumentType,
} from "../types/documents.types";

const FALLBACK_DOC_COLOR = "#8E8E93";

export function getDocumentColor(tipo: string): string {
  return DOCUMENT_META[tipo as DocumentType]?.color ?? FALLBACK_DOC_COLOR;
}

export function getDocumentIcon(
  tipo: string,
  size = 18,
  color = "#FFFFFF",
): ReactNode {
  switch (tipo) {
    case "cv":
      return <FileText size={size} color={color} />;
    case "ine":
    case "ine_atras":
      return <IdCard size={size} color={color} />;
    case "pasaporte":
      return <Globe size={size} color={color} />;
    case "visa":
      return <CreditCard size={size} color={color} />;
    case "curp":
      return <BadgeCheck size={size} color={color} />;
    case "rfc":
    case "constancia_fiscal":
      return <Landmark size={size} color={color} />;
    case "nss":
      return <ShieldCheck size={size} color={color} />;
    case "acta_nacimiento":
      return <FileBadge2 size={size} color={color} />;
    case "comprobante_domicilio":
      return <Home size={size} color={color} />;
    case "dc3":
      return <Award size={size} color={color} />;
    case "constancia_trabajos":
      return <Briefcase size={size} color={color} />;
    case "credenciales":
      return <FileSpreadsheet size={size} color={color} />;
    case "ingles":
      return <Languages size={size} color={color} />;
    default:
      return <FileText size={size} color={color} />;
  }
}

interface CandidateDocumentRowProps {
  tipo: string;
  title: string;
  subtitle: string;
  /**
   * - "available": uploaded and authorized — full color badge, pressable row, Eye icon on the right
   * - "locked": uploaded but requires authorization — slightly dimmed badge, Lock icon
   * - "missing": not uploaded yet — softer badge & muted text, Lock icon
   */
  state: "available" | "locked" | "missing";
  showDivider?: boolean;
  onPress?: () => void;
}

export function CandidateDocumentRow({
  tipo,
  title,
  subtitle,
  state,
  showDivider = false,
  onPress,
}: CandidateDocumentRowProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();

  const iconColor = getDocumentColor(tipo);
  const canOpen = state === "available" && Boolean(onPress);

  const pressedBg = isDark
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(23, 18, 14, 0.04)";
  const dividerColor = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(60, 60, 67, 0.12)";

  const badgeOpacity =
    state === "available" ? 1 : state === "locked" ? 0.72 : 0.42;

  const titleColor =
    state === "missing" ? theme.textSecondary : theme.text;

  const subtitleColor =
    state === "available"
      ? "#34C759"
      : state === "locked"
        ? theme.textSecondary
        : theme.textMuted;

  const handlePress = () => {
    if (!canOpen || !onPress) return;
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const inner = (
    <View style={styles.rowInner}>
      <View
        style={[
          styles.iconBadge,
          { backgroundColor: iconColor, opacity: badgeOpacity },
        ]}
      >
        {getDocumentIcon(tipo, 18, "#FFFFFF")}
      </View>

      <View style={styles.textBlock}>
        <Text
          numberOfLines={1}
          style={[styles.rowTitle, { color: titleColor }]}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.rowSubtitle, { color: subtitleColor }]}
        >
          {subtitle}
        </Text>
      </View>

      <View style={styles.rightAccessory}>
        {canOpen ? (
          <Eye size={19} color={theme.primary} />
        ) : (
          <Lock size={16} color={theme.textMuted} />
        )}
      </View>
    </View>
  );

  return (
    <View>
      {canOpen ? (
        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={`Abrir ${title}`}
          style={({ pressed }) => [
            styles.rowPressable,
            pressed && { backgroundColor: pressedBg },
          ]}
        >
          {inner}
        </Pressable>
      ) : (
        <View style={styles.rowPressable}>{inner}</View>
      )}

      {showDivider ? (
        <View
          style={[
            styles.divider,
            { backgroundColor: dividerColor },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rowPressable: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 30,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: "500",
    letterSpacing: -0.2,
  },
  rowSubtitle: {
    fontSize: 12.5,
    fontWeight: "500",
  },
  rightAccessory: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
});
