import { Check } from "lucide-react-native";
import { Icon } from "@/components/Icon";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { View } from "react-native";

interface CheckboxProps {
  checked: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Checkbox({
  checked,
  label,
  onCheckedChange,
  disabled = false,
}: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onCheckedChange(!checked)}
      className={
        "flex-row items-center gap-2 rounded-md p-1.5 web:transition-colors web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-secondary-200 " +
        (disabled
          ? "opacity-50 "
          : "hover:bg-white/10 active:bg-white/15 ")
      }
    >
      <View
        className={
          "h-5 w-5 flex-shrink-0 items-center justify-center rounded border " +
          (checked
            ? "border-brand-100 bg-brand-100"
            : "border-white/70 bg-white/10")
        }
      >
        {checked ? <Icon icon={Check} size={13} tone="brand-950" /> : null}
      </View>
      <Text className="text-xs font-medium leading-5 text-brand-100">
        {label}
      </Text>
    </Pressable>
  );
}
