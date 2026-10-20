import { useEffect } from "react";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
export function PulseDot({
  pulse,
  className,
}: {
  pulse: boolean;
  className: string;
}) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = pulse
      ? withRepeat(
        withTiming(0.35, {
          duration: 800,
          reduceMotion: ReduceMotion.System,
        }),
        -1,
        true,
        undefined,
        ReduceMotion.System,
      )
      : 1;
    return () => cancelAnimation(opacity);
  }, [pulse, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessible={false}
      className={"h-1.5 w-1.5 rounded-lg " + className}
      style={style}
    />
  );
}
