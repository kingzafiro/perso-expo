import { Stack } from "expo-router";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="ubicacion" />
      <Stack.Screen name="sueldo" />
      <Stack.Screen name="tipo-empleo" />
      <Stack.Screen name="disponibilidad" />
      <Stack.Screen name="titulos" />
      <Stack.Screen name="notificaciones" />
      <Stack.Screen name="biometria" />
      <Stack.Screen
        name="buscando"
        options={{
          animation: "fade",
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}
