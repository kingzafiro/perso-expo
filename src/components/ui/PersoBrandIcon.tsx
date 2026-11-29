import { Image } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { G, Path } from "react-native-svg";

// Exact Good Times letter vectors measured from the official Perso logo (height = 500)
const PERSO_P_PATH =
  "M 0 0 L 490 0 A 150 150 0 0 1 490 300 L 214 300 Q 180 300 180 334 L 180 500 L 0 500 L 0 200 L 395 200 A 40 40 0 0 0 395 120 L 0 120 Z";
const PERSO_E_PATH =
  "M 600 0 L 250 0 A 250 250 0 0 0 250 500 L 600 500 L 600 385 L 270 385 A 95 82 0 0 1 190 305 L 460 305 L 460 195 L 190 195 A 95 82 0 0 1 270 115 L 600 115 Z";
const PERSO_R_PATH =
  "M 0 0 L 495 0 A 145 145 0 0 1 638 145 C 638 195 612 228 584 246 C 618 266 640 302 640 355 L 640 500 L 440 500 L 440 340 Q 440 300 400 300 L 228 300 Q 190 300 190 338 L 190 500 L 0 500 L 0 200 L 395 200 A 40 40 0 0 0 395 120 L 0 120 Z";
const PERSO_S_PATH =
  "M 640 0 L 150 0 A 150 150 0 0 0 150 300 L 420 300 A 42 42 0 0 1 420 385 L 0 385 L 0 500 L 490 500 A 152 152 0 0 0 490 196 L 220 196 A 40 40 0 0 1 220 115 L 640 115 Z";
const PERSO_O_PATH =
  "M 250 0 L 470 0 A 250 250 0 0 1 470 500 L 250 500 A 250 250 0 0 1 250 0 Z M 325 115 L 395 115 A 135 135 0 0 1 395 385 L 325 385 A 135 135 0 0 1 325 115 Z";

interface PersoMarkProps {
  width?: number;
  color?: string;
}

/** Símbolo vectorial puro de la P de Perso */
export function PersoMark({ width = 24, color = "#F06808" }: PersoMarkProps) {
  const height = (width * 500) / 640;
  return (
    <Svg width={width} height={height} viewBox="0 0 640 500">
      <Path d={PERSO_P_PATH} fill={color} />
    </Svg>
  );
}

interface PersoWordmarkProps {
  width?: number;
  color?: string;
}

/** Wordmark vectorial oficial completo "PERSO" en Good Times */
export function PersoWordmark({
  width = 112,
  color = "#F06808",
}: PersoWordmarkProps) {
  const height = (width * 500) / 3500;
  return (
    <Svg width={width} height={height} viewBox="0 0 3500 500">
      <G fill={color}>
        <Path d={PERSO_P_PATH} />
        <Path d={PERSO_E_PATH} transform="translate(700, 0)" />
        <Path d={PERSO_R_PATH} transform="translate(1360, 0)" />
        <Path d={PERSO_S_PATH} transform="translate(2060, 0)" />
        <Path
          d={PERSO_O_PATH}
          fillRule="evenodd"
          transform="translate(2780, 0)"
        />
      </G>
    </Svg>
  );
}

interface PersoAppIconProps {
  size?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Ícono oficial de la app Perso (acabado Liquid Glass naranja) */
export function PersoAppIcon({
  size = 42,
  borderRadius,
  style,
}: PersoAppIconProps) {
  const radius = borderRadius ?? Math.round(size * 0.28);
  return (
    <View
      style={[
        styles.iconShadow,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
        style,
      ]}
    >
      <Image
        source={require("@assets/images/icon.png")}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
        }}
        contentFit="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  iconShadow: {
    backgroundColor: "#F06808",
    shadowColor: "#F06808",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
});
