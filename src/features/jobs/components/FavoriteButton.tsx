import { Bookmark } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

import { useTheme } from "@/hooks/use-theme";

interface FavoriteButtonProps {
  isFavorite: boolean;
  onPress: () => void;
  size?: number;
  variant?: "card" | "header";
}

export function FavoriteButton({
  isFavorite,
  onPress,
  size = 16,
  variant = "card",
}: FavoriteButtonProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    scale.value = withSequence(
      withSpring(isFavorite ? 1.22 : 0.86, { damping: 12, stiffness: 320 }),
      withSpring(1, { damping: 14, stiffness: 260 }),
    );
  }, [isFavorite, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isHeader = variant === "header";

  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        styles.btn,
        isHeader ? styles.headerBtn : styles.cardBtn,
        {
          backgroundColor: isFavorite
            ? theme.primarySoft
            : theme.inputBackground,
        },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: isFavorite }}
      accessibilityLabel={
        isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"
      }
    >
      <Animated.View style={iconStyle}>
        <Bookmark
          size={size}
          color={isFavorite ? theme.primary : theme.textSecondary}
          fill={isFavorite ? theme.primary : "transparent"}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: "center",
    justifyContent: "center",
  },

  cardBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
  },

  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },

  pressed: {
    opacity: 0.78,
  },
});
