
import { useState } from "react";
import { router } from "expo-router";
import { Platform, View } from "react-native";

import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { Button } from "@/components/form/Button";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";

import {
  passwordRecoveryService,
} from "@/services/passwordRecoveryService";

// ======================================================
// PASSWORD RESET SUCCESS PAGE
// ======================================================

export function PasswordResetSuccessPage() {

  // Retrieve the actual backend reset result.
  //
  // This information exists only in memory.
  // Direct navigation or page reload will not
  // produce a false successful reset message.

  const [result] = useState(
    () => passwordRecoveryService.getCompletedReset(),
  );

  // ====================================================
  // RETURN TO LOGIN
  // ====================================================

  const goToLogin = () => {

    // Clear the temporary reset result.

    passwordRecoveryService.clearCompletedReset();

    // Reload the web application to ensure
    // AuthContext revalidates any previous session.

    if (
      Platform.OS === "web" &&
      typeof window !== "undefined"
    ) {
      window.location.replace("/login");

      return;
    }

    router.replace("/login");
  };

  // ====================================================
  // USER INTERFACE
  // ====================================================

  return (
    <AuthLayout>

      <PageMeta title="Password reset" />

      <AuthWelcome />

      <View className="min-h-40 w-full max-w-[320px] items-center self-center justify-center rounded-lg border border-white/25 bg-brand-25/25 p-6">

        {/* PAGE HEADING */}

        <Text
          accessibilityRole="header"
          className="mb-2 text-center text-sm font-bold text-white"
        >
          {result
            ? "Password reset successful"
            : "Password recovery"}
        </Text>

        {/* PASSWORD RESET RESULT */}

        <Text className="mb-5 max-w-xs text-center text-xs leading-5 text-brand-100">
          {result
            ? "Your password has been successfully changed. Please log in using your new password."
            : "No completed password reset was found. Return to the login page or request a new reset link."}
        </Text>

        {/* PROVIDER SESSION REVOCATION WARNING */}

        {result && !result.provider_revoked ? (
          <Text className="mb-5 text-center text-xs leading-5 text-brand-100">

            Your application sessions were revoked,
            but provider sign-out could not be fully
            confirmed.

          </Text>
        ) : null}

        {/* LOGIN BUTTON */}

        <Button
          color="secondary"
          onPress={goToLogin}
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
