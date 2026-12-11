
import { Link } from "expo-router";
import { MailCheck } from "lucide-react-native";
import { View } from "react-native";

import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";

// ======================================================
// PASSWORD RECOVERY CONFIRMATION PAGE
// ======================================================

export function EmailSentPage() {

  return (

    <AuthLayout>

      <PageMeta title="Password recovery" />

      <AuthWelcome />

      <View className="min-h-80 w-full self-center items-center justify-center rounded-lg border border-white/25 bg-brand-25/25 p-6">

        <View className="mb-5 h-12 w-12 items-center justify-center rounded-lg border border-white/50 bg-white/20">

          <MailCheck
            size={26}
            color="white"
            strokeWidth={2}
            aria-hidden
          />

        </View>

        <Text
          accessibilityRole="header"
          className="mb-8 text-center text-base font-bold text-white"
        >
          Check your email
        </Text>

        <Text className="max-w-xs text-center text-sm leading-5 text-white">

          If an eligible account exists for the email
          address you entered, password reset
          instructions will be sent.

        </Text>

        <Text className="mt-4 max-w-xs text-center text-xs leading-5 text-brand-100">

          Please check your inbox and spam folder.

          Open the recovery link using the same
          browser where you requested your reset.

        </Text>

        <Link
          href="/login"
          accessibilityLabel="Back to sign in"
          className="mt-6 self-center rounded-lg px-3 py-2 text-xs font-medium text-white underline hover:text-brand-100 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-300"
        >
          Back to sign in
        </Link>

      </View>

      <AuthSupportFooter />

    </AuthLayout>

  );

}

export default EmailSentPage;
