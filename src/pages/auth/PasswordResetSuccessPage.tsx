import { router } from "expo-router";
import { View } from "react-native";
import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { Button } from "@/components/form/Button";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";

export function PasswordResetSuccessPage() {
  return (
    <AuthLayout>
      <PageMeta title="Password reset" />
      <AuthWelcome />
      <View className="min-h-40 w-full max-w-[320px] items-center self-center justify-center rounded-lg border border-white/25 bg-brand-25/25 p-6">
        <Text
          accessibilityRole="header"
          className="mb-2 text-center text-sm font-bold text-white"
        >
          Reset Password
        </Text>
        <Text className="mb-5 max-w-xs text-center text-xs leading-5 text-brand-100">
          Your password has been successfully changed.
        </Text>
        <Button
          color="secondary"
          onPress={() => router.replace("/login")}
          className="w-full"
        >
          Log in
        </Button>
      </View>
      <AuthSupportFooter />
    </AuthLayout>
  );
}

export default PasswordResetSuccessPage;
