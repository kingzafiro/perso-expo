import { DomWebView } from "@expo/dom-webview";
import { AxiosError } from "axios";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { Spinner } from "@/components/ui/Spinner";
import {
  DocumentViewerCard,
  type PreviewDocumentItem,
} from "@/components/ui/DocumentViewerCard";
import type { ApiErrorResponse } from "@/features/auth/types/auth.types";
import {
  DOCUMENT_META,
  type DocumentItemStatus,
  type DocumentType,
} from "@/features/documents/types/documents.types";
import { ProfileEditSheet } from "@/features/profile/components/ProfileEditSheet";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";

interface DocumentActionSheetProps {
  tipo: DocumentType | null;
  status?: DocumentItemStatus | null;
  uploading: boolean;
  deleting: boolean;
  error: unknown;
  onClose: () => void;
  onUpload: (
    tipo: DocumentType,
    file: { uri: string; name: string; mimeType: string },
  ) => void;
  onDelete: (tipo: DocumentType) => void;
}

function extractErrorMessage(error: unknown, fallback: string) {
  const axiosError = error as AxiosError<ApiErrorResponse> | null;
  return axiosError?.response?.data?.mensaje ?? fallback;
}

export function DocumentActionSheet({
  tipo,
  status,
  uploading,
  deleting,
  error,
  onClose,
  onUpload,
  onDelete,
}: DocumentActionSheetProps) {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentItem | null>(null);
  const pendingScanTipoRef = useRef<DocumentType | null>(null);

  const meta = tipo ? DOCUMENT_META[tipo] : null;
  const isUploaded = Boolean(status?.subido);
  const cvPdfPreviewUri =
    tipo === "cv" && status?.url
      ? Platform.OS === "android"
        ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(status.url)}`
        : status.url
      : null;

  const handleClose = () => {
    setLocalError(null);
    setPreviewDoc(null);
    pendingScanTipoRef.current = null;
    onClose();
  };

  const handleOpenCameraScreen = () => {
    if (!tipo) return;
    setLocalError(null);
    pendingScanTipoRef.current = tipo;
    onClose();
  };

  const handleSheetDismiss = () => {
    const scanTipo = pendingScanTipoRef.current;
    if (scanTipo) {
      pendingScanTipoRef.current = null;
      router.push({
        pathname: "/(app)/tu/escanear",
        params: { tipo: scanTipo },
      });
    }
  };

  const handlePickPdf = async () => {
    if (!tipo || uploading) return;
    setLocalError(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      if (asset.size && asset.size > 8 * 1024 * 1024) {
        setLocalError("El PDF supera 8 MB. Elige una versión más ligera.");
        return;
      }

      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      onUpload(tipo, {
        uri: asset.uri,
        name: asset.name || `${tipo}.pdf`,
        mimeType: asset.mimeType || "application/pdf",
      });
    } catch {
      setLocalError("No se pudo abrir el selector de archivos.");
    }
  };

  const handlePickGalleryImage = async () => {
    if (!tipo || !meta || uploading) return;
    setLocalError(null);

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setLocalError(
          "Activa el permiso de fotos en Ajustes para seleccionar una imagen.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: meta.frameMode === "passport" ? [14, 10] : [16, 10],
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const ctx = ImageManipulator.manipulate(asset.uri);
      ctx.resize({ width: 1400 });
      const rendered = await ctx.renderAsync();
      const saved = await rendered.saveAsync({
        compress: 0.78,
        format: SaveFormat.JPEG,
      });

      onUpload(tipo, {
        uri: saved.uri,
        name: `${tipo}-${Date.now()}.jpg`,
        mimeType: "image/jpeg",
      });
    } catch {
      setLocalError("No se pudo procesar la imagen seleccionada.");
    }
  };

  const handleOpenPreview = () => {
    if (!status?.url || !meta) return;
    if (Platform.OS !== "web") {
      void Haptics.selectionAsync();
    }
    setPreviewDoc({
      url: status.url,
      title: meta.titulo,
      format: meta.formato,
    });
  };

  const confirmDelete = () => {
    if (!tipo || !meta) return;

    if (Platform.OS === "web") {
      onDelete(tipo);
      return;
    }

    Alert.alert(
      `Eliminar ${meta.titulo}`,
      "Se eliminará el archivo guardado en tu expediente. Podrás volver a subirlo cuando quieras.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => onDelete(tipo),
        },
      ],
    );
  };

  const errorMessage =
    localError ||
    (error
      ? extractErrorMessage(error, "No se pudo procesar el documento.")
      : null);

  const menuCardBg = isDark
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(255, 255, 255, 0.85)";
  const menuCardBorder = isDark
    ? "rgba(255, 255, 255, 0.10)"
    : "rgba(23, 18, 14, 0.08)";
  const menuPressedBg = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(23, 18, 14, 0.045)";
  const menuDivider = isDark
    ? "rgba(255, 255, 255, 0.09)"
    : "rgba(60, 60, 67, 0.12)";
  const destructiveColor = isDark ? "#FF453A" : "#FF3B30";
  const destructiveIconBg = isDark
    ? "rgba(255, 69, 58, 0.16)"
    : "rgba(255, 59, 48, 0.11)";
  const galleryIconColor = "#0A84FF";
  const galleryIconBg = isDark
    ? "rgba(10, 132, 255, 0.18)"
    : "rgba(10, 132, 255, 0.11)";

  const triggerLightHaptic = () => {
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <ProfileEditSheet
      visible={tipo !== null}
      title={meta?.titulo ?? ""}
      subtitle={meta?.descripcion}
      onClose={handleClose}
      onDismiss={handleSheetDismiss}
      overlay={
        <DocumentViewerCard
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      }
    >
      {meta && (
        <View style={styles.content}>
          {/* Badges de estado y validación */}
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isUploaded
                    ? theme.successSoft
                    : theme.primarySoft,
                },
              ]}
            >
              <CheckCircle2
                size={14}
                color={isUploaded ? theme.success : theme.primary}
              />
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: isUploaded ? theme.success : theme.primary },
                ]}
              >
                {isUploaded ? "Archivo guardado" : "Pendiente"}
              </Text>
            </View>

            <View
              style={[
                styles.formatBadge,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.inputBorder,
                },
              ]}
            >
              <Text
                style={[styles.formatBadgeText, { color: theme.textSecondary }]}
              >
                {meta.formato === "pdf" ? "Formato PDF" : "Fotografía"}
              </Text>
            </View>

            {meta.oficial && (
              <View
                style={[
                  styles.formatBadge,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.inputBorder,
                  },
                ]}
              >
                <ShieldCheck size={13} color={theme.primary} />
                <Text
                  style={[
                    styles.formatBadgeText,
                    { color: theme.textSecondary },
                  ]}
                >
                  Oficial
                </Text>
              </View>
            )}
          </View>

          {/* Vista previa si ya existe archivo */}
          {isUploaded && status?.url && (
            <Pressable
              onPress={handleOpenPreview}
              style={({ pressed }) => [
                styles.previewCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.inputBorder,
                },
                pressed && styles.pressed,
              ]}
            >
              {meta.formato === "image" ? (
                <View style={styles.imagePreviewWrap}>
                  <Image
                    source={{ uri: status.url }}
                    style={styles.imagePreview}
                    contentFit="cover"
                    transition={220}
                  />
                </View>
              ) : cvPdfPreviewUri ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.pdfPreviewWrap,
                    { borderColor: theme.inputBorder },
                  ]}
                >
                  <DomWebView
                    source={{ uri: cvPdfPreviewUri }}
                    containerStyle={styles.pdfPreviewWebContainer}
                    style={styles.pdfPreviewWeb}
                    scrollEnabled={false}
                    bounces={false}
                    showsVerticalScrollIndicator={false}
                    showsHorizontalScrollIndicator={false}
                    automaticallyAdjustContentInsets={false}
                    contentInsetAdjustmentBehavior="never"
                  />
                </View>
              ) : (
                <View
                  style={[
                    styles.pdfIconBox,
                    { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <FileText size={22} color={theme.primary} />
                </View>
              )}

              <View style={styles.previewFooterRow}>
                <View style={styles.flexOne}>
                  <Text
                    style={[styles.previewTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {meta.formato === "pdf"
                      ? "Documento PDF cargado"
                      : "Imagen capturada"}
                  </Text>
                  <Text
                    style={[styles.previewSub, { color: theme.textSecondary }]}
                  >
                    Toca para abrir y revisar tu archivo
                  </Text>
                </View>
                <Eye size={17} color={theme.primary} />
              </View>
            </Pressable>
          )}

          {errorMessage && (
            <View
              style={[styles.errorBox, { backgroundColor: theme.errorSoft }]}
            >
              <Text style={[styles.errorText, { color: theme.error }]}>
                {errorMessage}
              </Text>
            </View>
          )}

          {/* Menú agrupado estilo iOS para acciones del documento */}
          <View style={styles.actionsSection}>
            <Text style={[styles.actionsCaption, { color: theme.textSecondary }]}>
              OPCIONES
            </Text>

            <View
              style={[
                styles.actionMenuCard,
                {
                  backgroundColor: menuCardBg,
                  borderColor: menuCardBorder,
                },
              ]}
            >
              {meta.formato === "pdf" ? (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    void handlePickPdf();
                  }}
                  disabled={uploading || deleting}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.actionMenuRow,
                    pressed && { backgroundColor: menuPressedBg },
                    (uploading || deleting) && styles.disabledBtn,
                  ]}
                >
                  <View
                    style={[
                      styles.actionRowIcon,
                      { backgroundColor: theme.primarySoft },
                    ]}
                  >
                    <Upload size={16} color={theme.primary} />
                  </View>
                  <View style={styles.flexOne}>
                    <Text
                      style={[styles.actionRowTitle, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {isUploaded
                        ? "Reemplazar archivo PDF"
                        : "Seleccionar archivo PDF"}
                    </Text>
                    <Text
                      style={[
                        styles.actionRowSub,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      Desde Archivos o iCloud
                    </Text>
                  </View>
                  {uploading ? (
                    <Spinner size={16} strokeWidth={2.3} color={theme.primary} />
                  ) : (
                    <ChevronRight size={17} color={theme.textMuted} />
                  )}
                </Pressable>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      handleOpenCameraScreen();
                    }}
                    disabled={uploading || deleting}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.actionMenuRow,
                      pressed && { backgroundColor: menuPressedBg },
                      (uploading || deleting) && styles.disabledBtn,
                    ]}
                  >
                    <View
                      style={[
                        styles.actionRowIcon,
                        { backgroundColor: theme.primarySoft },
                      ]}
                    >
                      <Camera size={16} color={theme.primary} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text
                        style={[styles.actionRowTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {isUploaded
                          ? "Volver a escanear"
                          : "Escanear con cámara"}
                      </Text>
                      <Text
                        style={[
                          styles.actionRowSub,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        Con guía de encuadre automática
                      </Text>
                    </View>
                    {uploading ? (
                      <Spinner
                        size={16}
                        strokeWidth={2.3}
                        color={theme.primary}
                      />
                    ) : (
                      <ChevronRight size={17} color={theme.textMuted} />
                    )}
                  </Pressable>

                  <View
                    style={[
                      styles.actionRowDivider,
                      { backgroundColor: menuDivider },
                    ]}
                  />

                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      void handlePickGalleryImage();
                    }}
                    disabled={uploading || deleting}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.actionMenuRow,
                      pressed && { backgroundColor: menuPressedBg },
                      (uploading || deleting) && styles.disabledBtn,
                    ]}
                  >
                    <View
                      style={[
                        styles.actionRowIcon,
                        { backgroundColor: galleryIconBg },
                      ]}
                    >
                      <ImageIcon size={16} color={galleryIconColor} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text
                        style={[styles.actionRowTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        Elegir desde galería
                      </Text>
                      <Text
                        style={[
                          styles.actionRowSub,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        Seleccionar una foto existente
                      </Text>
                    </View>
                    <ChevronRight size={17} color={theme.textMuted} />
                  </Pressable>
                </>
              )}

              {isUploaded ? (
                <>
                  <View
                    style={[
                      styles.actionRowDivider,
                      { backgroundColor: menuDivider },
                    ]}
                  />

                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      confirmDelete();
                    }}
                    disabled={uploading || deleting}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.actionMenuRow,
                      pressed && { backgroundColor: menuPressedBg },
                      (uploading || deleting) && styles.disabledBtn,
                    ]}
                  >
                    <View
                      style={[
                        styles.actionRowIcon,
                        { backgroundColor: destructiveIconBg },
                      ]}
                    >
                      <Trash2 size={16} color={destructiveColor} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text
                        style={[
                          styles.actionRowTitle,
                          { color: destructiveColor },
                        ]}
                        numberOfLines={1}
                      >
                        {deleting ? "Eliminando..." : "Eliminar documento"}
                      </Text>
                    </View>
                    {deleting ? (
                      <Spinner
                        size={16}
                        strokeWidth={2.3}
                        color={destructiveColor}
                      />
                    ) : null}
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        </View>
      )}
    </ProfileEditSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    gap: 15,
  },

  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },

  statusBadgeText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  formatBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },

  formatBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },

  previewCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 12,
  },

  imagePreviewWrap: {
    width: "100%",
    height: 170,
    borderRadius: 12,
    overflow: "hidden",
  },

  imagePreview: {
    width: "100%",
    height: "100%",
  },

  pdfPreviewWrap: {
    width: "100%",
    height: 185,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: "#FFFFFF",
  },

  pdfPreviewWebContainer: {
    flex: 1,
  },

  pdfPreviewWeb: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  pdfIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  previewFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  flexOne: {
    flex: 1,
    gap: 2,
  },

  previewTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },

  previewSub: {
    fontSize: 12.5,
  },

  actionsSection: {
    gap: 7,
  },

  actionsCaption: {
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 0.4,
    paddingHorizontal: 6,
  },

  actionMenuCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },

  actionMenuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 54,
  },

  actionRowIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  actionRowTitle: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
  },

  actionRowSub: {
    fontSize: 12,
    fontWeight: "500",
  },

  actionRowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
  },

  errorBox: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },

  errorText: {
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },

  disabledBtn: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.74,
  },
});
