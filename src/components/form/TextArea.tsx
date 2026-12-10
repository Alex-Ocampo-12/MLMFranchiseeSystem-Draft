import { ActivityIndicator, View } from "react-native";
import { Input, type InputProps } from "./Input";
export interface TextAreaProps extends Omit<
  InputProps,
  "multiline" | "secureTextEntry" | "icon" | "suffix"
> {
  rows?: number;
  disabled?: boolean;
  readonly?: boolean;
  isLoading?: boolean;
}
export function TextArea({
  rows = 3,
  disabled = false,
  readonly = false,
  isLoading = false,
  editable = true,
  style,
  ...props
}: TextAreaProps) {
  return (
    <View className="relative">
      <Input
        {...props}
        multiline
        editable={editable && !disabled && !readonly && !isLoading}
        style={[
          { minHeight: Math.max(96, rows * 20 + 20), textAlignVertical: "top" },
          style,
        ]}
      />
      {isLoading ? (
        <View pointerEvents="none" className="absolute bottom-3 right-3">
          <ActivityIndicator accessibilityLabel="Loading text" />
        </View>
      ) : null}
    </View>
  );
}
export default TextArea;
