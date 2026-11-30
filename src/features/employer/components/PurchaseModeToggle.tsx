import * as Haptics from "expo-haptics";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

import type { PurchaseMode } from "../types/employer.types";

interface PurchaseModeToggleProps {
  value: PurchaseMode;
  onChange: (mode: PurchaseMode) => void;
  trialDays?: number;
}

export function PurchaseModeToggle({
  value,
  onChange,
  trialDays = 14,
}: PurchaseModeToggleProps) {
  const theme = useTheme();

  const select = (next: PurchaseMode) => {
    if (next === value) return;
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    onChange(next);
  };

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: theme.inputBackground,
          borderColor: theme.inputBorder,
        },
      ]}
    >
      <Pressable
        onPress={() => select("trial")}
        style={[
          styles.option,
          value === "trial" && { backgroundColor: theme.background },
        ]}
      >
        <Text
          style={[
            styles.optionText,
            { color: value === "trial" ? theme.text : theme.textSecondary },
          ]}
        >
          {trialDays} días gratis
        </Text>
      </Pressable>

      <Pressable
        onPress={() => select("direct")}
        style={[
          styles.option,
          value === "direct" && { backgroundColor: theme.background },
        ]}
      >
        <Text
          style={[
            styles.optionText,
            { color: value === "direct" ? theme.text : theme.textSecondary },
          ]}
        >
          Comprar ahora
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },

  option: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  optionText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
});
