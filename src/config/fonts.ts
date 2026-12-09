import { Outfit_400Regular } from "@expo-google-fonts/outfit/400Regular";
import { Outfit_500Medium } from "@expo-google-fonts/outfit/500Medium";
import { Outfit_600SemiBold } from "@expo-google-fonts/outfit/600SemiBold";
import { Outfit_700Bold } from "@expo-google-fonts/outfit/700Bold";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { KaushanScript_400Regular } from "@expo-google-fonts/kaushan-script/400Regular";

export const appFonts = {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  KaushanScript_400Regular,
};

export function fontFamily(className = "") {
  if (className.includes("font-script")) return "KaushanScript_400Regular";
  const family = className.includes("font-secondary")
    ? "PlusJakartaSans"
    : "Outfit";
  const weight = /font-(bold|extrabold|black)/.test(className)
    ? "700Bold"
    : className.includes("font-semibold")
      ? "600SemiBold"
      : className.includes("font-medium")
        ? "500Medium"
        : "400Regular";
  return family + "_" + weight;
}
