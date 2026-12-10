import { useState } from "react";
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

export function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const normalizedEmail = email.trim();
    if (!isEmail(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setError("");
    router.push({
      pathname: "/email-sent",
      params: { email: normalizedEmail },
    });
  };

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
          Enter your registered email address below and we&apos;ll send you a link
          to reset your password.
        </Text>
        <View className="gap-4">
          <Input
            labelClassName="text-white"
            label="Email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (error) setError("");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            onSubmitEditing={submit}
            required
          />
          {error ? <ErrorField type="error" message={error} /> : null}
          <Button
            color="secondary"
            onPress={submit}
            className="mt-1"
          >
            Request a reset link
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
