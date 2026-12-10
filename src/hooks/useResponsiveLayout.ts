import { useWindowDimensions } from "react-native";
export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  return {
    width,
    isDesktop: width >= 1100,
    isWide: width >= 820,
    isPhone: width < 640,
  };
}
