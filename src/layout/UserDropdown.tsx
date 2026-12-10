import { useState } from "react";
import { router, type Href } from "expo-router";
import {
  ChevronDown,
  LogOut,
  RotateCcw,
  Shield,
  FlaskConical,
} from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { useAuth } from "@/context/AuthContext";
import { useMockData } from "@/hooks/useMockData";
import { mockDb } from "@/mocks/mockDb";
import { MockScenario, AuthAccess } from "@/enums";
import { initials, formatEnum } from "@/utils/format";
import { Icon } from "@/components/Icon";
import { Dropdown } from "@/components/dropdown/Dropdown";
import type { DropdownItem } from "@/components/dropdown/Dropdown.types";
import { ConfirmationModal } from "@/components/modal/ConfirmationModal";
export function UserDropdown({
  sidebar = false,
  compact = false,
}: {
  sidebar?: boolean;
  compact?: boolean;
}) {
  const { user, signOut, can } = useAuth(),
    { scenario } = useMockData();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!user) return null;
  const items: DropdownItem[] = [
    ...(can(AuthAccess.UsersView)
      ? [
        {
          label: "Users",
          icon: Shield,
          onSelect: () => router.push("/administration/users" as Href),
        },
      ]
      : []),
    ...Object.values(MockScenario).map((value) => ({
      label: "Demo: " + formatEnum(value),
      icon: FlaskConical,
      selected: scenario === value,
      onSelect: () => mockDb.setScenario(value),
    })),
    {
      label: "Reset demo records",
      icon: RotateCcw,
      onSelect: () => setConfirmReset(true),
    },
    { label: "Sign out", icon: LogOut, danger: true, onSelect: signOut },
  ];
  return (
    <>
      <Dropdown
        label="Open user menu"
        dark={sidebar}
        placement={sidebar ? "top" : "bottom"}
        align={sidebar ? "start" : "end"}
        items={items}
        header={
          <>
            <Text className="text-sm font-semibold text-ink">{user.name}</Text>
            <Text className="mt-1 text-xs text-muted">{user.email}</Text>
            <Text className="mt-1 font-secondary text-xs text-brand-700">
              {user.role}
            </Text>
          </>
        }
        trigger={
          <>
            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100">
              <Text className="text-sm font-semibold text-brand-800">
                {initials(user.name)}
              </Text>
            </View>
            {!compact ? (
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={
                    "text-sm font-medium " +
                    (sidebar ? "text-white" : "text-ink")
                  }
                >
                  {user.name}
                </Text>
                <Text
                  numberOfLines={1}
                  className={
                    "mt-0.5 font-secondary text-xs " +
                    (sidebar ? "text-brand-200" : "text-muted")
                  }
                >
                  {user.role}
                </Text>
              </View>
            ) : null}
            {!compact ? (
              <Icon
                icon={ChevronDown}
                size={16}
                tone={sidebar ? "brand-200" : "muted"}
              />
            ) : null}
          </>
        }
      />
      <ConfirmationModal
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={mockDb.reset}
        title="Reset demo records?"
        description="Restore the sample records and discard changes made in this draft session."
      />
    </>
  );
}
