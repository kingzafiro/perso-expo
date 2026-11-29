import { DomWebView } from "@expo/dom-webview";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import {
  FileText,
  Image as ImageIcon,
  RefreshCw,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Spinner } from "@/components/ui/Spinner";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

export interface PreviewDocumentItem {
  title: string;
  url: string;
  format?: "pdf" | "image";
}

interface DocumentViewerCardProps {
  document: PreviewDocumentItem | null;
  onClose: () => void;
  /** Envuelve la tarjeta en un Modal transparente (útil fuera de otros pageSheet modals) */
  useModal?: boolean;
}

function inferFormat(doc: PreviewDocumentItem): "pdf" | "image" {
  if (doc.format === "pdf" || doc.format === "image") {
    return doc.format;
  }
  const cleanUrl = doc.url.split("?")[0]?.toLowerCase() ?? "";
  if (cleanUrl.endsWith(".pdf")) return "pdf";
  return "image";
}

export function DocumentViewerCard({
  document,
  onClose,
  useModal = false,
}: DocumentViewerCardProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!document) return;
    setLoading(true);
    setHasError(false);
    setReloadKey(0);
  }, [document]);

  // Para PDFs en DomWebView (no expone onLoadEnd), quitamos el spinner inicial suavemente
  useEffect(() => {
    if (!document) return;
    if (inferFormat(document) !== "pdf") return;
    const timer = setTimeout(() => {
      setLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [document, reloadKey]);

  if (!document) return null;

  const format = inferFormat(document);
  const cardBg = isDark ? "#1C1C1E" : "#FFFFFF";
  const stageBg = isDark ? "#0F0F10" : "#F2F2F7";
  const hairline = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(60, 60, 67, 0.14)";
  const subtleFill = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(118, 118, 128, 0.12)";

  const cardWidth = Math.min(screenWidth - 24, 560);
  const cardHeight = Math.min(
    screenHeight - Math.max(insets.top + insets.bottom + 48, 84),
    760,
  );

  const handleClose = () => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    onClose();
  };

  const handleReload = () => {
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setLoading(true);
    setHasError(false);
    setReloadKey((prev) => prev + 1);
  };

  // En Android, Google Viewer solo si falla nativamente; en iOS y Web WKWebView/iframe abren PDF firmado directo sin terceros
  const pdfUri =
    Platform.OS === "android"
      ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(document.url)}`
      : document.url;

  const content = (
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
        accessibilityLabel="Cerrar visor de documento"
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
        {/* Cabecera del card estilo iOS */}
        <View style={[styles.header, { borderBottomColor: hairline }]}>
          <View
            style={[
              styles.headerIcon,
              { backgroundColor: theme.primarySoft },
            ]}
          >
            {format === "pdf" ? (
              <FileText size={16} color={theme.primary} />
            ) : (
              <ImageIcon size={16} color={theme.primary} />
            )}
          </View>

          <View style={styles.headerTextCol}>
            <Text
              style={[styles.title, { color: theme.text }]}
              numberOfLines={1}
            >
              {document.title}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {format === "pdf" ? "Documento PDF" : "Imagen · Pellizca para acercar"}
            </Text>
          </View>

          <Pressable
            onPress={handleReload}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: subtleFill },
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Recargar archivo"
          >
            <RefreshCw size={15} color={theme.text} />
          </Pressable>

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

        {/* Área de visualización dentro del card */}
        <View style={[styles.stage, { backgroundColor: stageBg }]}>
          {format === "image" ? (
            hasError ? (
              <View style={styles.centerState}>
                <Text
                  style={[styles.errorText, { color: theme.textSecondary }]}
                >
                  No se pudo cargar la imagen.
                </Text>
                <Pressable
                  onPress={handleReload}
                  style={[
                    styles.retryBtn,
                    { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Text
                    style={[styles.retryBtnText, { color: theme.primary }]}
                  >
                    Reintentar
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                key={`img-${reloadKey}`}
                style={styles.flexOne}
                contentContainerStyle={styles.imageScrollContent}
                maximumZoomScale={4}
                minimumZoomScale={1}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                centerContent
              >
                <Image
                  source={{ uri: document.url }}
                  style={{
                    width: cardWidth - 16,
                    height: cardHeight - 86,
                  }}
                  contentFit="contain"
                  transition={180}
                  onLoadEnd={() => setLoading(false)}
                  onError={() => {
                    setLoading(false);
                    setHasError(true);
                  }}
                />
              </ScrollView>
            )
          ) : (
            <DomWebView
              key={`pdf-${reloadKey}`}
              source={{ uri: pdfUri }}
              containerStyle={styles.flexOne}
              style={[styles.webView, { backgroundColor: stageBg }]}
              scrollEnabled
              bounces
              showsVerticalScrollIndicator
              automaticallyAdjustContentInsets={false}
              contentInsetAdjustmentBehavior="never"
            />
          )}

          {loading ? (
            <View
              pointerEvents="none"
              style={[styles.loadingOverlay, { backgroundColor: stageBg }]}
            >
              <Spinner size={26} strokeWidth={2.6} color={theme.primary} />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );

  if (useModal) {
    return (
      <Modal
        visible
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        {content}
      </Modal>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 80,
    backgroundColor: "rgba(0, 0, 0, 0.58)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  card: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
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
    fontSize: 15.5,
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
  stage: {
    flex: 1,
    position: "relative",
  },
  flexOne: {
    flex: 1,
  },
  imageScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  webView: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.65,
  },
});
