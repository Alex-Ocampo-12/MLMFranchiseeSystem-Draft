import { useState } from "react";
import { ModalBusyContext } from "./ModalContext";
import { Modal as NativeModal, ScrollView, View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { DialogHeader } from "./DialogHeader";
import { MotionView } from "@/components/animation/MotionView";
import type { ModalProps } from "./Modal.types";
import { useAppReducedMotion } from "@/hooks/useAppReducedMotion";

const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl" };

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = "md",
  children,
  busy: busyProp,
}: ModalProps) {
  const [saving, setSaving] = useState(false);
  const reduced = useAppReducedMotion();
  const busy = busyProp || saving;
  return (
    <NativeModal
      visible={isOpen}
      transparent
      animationType={reduced ? "none" : "fade"}
      accessibilityLabel={title}
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <View className="flex-1 items-center justify-center bg-black/50 p-4 sm:p-6">
        <Pressable
          accessible={false}
          focusable={false}
          disabled={busy}
          onPress={onClose}
          className="absolute inset-0"
        />
        <MotionView
          effect="dialog"
          className={
            "max-h-[90%] w-full overflow-hidden rounded-lg border border-line bg-white web:shadow-xl " +
            widths[size]
          }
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
            className="min-h-0"
            contentContainerClassName="p-5 sm:p-6"
          >
            <ModalBusyContext.Provider value={setSaving}>
              {children}
            </ModalBusyContext.Provider>
          </ScrollView>
        </MotionView>
      </View>
    </NativeModal>
  );
}
