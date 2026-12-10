import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { Check, ChevronDown, Search } from "lucide-react-native";
import type { SearchableSelectProps } from "./SearchableSelect.types";
import { Icon } from "@/components/Icon";
import { Input } from "./Input";
import { Label } from "./Label";
export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "All",
  disabled = false,
  error,
  required,
}: SearchableSelectProps) {
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState("");
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <View className="min-w-[130px] flex-1">
      <Label required={required}>{label}</Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          label +
          ": " +
          (options.find((o) => o.value === value)?.label ?? placeholder)
        }
        accessibilityState={{ expanded: open, disabled }}
        aria-invalid={!!error}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPress={() => {
          setSearch("");
          setOpen((value) => !value);
        }}
        className={
          "h-11 flex-row items-center justify-between gap-2 rounded-lg border px-4 web:outline-none web:transition-colors web:duration-150 " +
          (disabled
            ? "border-line bg-canvas opacity-50 "
            : "bg-white hover:bg-brand-25 ") +
          (error
            ? "border-red-500 " +
            (focused ? "web:ring-[3px] web:ring-red-500/20" : "")
            : focused
              ? "border-brand-600 web:ring-[3px] web:ring-brand-600/20"
              : "border-line")
        }
      >
        <Text className="flex-1 text-sm leading-5 text-ink" numberOfLines={1}>
          {options.find((o) => o.value === value)?.label ?? placeholder}
        </Text>
        <Icon icon={ChevronDown} size={16} />
      </Pressable>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="mt-1.5 text-xs leading-5 text-error"
        >
          {error}
        </Text>
      ) : null}
      {open && !disabled ? (
        <View className="mt-1 rounded-lg border border-line bg-white p-2">
          <Input
            accessibilityLabel={"Search " + label}
            icon={Search}
            placeholder="Search options..."
            value={search}
            onChangeText={setSearch}
          />
          <ScrollView
            className="mt-2 max-h-60"
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {filtered.length ? (
              filtered.map((option) => (
                <Pressable
                  key={option.value}
                  disabled={option.disabled}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: value === option.value,
                    disabled: option.disabled,
                  }}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={
                    "web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-h-12 flex-row items-center justify-between rounded-lg px-3 py-3 " +
                    (value === option.value
                      ? "bg-brand-50"
                      : "active:bg-canvas") +
                    (option.disabled ? " opacity-40" : "")
                  }
                >
                  <Text className="text-sm text-ink">{option.label}</Text>
                  {value === option.value ? (
                    <Icon icon={Check} size={16} tone="brand-600" />
                  ) : null}
                </Pressable>
              ))
            ) : (
              <Text className="py-4 text-sm text-muted">
                No matching options.
              </Text>
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}
