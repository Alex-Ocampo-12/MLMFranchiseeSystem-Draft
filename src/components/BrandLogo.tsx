import { Image, View } from "react-native";
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <View className={compact ? "h-11 w-11" : "h-14 w-full"}>
      <Image
        source={
          compact
            ? require("../../public/images/mlm-icon.png")
            : require("../../public/images/mlm-logo.png")
        }
        accessibilityLabel="Marinduqueño’s Litson Manok"
        resizeMode="contain"
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
