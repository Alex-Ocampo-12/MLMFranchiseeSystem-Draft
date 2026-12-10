import { View } from "react-native";
export function BrandImageOverlay() {
  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        opacity: 0.72,
      }}
      className="bg-brand-950"
    />
  );
}
