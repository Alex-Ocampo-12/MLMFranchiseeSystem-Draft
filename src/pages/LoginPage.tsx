import { useState } from "react";
import { Link, Redirect, type Href } from "expo-router";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { Checkbox } from "@/components/form/Checkbox";
import { ErrorField } from "@/components/form/ErrorField";
import { Input } from "@/components/form/Input";
import { Button } from "@/components/form/Button";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { isEmail } from "@/utils/format";
import { LoadingScreen } from "./LoadingScreen";
import { authorizedLanding } from "@/config/authorizeMenus";
import { LogIn } from "lucide-react-native";

export function LoginPage() {
  const { user, loading, signIn, returnTo } = useAuth();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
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
      <Text
        accessibilityRole="header"
        className="mb-6 self-center font-script text-5xl leading-[1.2] text-white"
        style={{
          textShadowColor: "#ca5d0f",
          textShadowOffset: { width: 2, height: 2 },
          textShadowRadius: 1,
        }}
      >
        Welcome!
      </Text>
      <View className="w-full rounded-lg border border-white/25 bg-brand-25/25 p-6">
        <Text className="mb-5 text-center text-xs font-bold uppercase tracking-[2px] text-brand-200">
          Member login
        </Text>
        <View className="gap-4">
          <Input
            labelClassName="text-white"
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!busy}
            required
          />
          <Input
            labelClassName="text-white"
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!busy}
            onSubmitEditing={submit}
            required
          />
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Checkbox
              checked={rememberMe}
              label="Remember me"
              onCheckedChange={setRememberMe}
              disabled={busy}
            />
            <Link
              href="mailto:joycedrafttadiosa@gmail.com?subject=Password%20reset%20request"
              accessibilityLabel="Email the developer to reset your password"
              className="justify-center text-xs font-medium text-brand-100 underline hover:text-white web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-300"
            >
              Forgot password?
            </Link>
          </View>
          {error ? <ErrorField message={error} /> : null}
          <Button
            color="secondary"
            loading={busy}
            onPress={submit}
            className="mt-1"
            iconPosition="end"
            icon={LogIn}
          >
            Log in
          </Button>
        </View>
      </View>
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
    </AuthLayout>
  );
}
