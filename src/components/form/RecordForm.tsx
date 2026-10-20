import { useContext, useState } from "react";
import { ModalBusyContext } from "@/components/modal/ModalContext";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Save } from "lucide-react-native";
import { TextArea } from "./TextArea";
import { Input } from "./Input";
import { Button } from "./Button";
import { SearchableSelect } from "./SearchableSelect";
import type { Option } from "@/types/domain";
import { isEmail, parseDateOnly } from "@/utils/format";
export interface FormField {
  name: string;
  label: string;
  required?: boolean;
  type?: "email" | "date" | "number" | "textarea";
  options?: Option[] | ((values: Record<string, string>) => Option[]);
  resets?: string[];
}
export function RecordForm({
  initialValues,
  fields,
  onSave,
  onCancel,
  validate,
}: {
  initialValues: Record<string, string>;
  fields: FormField[];
  onSave: (values: Record<string, string>) => Promise<void>;
  onCancel: () => void;
  validate?: (values: Record<string, string>) => string | null;
}) {
  const setModalBusy = useContext(ModalBusyContext);
  const [values, setValues] = useState(initialValues),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const change = (field: FormField, value: string) =>
    setValues((prev) => ({
      ...prev,
      [field.name]: value,
      ...Object.fromEntries((field.resets ?? []).map((name) => [name, ""])),
    }));
  const submit = async () => {
    const nextErrors: Record<string, string> = {};
    fields.forEach((field) => {
      const value = values[field.name]?.trim() ?? "";
      if (field.required && !value)
        nextErrors[field.name] = "This field is required.";
      else if (value && field.type === "email" && !isEmail(value))
        nextErrors[field.name] = "Enter a valid email.";
      else if (value && field.type === "date" && !parseDateOnly(value))
        nextErrors[field.name] = "Use a valid YYYY-MM-DD date.";
      else if (
        value &&
        field.type === "number" &&
        !Number.isFinite(Number(value))
      )
        nextErrors[field.name] = "Enter a valid number.";
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const clean = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, value.trim()]),
    );
    const validation = validate?.(clean);
    if (validation) {
      setError(validation);
      return;
    }
    setError("");
    setBusy(true);
    setModalBusy(true);
    try {
      await onSave(clean);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to save. Please retry.",
      );
    } finally {
      setBusy(false);
      setModalBusy(false);
    }
  };
  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-4">
        {fields.map((field) => (
          <View
            key={field.name}
            className={
              field.type === "textarea" ? "w-full" : "w-full sm:w-[48%]"
            }
          >
            {field.options ? (
              <>
                <SearchableSelect
                  label={field.label}
                  required={field.required}
                  error={errors[field.name]}
                  value={values[field.name] ?? ""}
                  options={
                    typeof field.options === "function"
                      ? field.options(values)
                      : field.options
                  }
                  onChange={(value) => change(field, value)}
                  placeholder="Choose an option"
                  disabled={busy}
                />
              </>
            ) : field.type === "textarea" ? (
              <TextArea
                label={field.label}
                value={values[field.name] ?? ""}
                onChangeText={(value) => change(field, value)}
                required={field.required}
                disabled={busy}
                error={errors[field.name]}
              />
            ) : (
              <Input
                label={field.label}
                value={values[field.name] ?? ""}
                onChangeText={(value) => change(field, value)}
                required={field.required}
                editable={!busy}
                error={errors[field.name]}
                hint={field.type === "date" ? "YYYY-MM-DD" : undefined}
                keyboardType={
                  field.type === "email"
                    ? "email-address"
                    : field.type === "number"
                      ? "decimal-pad"
                      : "default"
                }
                autoCapitalize={field.type === "email" ? "none" : "sentences"}
              />
            )}
          </View>
        ))}
      </View>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="text-sm leading-6 text-red-700"
        >
          {error}
        </Text>
      ) : null}
      <View className="mt-1 flex-row flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="outline" disabled={busy} onPress={onCancel}>
          Cancel
        </Button>
        <Button icon={Save} loading={busy} onPress={submit}>
          Save changes
        </Button>
      </View>
    </View>
  );
}
