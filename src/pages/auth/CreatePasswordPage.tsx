import { useState } from "react";
import { router } from "expo-router";
import { Circle, CircleCheck } from "lucide-react-native";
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

export function CreatePasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const hasMinimumLength = password.length >= 8;
  const hasNumber = /\d/.test(password);

  const submit = () => {
    if (!hasMinimumLength || !hasNumber) {
      setError("Use at least 8 characters and include at least one number.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setError("");
    router.replace("/password-reset-success");
  };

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
          <View className="gap-2">
            <Input
              labelClassName="text-white"
              label="New password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (error) setError("");
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              required
            />
            <View className="p-3 rounded-lg border border-secondary-300 bg-secondary-100/50">
              <View className="gap-1">
                <PasswordRequirement
                  met={hasMinimumLength}
                  label="Minimum 8 characters"
                />
                <PasswordRequirement
                  met={hasNumber}
                  label="At least one number"
                />
              </View>
            </View>
          </View>
          <Input
            labelClassName="text-white"
            label="Re-type password"
            value={confirmation}
            onChangeText={(value) => {
              setConfirmation(value);
              if (error) setError("");
            }}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            onSubmitEditing={submit}
            required
          />
          {error ? <ErrorField type="error" message={error} /> : null}
          <Button color="secondary" onPress={submit} className="mt-1">
            Create password
          </Button>
        </View>
      </View>
      <AuthSupportFooter />
    </AuthLayout>
  );
}

export default CreatePasswordPage;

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
      accessibilityLabel={(met ? "Requirement met" : "Requirement") + ": " + label}
      className="flex-row items-center gap-2"
    >
      <Icon
        icon={met ? CircleCheck : Circle}
        size={12}
        tone={met ? "brand-700" : "secondary-600"}
      />
      <Text
        className={
          "text-xs leading-5 " +
          (met ? "text-brand-700" : "text-secondary-600")
        }
      >
        {label}
      </Text>
    </View>
  );
}
