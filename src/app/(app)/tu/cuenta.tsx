import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import {
  FileText,
  FingerprintPattern,
  KeyRound,
  Mail,
  Phone,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { env } from "@/config/env";
import { forgotPassword } from "@/features/auth/api/forgot-password";
import { useBiometricToggle } from "@/features/auth/hooks/use-biometric-login";
import { deleteAccountApi } from "@/features/profile/api/profile.api";
import { useFullProfile } from "@/features/profile/hooks/use-full-profile";
import {
  SettingsGroup,
  SettingsRow,
} from "@/features/settings/components/SettingsGroup";
import { SettingsHeader } from "@/features/settings/components/SettingsHeader";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { disableBiometricLogin } from "@/lib/auth/biometrics";
import { clearSession } from "@/lib/auth/session";
import { useAuthStore } from "@/stores/auth.store";

function extractErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const serverMessage = (
      error.response?.data as { mensaje?: string } | undefined
    )?.mensaje;
    if (serverMessage) return serverMessage;
  }
  return fallback;
}

async function openExternalUrl(url: string) {
  if (!url) return;
  try {
    if (Platform.OS === "web") {
      await Linking.openURL(url);
      return;
    }
    await WebBrowser.openBrowserAsync(url);
  } catch {
    Alert.alert("No se pudo abrir el enlace", "Intenta nuevamente más tarde.");
  }
}

