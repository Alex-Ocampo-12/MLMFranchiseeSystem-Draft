import { Image, View } from "react-native";
export function BrandLogo({
  compact = false,
  size = "default",
  tone = "brand",
}: {
  compact?: boolean;
  size?: "default" | "large" | "small";
  tone?: "brand" | "white";
}) {
  const containerClassName = compact
    ? "h-11 w-11"
    : size === "large"
      ? "h-20 w-full"
      : size === "small"
        ? "h-8 w-full"
        : "h-14 w-full";
  return (
    <View className={containerClassName}>
      <Image
        source={
          compact
            ? require("../../public/images/mlm-icon.png")
            : require("../../public/images/mlm-logo.png")
        }
        accessibilityLabel="Marinduqueño’s Litson Manok"
        resizeMode="contain"
        className={tone === "white" ? "brightness-0 invert saturate-0" : ""}
        tintColor={tone === "white" ? "#ffffff" : undefined}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
