import { Stack } from "expo-router";

export default function EmpresasLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="candidatos" />
      <Stack.Screen name="publicaciones" />
      <Stack.Screen name="entrevistas" />
      <Stack.Screen name="empleados" />
    </Stack>
  );
}
