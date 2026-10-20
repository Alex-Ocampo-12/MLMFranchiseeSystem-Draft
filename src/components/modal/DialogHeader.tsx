import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { X, type LucideIcon } from "lucide-react-native";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/form/Button";

export function DialogHeader({
  title,
  subtitle,
  icon,
  onClose,
  busy,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <View className="flex-row items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
      {icon ? <Icon icon={icon} size={16} tone="brand-600" /> : null}
      <View className="min-w-0 flex-1">
        <Text
          accessibilityRole="header"
          className="text-base font-semibold leading-6 text-ink"
        >
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-0.5 text-xs leading-5 text-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Button
        variant="text"
        icon={X}
        iconPosition="icon-only"
        accessibilityLabel="Close dialog"
        disabled={busy}
        onPress={onClose}
      />
    </View>
  );
}
