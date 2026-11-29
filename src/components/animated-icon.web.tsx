import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { PersoMark } from "@/components/ui/PersoBrandIcon";
import { useColorScheme } from "@/hooks/use-color-scheme";

export interface AnimatedSplashOverlayProps {
  ready?: boolean;
  onFinished?: () => void;
}

export function AnimatedSplashOverlay({
  ready,
  onFinished,
}: AnimatedSplashOverlayProps) {
  useEffect(() => {
    if (ready) {
      onFinished?.();
    }
  }, [ready, onFinished]);
  return null;
}

export function AnimatedIcon() {
  const isDark = useColorScheme() === "dark";
  return (
    <View style={styles.iconContainer}>
      <PersoMark width={92} color={isDark ? "#FFFFFF" : "#F06808"} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 128,
    height: 128,
  },
});
