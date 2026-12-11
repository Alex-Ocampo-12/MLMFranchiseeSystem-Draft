
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  router,
  useLocalSearchParams,
} from "expo-router";

import {
  Circle,
  CircleCheck,
} from "lucide-react-native";

import { View } from "react-native";

import { AuthSupportFooter } from "@/components/auth/AuthSupportFooter";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/form/Button";
import { ErrorField } from "@/components/form/ErrorField";
import { Input } from "@/components/form/Input";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
import { Text } from "@/components/typography/Text";
import { AuthLayout } from "@/layout/AuthLayout";

import {
  passwordRecoveryService,
  RecoveryApiError,
} from "@/services/passwordRecoveryService";

// ======================================================
// CONFIGURATION
// ======================================================

const ASCII_PUNCTUATION =
  "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

type RecoveryStatus =
  | "checking"
  | "ready"
  | "blocked";

// ======================================================
// CREATE PASSWORD ROUTE
// ======================================================

export function CreatePasswordPage() {
  const { recovery } =
    useLocalSearchParams<{
      recovery?: string;
    }>();

  const invalidLink = Boolean(recovery);

  return (
    <RecoveryForm
      key={invalidLink ? "invalid" : "recovery"}
      invalidLink={invalidLink}
    />
  );
}

export default CreatePasswordPage;

// ======================================================
// PASSWORD RECOVERY FORM
// ======================================================

