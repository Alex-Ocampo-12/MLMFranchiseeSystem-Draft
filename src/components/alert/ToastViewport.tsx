import { useEffect } from "react";
import {
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { Icon, useToken } from "@/components/Icon";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { noticeStyles } from "@/config/noticeStyles";
import type { ToastItem } from "@/context/ToastContext";

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const toastWidth = Math.max(0, Math.min(380, width - 24));

  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { zIndex: 1000 }]}
    >
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: insets.top + 12,
          right: 12,
          width: toastWidth,
        }}
        className="gap-2"
      >
        {[...toasts].reverse().map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </View>
    </View>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const appearance = noticeStyles[toast.type];
  const accentColor = useToken(appearance.accentTone);
  const isUrgent = toast.type === "alert" || toast.type === "error";

  useEffect(() => {
    if (toast.duration <= 0) return;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [onDismiss, toast.duration, toast.id]);

  return (
    <View
      accessibilityRole={isUrgent ? "alert" : undefined}
      accessibilityLiveRegion={isUrgent ? "assertive" : "polite"}
      className={
        "relative flex-row items-start gap-3 overflow-hidden rounded-lg border p-3 pr-2 shadow-lg " +
        appearance.wrapperClassName
      }
    >
      <View
        className={
          "h-10 w-10 shrink-0 items-center justify-center rounded-lg border " +
          appearance.iconBoxClassName
        }
      >
        <Icon icon={appearance.icon} size={18} tone={appearance.iconTone} />
      </View>
      <View className="min-w-0 flex-1 justify-center py-0.5">
        {toast.title ? (
          <Text
            className={
              "text-sm font-semibold leading-5 " + appearance.textClassName
            }
          >
            {toast.title}
          </Text>
        ) : null}
        <Text
          className={
            "text-xs leading-5 " + appearance.textClassName
          }
        >
          {toast.message}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        onPress={() => onDismiss(toast.id)}
        hitSlop={4}
        className="h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 active:bg-black/10 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600"
      >
        <Icon icon={X} size={15} tone="muted" />
      </Pressable>
      {toast.duration > 0 ? (
        <View
          pointerEvents="none"
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ backgroundColor: accentColor, opacity: 0.45 }}
        />
      ) : null}
    </View>
  );
}
