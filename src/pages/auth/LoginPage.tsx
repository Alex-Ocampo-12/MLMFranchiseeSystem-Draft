
import { useEffect, useRef, useState } from "react";
import { Link, Redirect, type Href } from "expo-router";
import { View } from "react-native";

import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { Checkbox } from "@/components/form/Checkbox";
import { ErrorField } from "@/components/form/ErrorField";
import { Input } from "@/components/form/Input";
import { Button } from "@/components/form/Button";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { isEmail } from "@/utils/format";
import { LoadingScreen } from "@/pages/LoadingScreen";
import { authorizedLanding } from "@/config/authorizeMenus";
import { AuthApiError } from "@/services/authService";
import { LogIn } from "lucide-react-native";


// ======================================================
// FORMAT LOCKOUT COUNTDOWN
// ======================================================

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return (
    `${String(minutes).padStart(2, "0")}:` +
    `${String(remaining).padStart(2, "0")}`
  );
}


// ======================================================
// LOGIN PAGE
// ======================================================

export function LoginPage() {
  const { user, loading, signIn, returnTo } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const submittingRef = useRef(false);

  // ====================================================
  // ACCOUNT LOCKOUT STATE
  // ====================================================

  const [lockouts, setLockouts] = useState<
    Record<string, number>
  >({});

  const [currentTime, setCurrentTime] = useState(
    () => Date.now(),
  );

  const normalizedEmail = email.trim().toLowerCase();

  const lockedUntil = lockouts[normalizedEmail] ?? 0;

  const remainingSeconds = Math.max(
    0,
    Math.ceil((lockedUntil - currentTime) / 1000),
  );

  const isLocked = remainingSeconds > 0;

  // ====================================================
  // LOCKOUT COUNTDOWN
  // ====================================================

  useEffect(() => {
    if (!isLocked) return;

    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [isLocked]);

  // ====================================================
  // INPUT HANDLERS
  // ====================================================

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setError("");
    setCurrentTime(Date.now());
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setError("");
  };

  // ====================================================
  // LOGIN SUBMISSION
  // ====================================================

  const submit = async () => {
    if (submittingRef.current || busy) return;

    const submittedEmail = email.trim().toLowerCase();

    if (
      (lockouts[submittedEmail] ?? 0) > Date.now()
    ) {
      setCurrentTime(Date.now());
      return;
    }

    if (!isEmail(submittedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    submittingRef.current = true;

    setError("");
    setBusy(true);

    try {

      // IMPORTANT:
      // Pass the Remember Me checkbox value.

      await signIn(
        submittedEmail,
        password,
        rememberMe,
      );

      setLockouts((previous) => {
        const updated = { ...previous };
        delete updated[submittedEmail];
        return updated;
      });

      setPassword("");

    } catch (caughtError) {

      if (caughtError instanceof AuthApiError) {

        if (
          caughtError.code === "ACCOUNT_LOCKED" &&
          typeof caughtError.retryAfterSeconds === "number" &&
          caughtError.retryAfterSeconds > 0
        ) {
          const now = Date.now();

          const deadline =
            now + caughtError.retryAfterSeconds * 1000;

          setCurrentTime(now);

          setLockouts((previous) => ({
            ...previous,
            [submittedEmail]: deadline,
          }));

          setError("");
          setPassword("");

        } else {

          setError(caughtError.message);

          if (
            caughtError.code === "INVALID_CREDENTIALS"
          ) {
            setPassword("");
          }

        }

      } else {

        setError(
          "Unable to sign in. Please try again.",
        );

      }

    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  // ====================================================
  // SESSION LOADING AND REDIRECTION
  // ====================================================

  if (loading) return <LoadingScreen />;

  if (user) {
    return (
      <Redirect
        href={
          authorizedLanding(
            user.access,
            returnTo,
          ) as Href
        }
      />
    );
  }

  const displayedError = isLocked
    ? (
      "Too many failed login attempts. " +
      "Please try again in " +
      `${formatCountdown(remainingSeconds)}.`
    )
    : error;

  // ====================================================
  // LOGIN PAGE UI
  // ====================================================

  return (
    <AuthLayout>
      <PageMeta title="Sign in" />
      <AuthWelcome />

      <View className="w-full rounded-lg border border-white/25 bg-brand-25/25 p-6">

        <Text className="mb-5 text-center text-xs font-bold uppercase tracking-[2px] text-brand-200">
          Member login
        </Text>

        <View className="gap-4">

          <Input
            labelClassName="text-white"
            label="Email"
            value={email}
            onChangeText={handleEmailChange}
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
            onChangeText={handlePasswordChange}
            secureTextEntry
            editable={!busy && !isLocked}
            onSubmitEditing={submit}
            required
          />

          <View className="flex-row flex-wrap items-center justify-between gap-2">

            <Checkbox
              checked={rememberMe}
              label="Remember me"
              onCheckedChange={setRememberMe}
              disabled={busy || isLocked}
            />

            <Link
              href="/forgot-password"
              accessibilityLabel="Forgot your password?"
              className="justify-center text-xs font-medium text-brand-100 underline hover:text-white web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-300"
            >
              Forgot password?
            </Link>

          </View>

          {displayedError ? (
            <ErrorField
              type="error"
              title={
                isLocked
                  ? "Account temporarily locked"
                  : undefined
              }
              message={displayedError}
            />
          ) : null}

          <Button
            color="secondary"
            loading={busy}
            disabled={busy || isLocked}
            onPress={submit}
            className="mt-1"
            iconPosition="end"
            icon={LogIn}
          >
            {isLocked
              ? `Try again in ${formatCountdown(
                remainingSeconds,
              )}`
              : "Log in"}
          </Button>

        </View>
      </View>

      <AuthSupportFooter />
    </AuthLayout>
  );
}
