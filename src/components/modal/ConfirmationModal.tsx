import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Modal } from "./Modal";
import { Button } from "@/components/form/Button";
export function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <Text className="text-sm leading-6 text-muted">{description}</Text>
      <View className="mt-6 flex-row justify-end gap-2">
        <Button variant="outline" onPress={onClose}>
          Cancel
        </Button>
        <Button
          onPress={() => {
            onConfirm();
            onClose();
          }}
        >
          Confirm
        </Button>
      </View>
    </Modal>
  );
}
