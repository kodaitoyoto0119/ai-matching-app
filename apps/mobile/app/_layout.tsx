import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { useColorScheme } from "@/components/useColorScheme";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: "#1C1916",
          headerStyle: { backgroundColor: "#F4EEE6" },
          contentStyle: { backgroundColor: "#F4EEE6" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="verify" options={{ title: "年齢確認（準備中）" }} />
        <Stack.Screen name="meeting" options={{ title: "約束の確認" }} />
      </Stack>
    </ThemeProvider>
  );
}