export default function CuentaScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const { data: fullProfile } = useFullProfile();
  const {
    status: biometricStatus,
    isToggling: togglingBiometrics,
    toggleBiometrics,
  } = useBiometricToggle();

  const [deletingAccount, setDeletingAccount] = useState(false);

  const profileUser = fullProfile?.usuario ?? user;
  const phoneValue = (profileUser?.celular ?? "").trim();
  const isPhoneVerified =
    phoneValue.replace(/\D/g, "").length >= 10 &&
    Boolean(profileUser?.celular_verificado);

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const trackFalse = isDark ? "#3A3633" : "#D6D1CC";

  const handleChangePassword = () => {
    const email = user?.email;

    if (!email) {
      Alert.alert(
        "Cambiar contraseña",
        "No encontramos un correo asociado a tu sesión actual.",
      );
      return;
    }

    Alert.alert(
      "Cambiar contraseña",
      `Enviaremos un código de seguridad a ${email} para que puedas actualizar tu contraseña.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Enviar código",
          onPress: async () => {
            try {
              await forgotPassword({ email });
              Alert.alert(
                "Código enviado",
                `Revisa tu bandeja en ${email} para continuar con el cambio de contraseña.`,
              );
            } catch {
              Alert.alert(
                "Error",
                "No fue posible enviar el código en este momento.",
              );
            }
          },
        },
      ],
    );
  };

  const executeAccountDeletion = async () => {
    if (deletingAccount) return;
    setDeletingAccount(true);

    try {
      await deleteAccountApi();
      await disableBiometricLogin().catch(() => {});
      queryClient.clear();
      await clearSession();

      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }

      Alert.alert(
        "Cuenta eliminada",
        "Tu cuenta, perfil y documentos han sido eliminados permanentemente.",
      );
    } catch (error) {
      Alert.alert(
        "No se pudo eliminar la cuenta",
        extractErrorMessage(
          error,
          "Ocurrió un problema al eliminar tu cuenta. Inténtalo de nuevo.",
        ),
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleDeleteAccount = () => {
    if (deletingAccount) return;

    Alert.alert(
      "Eliminar cuenta",
      "Esta acción es permanente e irreversible. Se eliminarán tu perfil, postulaciones, preferencias y documentos guardados.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Continuar",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Confirmar eliminación permanente",
              "¿Estás seguro de eliminar tu cuenta de Perso ahora? Si tienes una suscripción activa en App Store o Google Play, recuerda cancelarla desde los ajustes de tu tienda.",
              [
                { text: "Cancelar", style: "cancel" },
                {
                  text: "Eliminar permanentemente",
                  style: "destructive",
                  onPress: () => {
                    void executeAccountDeletion();
                  },
                },
              ],
            );
          },
        },
      ],
    );
  };

  const biometricSubtitle = biometricStatus.isEnabled
    ? `Activo para ${biometricStatus.savedAccount?.email ?? user?.email ?? "tu cuenta"}`
    : biometricStatus.isEnrolled
      ? "Inicia sesión sin escribir tu contraseña"
      : `Configura ${biometricStatus.label} en los ajustes del dispositivo`;

  const biometricIcon =
    biometricStatus.kind === "face-id" ? (
      <ScanFace size={18} color="#FFFFFF" />
    ) : (
      <FingerprintPattern size={18} color="#FFFFFF" />
    );

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <SettingsHeader title="Configuración de la cuenta" />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SettingsGroup
          title="Acceso y credenciales"
          footer="Esta sección protege los datos sensibles de inicio de sesión y seguridad de tu cuenta."
        >
          <SettingsRow
            title="Correo electrónico"
            subtitle={user?.email ?? "No disponible"}
            icon={<Mail size={18} color="#FFFFFF" />}
            iconBgColor={theme.primary}
            showDivider
            showChevron={false}
          />

          <SettingsRow
            title="Número de teléfono"
            subtitle={
              isPhoneVerified
                ? phoneValue
                : "Verifica tu número por SMS para postularte"
            }
            value={isPhoneVerified ? "Verificado" : "Sin verificar"}
            icon={<Phone size={18} color="#FFFFFF" />}
            iconBgColor={isPhoneVerified ? "#34C759" : theme.primary}
            showDivider
            onPress={() => router.push("/(app)/tu/telefono")}
          />

          <SettingsRow
            title="Contraseña"
            subtitle="Cambiar o restablecer contraseña"
            icon={<KeyRound size={18} color="#FFFFFF" />}
            iconBgColor="#636366"
            showDivider
            onPress={handleChangePassword}
          />

          {biometricStatus.isSupported && (
            <SettingsRow
              title={`Inicio con ${biometricStatus.label}`}
              subtitle={biometricSubtitle}
              icon={biometricIcon}
              iconBgColor="#5856D6"
              showDivider
              showChevron={false}
              rightElement={
                <Switch
                  value={biometricStatus.isEnabled}
                  disabled={togglingBiometrics}
                  onValueChange={toggleBiometrics}
                  trackColor={{ false: trackFalse, true: theme.primary }}
                  thumbColor="#FFFFFF"
                />
              }
            />
          )}

          <SettingsRow
            title="Seguridad y accesos"
            subtitle={
              biometricStatus.isSupported
                ? `Correo, ${biometricStatus.label}, Apple y Google`
                : "Correo, Apple y Google"
            }
            icon={<ShieldAlert size={18} color="#FFFFFF" />}
            iconBgColor="#0A84FF"
            onPress={() =>
              Alert.alert(
                "Métodos de acceso",
                biometricStatus.isSupported
                  ? `Tu cuenta admite acceso mediante correo electrónico, ${biometricStatus.label}, Apple y Google.`
                  : "Tu cuenta admite acceso mediante correo electrónico, Apple y Google vinculados al mismo correo.",
              )
            }
          />
        </SettingsGroup>

        <SettingsGroup title="Legal y privacidad">
          <SettingsRow
            title="Política de privacidad"
            subtitle="Cómo protegemos tus datos y documentos"
            icon={<ShieldCheck size={18} color="#FFFFFF" />}
            iconBgColor="#34C759"
            showDivider
            onPress={() => void openExternalUrl(env.privacyPolicyUrl)}
          />
          <SettingsRow
            title="Términos de uso (EULA)"
            subtitle="Condiciones de uso y suscripciones"
            icon={<FileText size={18} color="#FFFFFF" />}
            iconBgColor="#8E8E93"
            onPress={() => void openExternalUrl(env.termsOfUseUrl)}
          />
        </SettingsGroup>

        <SettingsGroup
          title="Zona sensible"
          footer="Al eliminar tu cuenta se borran inmediatamente tu perfil, postulaciones y documentos almacenados."
        >
          <SettingsRow
            title={deletingAccount ? "Eliminando cuenta..." : "Eliminar cuenta"}
            subtitle="Acción permanente e irreversible"
            icon={<Trash2 size={18} color="#FFFFFF" />}
            iconBgColor="#FF3B30"
            destructive
            showChevron={!deletingAccount}
            onPress={deletingAccount ? undefined : handleDeleteAccount}
          />
        </SettingsGroup>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 120,
    gap: 24,
  },
});
