import { Image, type ImageSource } from "expo-image";
import { StyleSheet, View } from "react-native";

import type { PersoAppIconId } from "@/stores/preferences.store";

export interface PersoAppIconOption {
  id: PersoAppIconId;
  label: string;
  source: ImageSource | number;
  bgColor: string;
  borderColor?: string;
}

export const PERSO_APP_ICONS: PersoAppIconOption[] = [
  {
    id: "default",
    label: "Original",
    source: require("@assets/icons/icon-default.png"),
    bgColor: "#F06808",
  },
  {
    id: "obsidian",
    label: "Negro",
    source: require("@assets/icons/icon-obsidian.png"),
    bgColor: "#09090B",
    borderColor: "rgba(255, 154, 68, 0.28)",
  },
  {
    id: "christmas",
    label: "Navidad",
    source: require("@assets/icons/icon-christmas.png"),
    bgColor: "#8C0B19",
    borderColor: "rgba(255, 228, 163, 0.35)",
  },
  {
    id: "pearl",
    label: "Perla",
    source: require("@assets/icons/icon-pearl.png"),
    bgColor: "#F4F1EE",
    borderColor: "rgba(23, 18, 14, 0.12)",
  },
  {
    id: "midnight",
    label: "Medianoche",
    source: require("@assets/icons/icon-midnight.png"),
    bgColor: "#0E142D",
    borderColor: "rgba(153, 204, 255, 0.25)",
  },
  {
    id: "gold",
    label: "Oro",
    source: require("@assets/icons/icon-gold.png"),
    bgColor: "#C88D1E",
  },
  {
    id: "emerald",
    label: "Esmeralda",
    source: require("@assets/icons/icon-emerald.png"),
    bgColor: "#0E8A52",
  },
  {
    id: "amethyst",
    label: "Amatista",
    source: require("@assets/icons/icon-amethyst.png"),
    bgColor: "#5B21B6",
  },
  {
    id: "titanium",
    label: "Titanio",
    source: require("@assets/icons/icon-titanium.png"),
    bgColor: "#3A3A3E",
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
];

interface PersoAppIconPreviewProps {
  option: PersoAppIconOption;
  size?: number;
}

export function PersoAppIconPreview({
  option,
  size = 76,
}: PersoAppIconPreviewProps) {
  const radius = Math.round(size * 0.24);

  return (
    <View
      style={[
        styles.shadowBox,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: option.bgColor,
        },
      ]}
    >
      <View
        style={[
          styles.tile,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: option.borderColor ?? "rgba(255, 255, 255, 0.14)",
          },
        ]}
      >
        <Image
          source={option.source}
          style={{
            width: size,
            height: size,
            borderRadius: radius,
          }}
          contentFit="cover"
          transition={150}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowBox: {
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  tile: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
