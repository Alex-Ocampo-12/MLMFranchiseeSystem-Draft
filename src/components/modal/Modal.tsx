import { BottomSheet, Host } from "@expo/ui";
import { useState } from "react";
import { ModalBusyContext } from "./ModalContext";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";

import { DialogHeader } from "./DialogHeader";
import type { ModalProps } from "./Modal.types";
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  busy: busyProp,
}: ModalProps) {
  const [saving, setSaving] = useState(false);
  const busy = busyProp || saving;
  if (!isOpen) return null;
  return (
    <Host
      colorScheme="light"
      style={{ position: "absolute", width: 0, height: 0 }}
    >
      <BottomSheet
        isPresented={isOpen}
        onDismiss={() => {
          if (!busy) onClose();
        }}
        contentPadding={0}
        snapPoints={["full"]}
        shouldDismissOnBackPress={!busy}
        shouldDismissOnClickOutside={!busy}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <DialogHeader
            title={title}
            subtitle={subtitle}
            icon={icon}
            onClose={onClose}
            busy={busy}
          />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="p-5 pb-12"
          >
            <ModalBusyContext.Provider value={setSaving}>
              {children}
            </ModalBusyContext.Provider>
          </ScrollView>
        </KeyboardAvoidingView>
      </BottomSheet>
    </Host>
  );
}
