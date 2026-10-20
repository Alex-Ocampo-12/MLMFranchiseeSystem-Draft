import {
  Pressable as NativePressable,
  type PressableProps,
  type View,
} from "react-native";
import type { Ref } from "react";
export function Pressable({
  accessibilityState,
  ...props
}: PressableProps & {
  className?: string;
  ref?: Ref<View>;
  "aria-pressed"?: boolean;
}) {
  const role = props.role ?? props.accessibilityRole;
  return (
    <NativePressable
      {...props}
      accessibilityState={accessibilityState}
      aria-checked={props["aria-checked"] ?? accessibilityState?.checked}
      aria-expanded={props["aria-expanded"] ?? accessibilityState?.expanded}
      aria-busy={props["aria-busy"] ?? accessibilityState?.busy}
      aria-disabled={props["aria-disabled"] ?? accessibilityState?.disabled}
      aria-selected={
        props["aria-selected"] ??
        (["tab", "option", "treeitem", "row"].includes(String(role))
          ? accessibilityState?.selected
          : undefined)
      }
      aria-pressed={
        props["aria-pressed"] ??
        (role === "button" ? accessibilityState?.selected : undefined)
      }
    />
  );
}
