import { View } from "react-native";
import type { PropsWithChildren } from "react";
export function CardContainer({ children }: PropsWithChildren) {
  return <View className="mb-6 flex-row flex-wrap gap-3">{children}</View>;
}
