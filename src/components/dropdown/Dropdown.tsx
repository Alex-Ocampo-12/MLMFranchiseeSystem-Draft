import { useRef, useState } from "react";
import { Modal, ScrollView, View, useWindowDimensions } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/typography/Text";
import { MotionView } from "@/components/animation/MotionView";
import type { DropdownProps } from "./Dropdown.types";
export function Dropdown({
  label,
  trigger,
  header,
  items,
  placement = "bottom",
  align = "end",
  dark,
}: DropdownProps) {
  const anchor = useRef<View>(null);
  const [position, setPosition] = useState<{
    x: number;
    y: number;
    height: number;
    width: number;
  } | null>(null);
  const window = useWindowDimensions();
  const width = Math.min(280, window.width - 24);
  const above =
    !!position &&
    (placement === "top" || window.height - position.y - position.height < 260);
  const available = position
    ? above
      ? position.y - 20
      : window.height - position.y - position.height - 20
    : 0;
  const close = () => {
    setPosition(null);
    anchor.current?.focus();
  };
  return (
    <>
      <Pressable
        ref={anchor}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: !!position }}
        onPress={() =>
          anchor.current?.measureInWindow((x, y, width, height) =>
            setPosition({ x, y, width, height }),
          )
        }
        className={
          "min-h-11 flex-row items-center gap-2 rounded-lg p-2 " +
          (dark ? "active:bg-brand-900" : "active:bg-brand-50")
        }
      >
        {trigger}
      </Pressable>
      <Modal
        visible={!!position}
        transparent
        animationType="none"
        onRequestClose={close}
      >
        <View className="flex-1">
          <Pressable
            accessible={false}
            onPress={close}
            className="absolute inset-0"
          />
          {position ? (
            <MotionView
              effect="fade"
              style={{
                position: "absolute",
                width,
                maxHeight: Math.max(120, available),
                left: Math.max(
                  12,
                  Math.min(
                    align === "end"
                      ? position.x + position.width - width
                      : position.x,
                    window.width - width - 12,
                  ),
                ),
                ...(above
                  ? { bottom: window.height - position.y + 8 }
                  : { top: position.y + position.height + 8 }),
              }}
              className="rounded-lg border border-line bg-white p-2"
            >
              <ScrollView keyboardShouldPersistTaps="handled">
                {header ? (
                  <View className="mb-2 border-b border-line px-2 pb-3 pt-1">
                    {header}
                  </View>
                ) : null}
                {items.map((item) => (
                  <Pressable
                    key={item.label}
                    accessibilityRole="menuitem"
                    disabled={item.disabled}
                    onPress={() => {
                      close();
                      item.onSelect();
                    }}
                    className={
                      "min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2 active:bg-brand-50 " +
                      (item.selected ? "bg-brand-50" : "")
                    }
                  >
                    {item.icon ? (
                      <Icon
                        icon={item.icon}
                        size={16}
                        tone={item.danger ? "error" : "brand-700"}
                      />
                    ) : null}
                    <Text
                      className={
                        "flex-1 text-sm " +
                        (item.danger ? "text-error" : "text-ink")
                      }
                    >
                      {item.label}
                    </Text>
                    {item.selected ? (
                      <Text className="text-xs text-brand-700">Selected</Text>
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            </MotionView>
          ) : null}
        </View>
      </Modal>
    </>
  );
}
