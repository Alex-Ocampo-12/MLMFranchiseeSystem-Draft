import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Check, Search, ShieldCheck } from "lucide-react-native";
import { Text } from "@/components/typography/Text";
import { Input } from "@/components/form/Input";
import { Button } from "@/components/form/Button";
import { SectionHeader } from "@/components/form/SectionHeader";
import { Icon } from "@/components/Icon";
import {
  permissionGroups,
  normalizeAccess,
  toggleAccess,
} from "@/config/permissions";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { AuthAccess } from "@/enums";
export function PermissionSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: AuthAccess[];
  onChange: (value: AuthAccess[]) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState(""),
    [active, setActive] = useState(""),
    [selectedOnly, setSelectedOnly] = useState(false);
  const { isWide } = useResponsiveLayout();
  const needle = query.toLowerCase().trim(),
    selected = new Set(value);
  const groups = permissionGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          (!selectedOnly || selected.has(item.key)) &&
          (!needle ||
            (group.title + " " + item.label + " " + item.key)
              .toLowerCase()
              .includes(needle)),
      ),
    }))
    .filter((group) => group.items.length);
  const current = groups.find((group) => group.path === active) ?? groups[0];
  return (
    <View className="gap-4">
      <SectionHeader
        title={value.length + " permissions selected"}
        icon={ShieldCheck}
        description="Actions include their module's view access. Removing a view removes dependent actions."
        stackActions="mobile"
      />
      <Input
        icon={Search}
        accessibilityLabel="Search permissions"
        placeholder="Search modules or permissions..."
        value={query}
        onChangeText={setQuery}
      />
      <View className="flex-row flex-wrap gap-2">
        <Button
          variant={selectedOnly ? "primary" : "outline"}
          onPress={() => setSelectedOnly((v) => !v)}
        >
          Selected only
        </Button>
        <Button
          variant="text"
          disabled={disabled}
          onPress={() => onChange(normalizeAccess(Object.values(AuthAccess)))}
        >
          Select all
        </Button>
        <Button variant="text" disabled={disabled} onPress={() => onChange([])}>
          Clear all
        </Button>
      </View>
      {current ? (
        <View className={isWide ? "min-h-[320px] flex-row gap-4" : "gap-4"}>
          <ScrollView
            style={{
              flexGrow: 0,
              flexShrink: 0,
              ...(isWide ? { width: 240 } : {}),
            }}
            horizontal={!isWide}
            className={
              isWide
                ? "max-h-[420px] w-60 flex-none rounded-lg border border-line bg-canvas"
                : "max-h-14"
            }
            contentContainerClassName={isWide ? "gap-1 p-2" : "flex-row gap-2"}
          >
            {groups.map((group) => (
              <Pressable
                key={group.path}
                accessibilityRole="button"
                accessibilityState={{ selected: group.path === current.path }}
                onPress={() => setActive(group.path)}
                className={
                  "min-h-11 flex-row items-center gap-2 rounded-lg px-3 py-2 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-inset web:focus-visible:ring-brand-600 " +
                  (current.path === group.path
                    ? "bg-brand-100"
                    : "hover:bg-brand-50 active:bg-brand-100")
                }
              >
                <Icon icon={group.icon} size={16} tone="brand-700" />
                <Text className="text-xs font-medium text-brand-900">
                  {group.title}
                </Text>
                <Text className="text-xs text-muted">
                  {group.items.filter((item) => selected.has(item.key)).length}/
                  {group.items.length}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <View className="min-w-0 flex-1 gap-3">
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Text className="text-base font-semibold text-ink">
                {current.title}
              </Text>
              <Button
                size="xs"
                variant="text"
                disabled={disabled}
                onPress={() => {
                  const all = current.items.every((item) =>
                    selected.has(item.key),
                  );
                  onChange(
                    all
                      ? current.items.reduce(
                        (next, item) => toggleAccess(next, item.key, false),
                        value,
                      )
                      : normalizeAccess([
                        ...value,
                        ...current.items.map((item) => item.key),
                      ]),
                  );
                }}
              >
                {current.items.every((item) => selected.has(item.key))
                  ? "Clear module"
                  : "Select module"}
              </Button>
            </View>
            {current.items.map((item) => (
              <Pressable
                key={item.key}
                accessibilityRole="checkbox"
                accessibilityLabel={current.title + ": " + item.label}
                accessibilityState={{
                  checked: selected.has(item.key),
                  disabled,
                }}
                disabled={disabled}
                onPress={() =>
                  onChange(
                    toggleAccess(value, item.key, !selected.has(item.key)),
                  )
                }
                className={
                  "min-h-16 flex-row items-center gap-3 rounded-lg border p-3 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 " +
                  (selected.has(item.key)
                    ? "border-brand-300 bg-brand-50"
                    : "border-line bg-white hover:bg-canvas") +
                  (disabled ? " opacity-60" : "")
                }
              >
                <View
                  className={
                    "h-5 w-5 items-center justify-center rounded-lg border " +
                    (selected.has(item.key)
                      ? "border-brand-600 bg-brand-600"
                      : "border-line bg-white")
                  }
                >
                  {selected.has(item.key) ? (
                    <Icon icon={Check} size={14} tone="brand-25" />
                  ) : null}
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-medium text-ink">
                    {item.label}
                  </Text>
                  <Text className="mt-1 text-xs text-muted">{item.key}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <Text className="py-8 text-center text-sm text-muted">
          No permissions match this search.
        </Text>
      )}
    </View>
  );
}
