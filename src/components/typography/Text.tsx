import { Text as NativeText, type TextProps } from "react-native";
import { fontFamily } from "@/config/fonts";
export function Text({
  className = "",
  style,
  ...props
}: TextProps & { className?: string }) {
  return (
    <NativeText
      {...props}
      className={className}
      style={[
        { fontFamily: fontFamily(className), fontWeight: "normal" },
        style,
      ]}
    />
  );
}
