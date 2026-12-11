
import { useRef, useState } from "react";
import { Link, useRouter } from "expo-router";
import { View } from "react-native";

import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { Button } from "@/components/form/Button";
import { ErrorField } from "@/components/form/ErrorField";
import { Input } from "@/components/form/Input";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { isEmail } from "@/utils/format";
import { AuthLayout } from "@/layout/AuthLayout";

import {
  passwordRecoveryService,
} from "@/services/passwordRecoveryService";

// ======================================================
// FORGOT PASSWORD PAGE
// ======================================================

export function ForgotPasswordPage() {

  const router = useRouter();

  const [email, setEmail] = useState("");

  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);

  const submittingRef = useRef(false);

  // ====================================================
  // REQUEST PASSWORD RESET
  // ====================================================

  const submit = async () => {

    if (submittingRef.current || busy) {
      return;
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    // ==================================================
    // VALIDATE EMAIL ADDRESS
    // ==================================================

    if (!isEmail(normalizedEmail)) {

      setError(
        "Enter a valid email address.",
      );

      return;

    }

    // ==================================================
    // START REQUEST
    // ==================================================

    submittingRef.current = true;

    setBusy(true);

    setError("");

    try {

      await passwordRecoveryService.requestReset(
        normalizedEmail,
      );

      // Navigate only after the backend
      // accepts the recovery request.

      router.replace("/email-sent");

    } catch (caughtError) {

      setError(

        caughtError instanceof Error

          ? caughtError.message

          : "Unable to process your request. " +
          "Please try again.",

      );

    } finally {

      submittingRef.current = false;

      setBusy(false);

    }

  };

  // ====================================================
  // USER INTERFACE
  // ====================================================

  return (

    <AuthLayout>

      <PageMeta title="Forgot password" />

      <AuthWelcome />

      <View className="w-full self-center rounded-lg border border-white/25 bg-brand-25/25 p-6">

        <Text
          accessibilityRole="header"
          className="mb-2 text-center text-sm font-bold text-white"
        >
          Forgot your password?
        </Text>

        <Text className="mb-5 text-center text-xs leading-5 text-brand-100">

          Enter your registered email address below
          and we&apos;ll send you a link to reset
          your password.

        </Text>

        <View className="gap-4">

          <Input
            labelClassName="text-white"
            label="Email"
            value={email}
            onChangeText={(value) => {

              setEmail(value);

              if (error) {
                setError("");
              }

            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!busy}
            onSubmitEditing={submit}
            required
          />

          {error ? (

            <ErrorField
              type="error"
              message={error}
            />

          ) : null}

          <Button
            color="secondary"
            onPress={submit}
            loading={busy}
            disabled={busy}
            className="mt-1"
          >

            {busy
              ? "Requesting reset link..."
              : "Request a reset link"}

          </Button>

          <Link
            href="/login"
            accessibilityLabel="Back to sign in"
            className="mt-1 self-center rounded-lg px-3 py-2 text-xs font-medium text-white underline hover:text-brand-100 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-300"
          >
            Back to sign in
          </Link>

        </View>

      </View>

      <AuthSupportFooter />

    </AuthLayout>

  );

}

export default ForgotPasswordPage;
