import Animated, {
  FadeIn,
  ReduceMotion,
  SlideInLeft,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { motionTokens } from "@/config/motion";
import type { MotionViewProps } from "./MotionView.types";
export function MotionView({
  children,
  className,
  style,
  width,
  effect,
  rotation,
}: MotionViewProps) {
  const animated = useAnimatedStyle(
    () => ({
      ...(width === undefined
        ? {}
        : {
          width: withTiming(width, {
            duration: motionTokens.normal,
            reduceMotion: ReduceMotion.System,
          }),
        }),
      ...(rotation === undefined
        ? {}
        : {
          transform: [
            {
              rotate: withTiming(rotation + "deg", {
                duration: motionTokens.fast,
                reduceMotion: ReduceMotion.System,
              }),
            },
          ],
        }),
    }),
    [width, rotation],
  );
  return (
    <Animated.View
      className={className}
      style={[style, animated]}
      entering={
        effect === "drawer"
          ? SlideInLeft.duration(motionTokens.normal).reduceMotion(
            ReduceMotion.System,
          )
          : effect
            ? FadeIn.duration(motionTokens.page).reduceMotion(
              ReduceMotion.System,
            )
            : undefined
      }
    >
      {children}
    </Animated.View>
  );
}
