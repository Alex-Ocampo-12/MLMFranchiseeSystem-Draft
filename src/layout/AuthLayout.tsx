import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { Text } from "@/components/typography/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import type { PropsWithChildren } from "react";
import { BrandImageOverlay } from "./BrandImageOverlay";
import { BrandLogo } from "@/components/BrandLogo";
export function AuthLayout({ children }: PropsWithChildren) {
  const { isDesktop } = useResponsiveLayout();
  return (
    <SafeAreaView className="min-h-0 flex-1 bg-white">
      <KeyboardAvoidingView
        className="min-h-0 flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View className="flex-1 flex-row">
            {isDesktop ? (
              <View
                style={{
                  width: "50%",
                  flexBasis: "50%",
                  flexGrow: 0,
                  flexShrink: 0,
                }}
                className="relative justify-between overflow-hidden bg-brand-950 p-8 xl:p-12"
              >
                <Image
                  source={require("../../public/images/stock-images/mlm-chicken.jpg")}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                  }}
                />
                <BrandImageOverlay />
                <View className="w-64">
                  <BrandLogo />
                </View>
                <View className="gap-6 py-12">
                  <Text className="text-xs font-semibold uppercase tracking-[3px] text-brand-200">
                    Marinduqueño’s Litson Manok
                  </Text>
                  <Text className="text-5xl font-bold leading-[60px] tracking-tight text-white">
                    {"Yanong\nSarap!"}
                  </Text>
                  <Text className="max-w-sm font-secondary text-sm leading-7 text-white">
                    Ang manok na nanunuot sa sarap at linamnam mula loob
                    hanggang labas. Mapa bata man o matanda talagang mapapa
                    Yanong Sarap!
                  </Text>
                </View>
                <Text className="text-xs text-brand-200">
                  Marinduqueño’s Litson Manok · Franchise Manager
                </Text>
              </View>
            ) : null}
            <View
              style={
                isDesktop
                  ? {
                    width: "50%",
                    flexBasis: "50%",
                    flexGrow: 0,
                    flexShrink: 0,
                  }
                  : { flex: 1 }
              }
              className="items-center justify-center px-6 py-12"
            >
              <View className="w-full max-w-[420px]">
                {!isDesktop ? (
                  <View className="mb-10 w-64 self-center">
                    <BrandLogo />
                  </View>
                ) : null}
                {children}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
