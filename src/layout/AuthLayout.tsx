import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import {
  Defs,
  LinearGradient,
  Rect,
  Stop,
  Svg,
} from "react-native-svg";
import { Text } from "@/components/typography/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import type { PropsWithChildren } from "react";
import { BrandLogo } from "@/components/BrandLogo";

export function AuthLayout({ children }: PropsWithChildren) {
  const { isDesktop } = useResponsiveLayout();
  const desktopPanelStyle = {
    width: "50%" as const,
    flexGrow: 0 as const,
    flexShrink: 0 as const,
  };

  return (
    <SafeAreaView
      className={
        "min-h-0 flex-1 " + (isDesktop ? "bg-white" : "bg-brand-800")
      }
    >
      <KeyboardAvoidingView
        className="min-h-0 flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View className={isDesktop ? "flex-1 flex-row" : "flex-1"}>
            {isDesktop ? (
              <View
                style={desktopPanelStyle}
                className="items-center justify-center bg-white px-8 py-12 xl:px-12"
              >
                <View className="w-full max-w-[420px] items-center gap-6">
                  <View className="w-full">
                    <BrandLogo size="large" />
                  </View>
                  <View className="items-center gap-3">
                    <Text className="max-w-sm text-center font-secondary text-sm leading-6 text-muted">
                      Ang manok na nanunuot sa sarap at linamnam mula loob
                      hanggang labas. Mapa bata man o matanda talagang mapapa
                    </Text>
                    <Text className="text-center font-script text-3xl text-secondary-600">
                      Yanong Sarap!
                    </Text>
                  </View>
                  <Text className="text-center text-xs font-semibold uppercase tracking-[2px] text-brand-700">
                    Franchise Management System
                  </Text>
                </View>
              </View>
            ) : null}
            <View
              style={isDesktop ? desktopPanelStyle : { flex: 1 }}
              className="relative items-center justify-center overflow-hidden bg-brand-800 px-6 py-10"
            >
              <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                }}
              >
                <Image
                  source={require("../../public/images/stock-images/mlm-chicken.jpg")}
                  resizeMode="cover"
                  accessible={false}
                  style={{
                    width: "100%",
                    height: "100%",
                    opacity: 0.18,
                  }}
                />
              </View>
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                }}
              >
                <Defs>
                  <LinearGradient
                    id="login-photo-fade"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <Stop
                      offset="0%"
                      stopColor="#1b482b"
                      stopOpacity={0.32}
                    />
                    <Stop
                      offset="55%"
                      stopColor="#1b482b"
                      stopOpacity={0.56}
                    />
                    <Stop
                      offset="100%"
                      stopColor="#1b482b"
                      stopOpacity={0.98}
                    />
                  </LinearGradient>
                </Defs>
                <Rect
                  x={0}
                  y={0}
                  width={100}
                  height={100}
                  fill="url(#login-photo-fade)"
                />
              </Svg>
              <View className="z-10 w-full max-w-[420px]">
                {!isDesktop ? (
                  <View className="mb-4 w-40 self-center">
                    <BrandLogo size="small" />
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
