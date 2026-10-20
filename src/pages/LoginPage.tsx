import { useState } from "react";
import { Redirect, type Href } from "expo-router";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/form/Input";
import { Button } from "@/components/form/Button";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { isEmail } from "@/utils/format";
import { LoadingScreen } from "./LoadingScreen";
import { authorizedLanding } from "@/config/authorizeMenus";
export function LoginPage() {
  const { user, loading, signIn, returnTo } = useAuth();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  if (loading) return <LoadingScreen />;
  if (user)
    return <Redirect href={authorizedLanding(user.access, returnTo) as Href} />;
  const submit = async () => {
    if (!isEmail(email.trim()) || password.length < 6) {
      setError(
        "Enter a valid email and a password of at least 6 characters.",
      );
      return;
    }
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthLayout>
      <PageMeta title="Sign in" />
      <Text className="mb-3 text-xs font-bold uppercase tracking-[2px] text-brand-600">
        Welcome to your workspace
      </Text>
      <Text
        accessibilityRole="header"
        className="text-3xl font-semibold tracking-tight text-ink"
      >
        {"Welcome back."}
      </Text>
      <Text className="mb-8 mt-4 text-sm leading-6 text-muted">
        Sign in to manage franchisee records, branch operations, orders and
        inventory.
      </Text>
      <View className="gap-5">
        <Input
          label="Email address"
          icon={Mail}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!busy}
          required
        />
        <Input
          label="Password"
          icon={LockKeyhole}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!busy}
          onSubmitEditing={submit}
          required
        />
        {error ? (
          <Text accessibilityRole="alert" className="text-sm text-red-700">
            {error}
          </Text>
        ) : null}
        <Button
          loading={busy}
          icon={ArrowRight}
          iconPosition="end"
          onPress={submit}
        >
          Sign in
        </Button>
      </View>
    </AuthLayout>
  );
}
