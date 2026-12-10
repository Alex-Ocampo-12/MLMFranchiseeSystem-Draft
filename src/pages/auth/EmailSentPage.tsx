import { useLocalSearchParams } from "expo-router";
import { MailCheck } from "lucide-react-native";
import { View } from "react-native";
import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";

export function EmailSentPage() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const recipient = Array.isArray(email) ? email[0] : email;

  return (
    <AuthLayout>
      <PageMeta title="Email sent" />
      <AuthWelcome />
      <View className="min-h-80 w-full self-center items-center justify-center rounded-lg border border-white/25 bg-brand-25/25 p-6">
        <View className="mb-5 h-12 w-12 items-center justify-center rounded-lg border border-white/50 bg-white/20">
          <MailCheck size={26} color="white" strokeWidth={2} aria-hidden />
        </View>
        <Text
          accessibilityRole="header"
          className="mb-8 text-center text-base font-bold text-white"
        >
          Email Sent!
        </Text>
        <Text className="max-w-xs text-center text-sm leading-5 text-white">
          We sent an email to {recipient || "your registered email address"} with
          a link to reset your password.
        </Text>
      </View>
      <AuthSupportFooter />
    </AuthLayout>
  );
}

export default EmailSentPage;
