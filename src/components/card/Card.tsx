import { View, type ViewProps } from "react-native";
export function Card({
  className = "",
  ...props
}: ViewProps & { className?: string }) {
  return (
    <View
      {...props}
      className={"rounded-lg border border-line bg-white p-5 " + className}
    />
  );
}
