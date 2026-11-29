import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { useColorScheme } from "@/hooks/use-color-scheme";

// Exact Good Times 'P' (640 x 500)
const LOGO_NATIVE_W = 640;
const LOGO_NATIVE_H = 500;
const LOGO_DISPLAY_W = 92;
const P_NATIVE_PATH =
  "M 0 0 L 490 0 A 150 150 0 0 1 490 300 L 214 300 Q 180 300 180 334 L 180 500 L 0 500 L 0 200 L 395 200 A 40 40 0 0 0 395 120 L 0 120 Z";

// 4x supersampled 640x640 cutout SVG starting at baseScale = 0.25:
// P displays at exact 92 x 71.875 pt at rest (matching native LaunchScreen)
// and stays razor-sharp while physically stretching all the way off-screen.
const BASE_SCALE = 0.25;
const SVG_SIZE = 640;
const LOGO_DRAW_W = LOGO_DISPLAY_W / BASE_SCALE; // 368
const LOGO_DRAW_H = (LOGO_DRAW_W * LOGO_NATIVE_H) / LOGO_NATIVE_W; // 287.5
const CURTAIN_SIZE = 6400;
const CURTAIN_OVERLAP = 4;
const ENTRY_START_SCALE = 0.84;
const ENTRY_PEAK_SCALE = 1.14;
const IMPULSE_DIP_SCALE = 0.78;

// Half-height of the solid middle bar of the P in display points at 1x:
// 50 native units * (92 / 640) = 7.1875 pt
const MIN_APERTURE_HALF_PT = 50 * (LOGO_DISPLAY_W / LOGO_NATIVE_W);

export interface AnimatedSplashOverlayProps {
  ready?: boolean;
  onFinished?: () => void;
}

function buildSupersampledPaths() {
  const s = LOGO_DRAW_W / LOGO_NATIVE_W;
  const ox = SVG_SIZE / 2 - LOGO_DRAW_W / 2; // 136
  const oy = SVG_SIZE / 2 - LOGO_DRAW_H / 2; // 176.25

  const px = (v: number) => (ox + v * s).toFixed(2);
  const py = (v: number) => (oy + v * s).toFixed(2);
  const rOuter = (150 * s).toFixed(2);
  const rInner = (40 * s).toFixed(2);

  const pSubpath = `M ${px(0)} ${py(0)} L ${px(490)} ${py(0)} A ${rOuter} ${rOuter} 0 0 1 ${px(490)} ${py(300)} L ${px(214)} ${py(300)} Q ${px(180)} ${py(300)} ${px(180)} ${py(334)} L ${px(180)} ${py(500)} L ${px(0)} ${py(500)} L ${px(0)} ${py(200)} L ${px(395)} ${py(200)} A ${rInner} ${rInner} 0 0 0 ${px(395)} ${py(120)} L ${px(0)} ${py(120)} Z`;
  const maskPath = `M 0 0 H ${SVG_SIZE} V ${SVG_SIZE} H 0 Z ${pSubpath}`;

  return { pSubpath, maskPath };
}