function RecoveryForm({
  invalidLink,
}: {
  invalidLink: boolean;
}) {
  const [password, setPassword] = useState("");

  const [confirmation, setConfirmation] =
    useState("");

  const [error, setError] = useState(
    invalidLink
      ? "Recovery link is invalid or expired. " +
      "Please request a new reset email."
      : "",
  );

  const [status, setStatus] =
    useState<RecoveryStatus>(
      invalidLink ? "blocked" : "checking",
    );

  const [busy, setBusy] = useState(false);

  const submittingRef = useRef(false);

  // ====================================================
  // PASSWORD REQUIREMENTS
  //
  // Matches the existing Python reset_service.py
  // password validation policy.
  // ====================================================

  const passwordLength =
    Array.from(password).length;

  const hasMinimumLength =
    passwordLength >= 8;

  const hasMaximumLength =
    passwordLength <= 128;

  const hasNumber =
    /[0-9]/.test(password);

  const hasUppercase =
    /[A-Z]/.test(password);

  const hasLowercase =
    /[a-z]/.test(password);

  const hasSymbol =
    Array.from(password).some(
      (character) =>
        ASCII_PUNCTUATION.includes(character),
    );

  const passwordsMatch =
    password.length > 0 &&
    password === confirmation;

  const meetsRequirements =
    hasMinimumLength &&
    hasMaximumLength &&
    hasNumber &&
    hasUppercase &&
    hasLowercase &&
    hasSymbol;

  // ====================================================
  // VERIFY RECOVERY REQUEST ON PAGE LOAD
  // ====================================================

  useEffect(() => {
    if (invalidLink) return;

    let active = true;

    passwordRecoveryService
      .checkRecovery()

      .then(() => {
        if (active) {
          setStatus("ready");
        }
      })

      .catch((caughtError: unknown) => {
        if (!active) return;

        setStatus("blocked");

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to verify recovery request.",
        );
      });

    return () => {
      active = false;
    };
  }, [invalidLink]);

  // ====================================================
  // SUBMIT NEW PASSWORD
  // ====================================================

  const submit = async () => {
    // Prevent duplicate submissions and invalid
    // recovery requests.

    if (
      submittingRef.current ||
      busy ||
      status !== "ready"
    ) {
      return;
    }

    // ==================================================
    // VALIDATE PASSWORD REQUIREMENTS
    // ==================================================

    if (!meetsRequirements) {
      setError(
        "Please meet all password requirements.",
      );

      return;
    }

    // ==================================================
    // VALIDATE PASSWORD CONFIRMATION
    // ==================================================

    if (!passwordsMatch) {
      setError(
        "The passwords do not match.",
      );

      return;
    }

    // ==================================================
    // START PASSWORD RESET REQUEST
    // ==================================================

    submittingRef.current = true;

    setBusy(true);
    setError("");

    try {
      // Actual backend password reset.
      // Recovery credentials are sent automatically
      // through HttpOnly browser cookies.

      await passwordRecoveryService.resetPassword(
        password,
        confirmation,
      );

      // Remove passwords from component state.

      setPassword("");
      setConfirmation("");

      // Navigate only after successful backend response.

      router.replace(
        "/password-reset-success",
      );

    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to reset your password.",
      );

      // Backend password validation occurs before
      // consuming the one-time recovery request.
      // Allow corrections for HTTP 422 errors.

      if (
        caughtError instanceof RecoveryApiError &&
        caughtError.status === 422
      ) {
        return;
      }

      // For other failures, the recovery request
      // may already have been consumed.

      setStatus("blocked");

      setPassword("");
      setConfirmation("");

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

      <PageMeta title="Create password" />

      <AuthWelcome />

      <View className="w-full self-center rounded-lg border border-white/25 bg-brand-25/25 p-6">

        <Text
          accessibilityRole="header"
          className="mb-5 text-center text-sm font-bold text-white"
        >
          Create your password
        </Text>

        <View className="gap-4">

          {/* RECOVERY VERIFICATION IN PROGRESS */}

          {status === "checking" ? (
            <Text className="text-center text-xs leading-5 text-brand-100">

              Verifying your password recovery request...

            </Text>
          ) : null}

          {/* VALID RECOVERY REQUEST */}

          {status === "ready" ? (
            <>
              <View className="gap-2">

                {/* NEW PASSWORD */}

                <Input
                  labelClassName="text-white"
                  label="New password"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);

                    if (error) {
                      setError("");
                    }
                  }}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  editable={!busy}
                  required
                />

                {/* PASSWORD REQUIREMENTS */}

                <View className="p-3 rounded-lg border border-secondary-300 bg-secondary-100/50">

                  <View className="gap-1">

                    <PasswordRequirement
                      met={hasMinimumLength}
                      label="Minimum 8 characters"
                    />

                    <PasswordRequirement
                      met={hasMaximumLength}
                      label="Maximum 128 characters"
                    />

                    <PasswordRequirement
                      met={hasUppercase}
                      label="At least one uppercase letter"
                    />

                    <PasswordRequirement
                      met={hasLowercase}
                      label="At least one lowercase letter"
                    />

                    <PasswordRequirement
                      met={hasNumber}
                      label="At least one number"
                    />

                    <PasswordRequirement
                      met={hasSymbol}
                      label="At least one special character"
                    />

                  </View>

                </View>

              </View>

              {/* CONFIRM PASSWORD */}

              <Input
                labelClassName="text-white"
                label="Re-type password"
                value={confirmation}
                onChangeText={(value) => {
                  setConfirmation(value);

                  if (error) {
                    setError("");
                  }
                }}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!busy}
                onSubmitEditing={submit}
                required
              />

              {/* PASSWORD MATCH INDICATOR */}

              <View className="p-3 rounded-lg border border-secondary-300 bg-secondary-100/50">

                <PasswordRequirement
                  met={passwordsMatch}
                  label="Passwords match"
                />

              </View>

            </>
          ) : null}

          {/* ERROR MESSAGE */}

          {error ? (
            <ErrorField
              type="error"
              message={error}
            />
          ) : null}

          {/* RESET PASSWORD BUTTON */}

          {status === "ready" ? (
            <Button
              color="secondary"
              onPress={submit}
              loading={busy}
              disabled={busy}
              className="mt-1"
            >
              {busy
                ? "Resetting password..."
                : "Reset password"}
            </Button>
          ) : null}

          {/* INVALID OR EXPIRED RECOVERY REQUEST */}

          {status === "blocked" ? (
            <Button
              color="secondary"
              onPress={() =>
                router.replace("/forgot-password")
              }
              className="mt-1"
            >
              Request a new reset link
            </Button>
          ) : null}

          {/* RETURN TO LOGIN */}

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

// ======================================================
// PASSWORD REQUIREMENT INDICATOR
//
// Original frontend component design retained.
// ======================================================

function PasswordRequirement({
  met,
  label,
}: {
  met: boolean;
  label: string;
}) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        (met ? "Requirement met" : "Requirement")
        + ": "
        + label
      }
      className="flex-row items-center gap-2"
    >

      <Icon
        icon={met ? CircleCheck : Circle}
        size={12}
        tone={
          met
            ? "brand-700"
            : "secondary-600"
        }
      />

      <Text
        className={
          "text-xs leading-5 " +
          (
            met
              ? "text-brand-700"
              : "text-secondary-600"
          )
        }
      >
        {label}
      </Text>

    </View>
  );
}
