import { useState, type PropsWithChildren } from "react";
import { View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { motionTokens } from "@/config/motion";
export function AnimatedCollapse({
  open,
  children,
}: PropsWithChildren<{ open: boolean }>) {
  const [height, setHeight] = useState(0);
  const animated = useAnimatedStyle(
    () => ({
      height: withTiming(open ? height : 0, {
        duration: motionTokens.normal,
        reduceMotion: ReduceMotion.System,
      }),
      opacity: withTiming(open ? 1 : 0, {
        duration: motionTokens.fast,
        reduceMotion: ReduceMotion.System,
      }),
    }),
    [open, height],
  );
  return (
    <Animated.View
      style={[{ overflow: "hidden" }, animated]}
      pointerEvents={open ? "auto" : "none"}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
    >
      <View
        style={{ position: "absolute", left: 0, right: 0 }}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </Animated.View>
  );
}
