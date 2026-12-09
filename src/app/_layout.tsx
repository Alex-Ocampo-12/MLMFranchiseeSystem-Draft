import "../../global.css";
import "@/config/webStyles";
import { useFonts } from "expo-font";
import { appFonts } from "@/config/fonts";
import { ActivityIndicator, View } from "react-native";
import { BrandLogo } from "@/components/BrandLogo";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Text } from "@/components/typography/Text";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { Button } from "@/components/form/Button";
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-canvas p-8">
      <Text className="text-xl font-bold text-ink">
        Something interrupted this page.
      </Text>
      <Text className="text-center text-sm text-muted">
        Try opening the page again.
      </Text>
      <Button onPress={() => void retry()}>Try again</Button>
    </View>
  );
}
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  if (!fontsLoaded && !fontError)
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-canvas">
        <View className="w-64">
          <BrandLogo />
        </View>
        <ActivityIndicator />
      </View>
    );
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
