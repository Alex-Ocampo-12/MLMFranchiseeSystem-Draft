import { useState } from "react";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { Check, Search } from "lucide-react-native";
import type { Option } from "@/types/domain";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/modal/Modal";
import { Button } from "./Button";
import { Input } from "./Input";
type ModalSelectProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  options: Option[];
  value: string[];
  onSubmit: (value: string[]) => void;
};
export function ModalSelect(props: ModalSelectProps) {
  return props.isOpen ? <ModalSelectContent {...props} /> : null;
}
function ModalSelectContent({
  isOpen,
  onClose,
  title,
  options,
  value,
  onSubmit,
}: ModalSelectProps) {
  const [selected, setSelected] = useState(value),
    [search, setSearch] = useState("");
  const visible = options.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <Input
        icon={Search}
        placeholder="Search items"
        value={search}
        onChangeText={setSearch}
      />
      <View className="my-3 gap-1">
        {visible.map((option) => (
          <Pressable
            key={option.value}
            disabled={option.disabled}
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: selected.includes(option.value),
              disabled: option.disabled,
            }}
            onPress={() =>
              setSelected((prev) =>
                prev.includes(option.value)
                  ? prev.filter((v) => v !== option.value)
                  : [...prev, option.value],
              )
            }
            className="web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-h-12 flex-row items-center justify-between rounded-lg bg-canvas p-3"
          >
            <Text className="text-sm text-ink">{option.label}</Text>
            {selected.includes(option.value) ? (
              <Icon icon={Check} tone="brand-600" />
            ) : null}
          </Pressable>
        ))}
      </View>
      <View className="flex-row justify-end gap-2">
        <Button variant="outline" onPress={onClose}>
          Cancel
        </Button>
        <Button
          onPress={() => {
            onSubmit(selected);
            onClose();
          }}
        >
          Apply selection
        </Button>
      </View>
    </Modal>
  );
}
