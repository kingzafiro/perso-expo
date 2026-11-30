import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Eye, EyeOff, KeyRound } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { z } from "zod";

import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { OtpCodeCard } from "@/components/ui/OtpVerificationOverlay";
import { useForgotPassword } from "@/features/auth/hooks/use-forgot-password";
import { useResetPassword } from "@/features/auth/hooks/use-reset-password";
import { useVerifyRecovery } from "@/features/auth/hooks/use-verify-recovery";
import { SettingsHeader } from "@/features/settings/components/SettingsHeader";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/stores/auth.store";

const passwordSchema = z
  .object({
    password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres"),
    confirmPassword: z.string().min(1, "Confirma tu nueva contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type PasswordFormData = z.infer<typeof passwordSchema>;
type Step = "intro" | "code" | "password";

interface ApiErrorResponse {
  mensaje?: string;
}

function apiMessage(error: unknown, fallback: string) {
  return (error as AxiosError<ApiErrorResponse>)?.response?.data?.mensaje ?? fallback;
}

function haptic(type: Haptics.NotificationFeedbackType) {
  if (Platform.OS !== "web") void Haptics.notificationAsync(type);
}

export default function CambiarPasswordScreen() {
  const isDark = useColorScheme() === "dark";
  const theme = useTheme();
  const email = useAuthStore((state) => state.user?.email) ?? "";

  const forgotMutation = useForgotPassword();
  const verifyMutation = useVerifyRecovery();
  const resetMutation = useResetPassword();

  const [step, setStep] = useState<Step>("intro");
  const [resetToken, setResetToken] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const screenBg = isDark ? "#000000" : "#F5F2EF";
  const cardBg = isDark ? "#181513" : "#FFFFFF";

  const sendCode = async () => {
    setErrorMsg(null);
    try {
      await forgotMutation.mutateAsync({ email });
      setStep("code");
    } catch (error) {
      setErrorMsg(apiMessage(error, "No fue posible enviar el código."));
    }
  };

  const handleCodeComplete = (codigo: string) => {
    if (codigo.length !== 6 || verifyMutation.isPending) return;
    setErrorMsg(null);
    setResendMsg(null);
    verifyMutation.mutate(
      { email, codigo },
      {
        onSuccess: (data) => {
          haptic(Haptics.NotificationFeedbackType.Success);
          setResetToken(data.resetToken);
          setStep("password");
        },
        onError: (error) => {
          haptic(Haptics.NotificationFeedbackType.Error);
          setErrorMsg(apiMessage(error, "No fue posible validar el código."));
        },
      },
    );
  };

  const handleResend = async (): Promise<number> => {
    setErrorMsg(null);
    setResendMsg(null);
    try {
      await forgotMutation.mutateAsync({ email });
      setResendMsg("Enviamos un nuevo código a tu correo.");
      return 60;
    } catch (error) {
      setErrorMsg(apiMessage(error, "No fue posible reenviar el código."));
      return 30;
    }
  };

  const onSubmit = (values: PasswordFormData) => {
    setErrorMsg(null);
    resetMutation.mutate(
      { resetToken, nuevaPassword: values.password },
      {
        onSuccess: () => {
          haptic(Haptics.NotificationFeedbackType.Success);
          Alert.alert(
            "Contraseña actualizada",
            "Tu contraseña se cambió correctamente.",
            [{ text: "Listo", onPress: () => router.back() }],
          );
        },
        onError: (error) => {
          haptic(Haptics.NotificationFeedbackType.Error);
          setErrorMsg(
            apiMessage(error, "No fue posible cambiar la contraseña."),
          );
        },
      },
    );
  };

  const eyeToggle = (visible: boolean, toggle: () => void) => (
    <Pressable onPress={toggle} hitSlop={10}>
      {visible ? (
        <EyeOff size={20} color={theme.icon} />
      ) : (
        <Eye size={20} color={theme.icon} />
      )}
    </Pressable>
  );

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <SettingsHeader title="Contraseña" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {step === "intro" ? (
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <View
                style={[styles.iconBox, { backgroundColor: theme.primarySoft }]}
              >
                <KeyRound size={26} color={theme.primary} />
              </View>
              <Text style={[styles.title, { color: theme.text }]}>
                Cambiar o restablecer contraseña
              </Text>
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                Para proteger tu cuenta, enviaremos un código de 6 dígitos a{" "}
                <Text style={{ fontWeight: "700", color: theme.text }}>
                  {email || "tu correo"}
                </Text>
                . Con él podrás crear una nueva contraseña.
              </Text>
              {errorMsg ? (
                <Text style={[styles.error, { color: theme.error }]}>
                  {errorMsg}
                </Text>
              ) : null}
              <AppButton
                title="Enviar código"
                loading={forgotMutation.isPending}
                disabled={!email}
                onPress={sendCode}
              />
            </View>
          ) : null}

          {step === "code" ? (
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <OtpCodeCard
                channel="email"
                title="Código de verificación"
                targetLabel={email}
                initialCooldown={60}
                verifying={verifyMutation.isPending}
                resending={forgotMutation.isPending}
                errorMessage={errorMsg}
                successMessage={resendMsg}
                onComplete={handleCodeComplete}
                onResend={handleResend}
              />
            </View>
          ) : null}

          {step === "password" ? (
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <Text style={[styles.title, { color: theme.text }]}>
                Nueva contraseña
              </Text>
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                Crea una contraseña segura de al menos 8 caracteres.
              </Text>

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Nueva contraseña"
                    placeholder="Mínimo 8 caracteres"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    rightElement={eyeToggle(showPassword, () =>
                      setShowPassword((v) => !v),
                    )}
                  />
                )}
              />

              <Controller
                control={control}
                name="confirmPassword"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Confirmar contraseña"
                    placeholder="Repite tu contraseña"
                    secureTextEntry={!showConfirm}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.confirmPassword?.message}
                    rightElement={eyeToggle(showConfirm, () =>
                      setShowConfirm((v) => !v),
                    )}
                  />
                )}
              />

              {errorMsg ? (
                <Text style={[styles.error, { color: theme.error }]}>
                  {errorMsg}
                </Text>
              ) : null}

              <AppButton
                title="Cambiar contraseña"
                loading={resetMutation.isPending}
                onPress={handleSubmit(onSubmit)}
              />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 60,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 16,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  body: { fontSize: 14.5, lineHeight: 21 },
  error: { fontSize: 14, fontWeight: "600" },
});