export function AnimatedSplashOverlay({
  ready = true,
  onFinished,
}: AnimatedSplashOverlayProps) {
  const isDark = useColorScheme() === "dark";
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const [visible, setVisible] = useState(true);
  const [nativeHidden, setNativeHidden] = useState(false);
  const [exiting, setExiting] = useState(false);
  const startedExitRef = useRef(false);
  const finishedRef = useRef(false);

  const { pSubpath, maskPath } = useMemo(() => buildSupersampledPaths(), []);

  // Compute exact visual scale needed so the P's inner edges physically fly
  // 100% past the top and bottom bezels of this device — NO fake background fadeout!
  const zoomRatio = useMemo(() => {
    const halfMaxSide = Math.max(screenWidth, screenHeight, 844) / 2;
    const neededVisualScale = ((halfMaxSide + 64) / MIN_APERTURE_HALF_PT) * 1.15;
    // Divided by IMPULSE_DIP_SCALE (0.78) so at p = 1.0 total visual scale >= neededVisualScale
    return Math.max(108, Math.ceil(neededVisualScale / IMPULSE_DIP_SCALE));
  }, [screenWidth, screenHeight]);

  // Sequence: starts slightly small (0.84) -> swells (1.14) -> compresses (0.78) -> launches open!
  const dipScale = useSharedValue(ENTRY_START_SCALE);
  const zoomProgress = useSharedValue(0); // 0 -> 1 physical exponential fly-through
  const idleGlowOpacity = useSharedValue(0);
  const idleGlowScale = useSharedValue(0.86);

  const finishSplash = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setVisible(false);
    onFinished?.();
  }, [onFinished]);

  const handleContainerLayout = useCallback(() => {
    if (nativeHidden) return;
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        setNativeHidden(true);
      });
  }, [nativeHidden]);

  // Step 1 on entry: P starts slightly small (0.84) and swells smoothly up (1.14) with warm aura
  useEffect(() => {
    if (!nativeHidden || startedExitRef.current) return;

    dipScale.value = withTiming(ENTRY_PEAK_SCALE, {
      duration: 190,
      easing: Easing.out(Easing.cubic),
    });

    idleGlowOpacity.value = withTiming(isDark ? 0.9 : 0.52, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
    idleGlowScale.value = withSequence(
      withTiming(1.16, { duration: 190, easing: Easing.out(Easing.cubic) }),
      withRepeat(
        withSequence(
          withTiming(1.04, { duration: 850, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.16, { duration: 850, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [nativeHidden, isDark, dipScale, idleGlowOpacity, idleGlowScale]);

  // Step 2 & 3 once ready: compress smaller (0.78) to build impulse, then immediately
  // launch into the exponential portal zoom on the UI thread (zero JS bridge gap!)
  useEffect(() => {
    if (!nativeHidden || !ready || startedExitRef.current) return;
    startedExitRef.current = true;

    let raf1 = 0;
    let raf2 = 0;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    const launchExit = () => {
      setExiting(true);
      cancelAnimation(idleGlowScale);

      // Compress aura with the P as it coils back
      idleGlowScale.value = withTiming(0.85, {
        duration: 145,
        easing: Easing.inOut(Easing.cubic),
      });

      // Compress P (1.14 -> 0.78) then chain straight into the exponential launch (0 -> 1)
      dipScale.value = withTiming(
        IMPULSE_DIP_SCALE,
        {
          duration: 145,
          easing: Easing.inOut(Easing.cubic),
        },
        (dipFinished) => {
          "worklet";
          if (!dipFinished) return;
          zoomProgress.value = withTiming(
            1,
            {
              duration: 540,
              easing: Easing.bezier(0.45, 0.0, 0.2, 1.0),
            },
            (zoomFinished) => {
              "worklet";
              if (zoomFinished) {
                scheduleOnRN(finishSplash);
              }
            },
          );
        },
      );

      safetyTimer = setTimeout(() => {
        finishSplash();
      }, 1150);
    };

    // Let the initial swell (190ms) and underlying <Stack> paint finish cleanly first
    settleTimer = setTimeout(() => {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(launchExit);
      });
    }, 210);

    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [
    nativeHidden,
    ready,
    dipScale,
    zoomProgress,
    idleGlowScale,
    finishSplash,
  ]);

  // Background mask stays 100% opaque (opacity: 1) and physically stretches off-screen with the P!
  const portalStyle = useAnimatedStyle(() => {
    const expZoom = Math.pow(zoomRatio, zoomProgress.value);
    const scale = BASE_SCALE * dipScale.value * expZoom;
    return {
      transform: [{ scale }],
    };
  });

  // Solid P glyph dissolves quickly into a crisp transparent window right as zoom begins
  // so you see the real app inside the P while the solid black/light background stretches out.
  const glyphStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      zoomProgress.value,
      [0, 0.02, 0.24, 1],
      [1, 1, 0, 0],
    );
    return { opacity };
  });

  // Warm aura clears out right as the P opens into the transparent portal
  const glowStyle = useAnimatedStyle(() => {
    const exitFade = interpolate(
      zoomProgress.value,
      [0, 0.2, 1],
      [1, 0, 0],
    );
    const exitExpand = interpolate(zoomProgress.value, [0, 0.25], [1, 1.65]);

    return {
      opacity: idleGlowOpacity.value * exitFade,
      transform: [{ scale: idleGlowScale.value * exitExpand }],
    };
  });

  if (!visible) return null;

  const bgColor = isDark ? "#000000" : "#F5F2EF";
  const logoColor = isDark ? "#FFFFFF" : "#F06808";

  return (
    <View
      onLayout={handleContainerLayout}
      pointerEvents={exiting ? "none" : "auto"}
      style={styles.overlay}
    >
      {/* Unified 640x640 supersampled cutout + 4 solid curtains — stays 100% opaque while stretching */}
      <Animated.View style={[styles.portalCore, portalStyle]}>
        {/* 4 pure solid native curtains glued seamlessly to the cutout edges */}
        <View style={[styles.curtainTop, { backgroundColor: bgColor }]} />
        <View style={[styles.curtainBottom, { backgroundColor: bgColor }]} />
        <View style={[styles.curtainLeft, { backgroundColor: bgColor }]} />
        <View style={[styles.curtainRight, { backgroundColor: bgColor }]} />

        {/* Layer 1: Solid backdrop with the P punched out (100% opaque outside P, 100% clear inside P) */}
        <Svg
          width={SVG_SIZE}
          height={SVG_SIZE}
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          style={StyleSheet.absoluteFill}
        >
          <Path d={maskPath} fill={bgColor} fillRule="evenodd" />
        </Svg>

        {/* Layer 2: Soft warm Perso aura behind the solid P before portal opens */}
        <Animated.View
          pointerEvents="none"
          style={[styles.glowWrap, glowStyle]}
        >
          <Svg width={820} height={820} viewBox="0 0 820 820">
            <Defs>
              <RadialGradient id="persoAuraCore" cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor="#FF8C2E"
                  stopOpacity={isDark ? "0.78" : "0.38"}
                />
                <Stop
                  offset="48%"
                  stopColor="#F06808"
                  stopOpacity={isDark ? "0.40" : "0.15"}
                />
                <Stop offset="100%" stopColor="#F06808" stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="persoAuraAccent" cx="38%" cy="38%" r="48%">
                <Stop
                  offset="0%"
                  stopColor={isDark ? "#E84B8A" : "#FFB347"}
                  stopOpacity={isDark ? "0.42" : "0.28"}
                />
                <Stop
                  offset="100%"
                  stopColor={isDark ? "#E84B8A" : "#FFB347"}
                  stopOpacity="0"
                />
              </RadialGradient>
            </Defs>
            <Circle cx="410" cy="410" r="390" fill="url(#persoAuraCore)" />
            <Circle cx="365" cy="365" r="325" fill="url(#persoAuraAccent)" />
          </Svg>
        </Animated.View>

        {/* Layer 3: Solid P glyph that turns into the transparent portal window */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, glyphStyle]}
        >
          <Svg
            width={SVG_SIZE}
            height={SVG_SIZE}
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          >
            <Path d={pSubpath} fill={logoColor} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

export function AnimatedIcon() {
  const isDark = useColorScheme() === "dark";
  return (
    <View style={styles.iconContainer}>
      <Svg
        width={92}
        height={72}
        viewBox={`0 0 ${LOGO_NATIVE_W} ${LOGO_NATIVE_H}`}
      >
        <Path d={P_NATIVE_PATH} fill={isDark ? "#FFFFFF" : "#F06808"} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    zIndex: 9999,
    elevation: 9999,
  },
  portalCore: {
    width: SVG_SIZE,
    height: SVG_SIZE,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  curtainTop: {
    position: "absolute",
    left: -CURTAIN_SIZE,
    right: -CURTAIN_SIZE,
    bottom: SVG_SIZE - CURTAIN_OVERLAP,
    height: CURTAIN_SIZE,
  },
  curtainBottom: {
    position: "absolute",
    left: -CURTAIN_SIZE,
    right: -CURTAIN_SIZE,
    top: SVG_SIZE - CURTAIN_OVERLAP,
    height: CURTAIN_SIZE,
  },
  curtainLeft: {
    position: "absolute",
    top: -CURTAIN_OVERLAP,
    bottom: -CURTAIN_OVERLAP,
    right: SVG_SIZE - CURTAIN_OVERLAP,
    width: CURTAIN_SIZE,
  },
  curtainRight: {
    position: "absolute",
    top: -CURTAIN_OVERLAP,
    bottom: -CURTAIN_OVERLAP,
    left: SVG_SIZE - CURTAIN_OVERLAP,
    width: CURTAIN_SIZE,
  },
  glowWrap: {
    position: "absolute",
    width: 820,
    height: 820,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    width: 128,
    height: 128,
    alignItems: "center",
    justifyContent: "center",
  },
});
