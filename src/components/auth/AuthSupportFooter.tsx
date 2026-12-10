import { Link } from "expo-router";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";

export function AuthSupportFooter() {
  return (
    <View className="mt-6 flex-row flex-wrap items-center justify-center">
      <Text className="text-xs leading-5 text-brand-100">
        Need help? Contact a developer{" "}
      </Text>
      <Link
        href="mailto:joycedrafttadiosa@gmail.com"
        accessibilityLabel="Email the developer"
        className="text-xs font-semibold leading-5 text-brand-100 underline hover:text-white web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-300"
      >
        here
      </Link>
      <Text className="text-xs leading-5 text-brand-100">.</Text>
    </View>
  );
}
