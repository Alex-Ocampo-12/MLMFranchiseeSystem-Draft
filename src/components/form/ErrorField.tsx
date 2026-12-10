import { Icon } from "@/components/Icon";
import { Text } from "@/components/typography/Text";
import { noticeStyles } from "@/config/noticeStyles";
import type { NoticeType } from "@/types/notice";
import { View } from "react-native";

interface ErrorFieldProps {
  message: string;
  title?: string;
  type?: NoticeType;
}

export function ErrorField({
  message,
  title,
  type = "error",
}: ErrorFieldProps) {
  const appearance = noticeStyles[type];
  const isUrgent = type === "alert" || type === "error";

  return (
    <View
      accessibilityRole={isUrgent ? "alert" : undefined}
      accessibilityLiveRegion={isUrgent ? "assertive" : "polite"}
      className={
        "flex-row items-start gap-2 rounded-lg border p-3 " +
        appearance.wrapperClassName
      }
    >
      <View className="pt-0.5">
        <Icon icon={appearance.icon} size={14} tone={appearance.iconTone} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        {title ? (
          <Text
            className={
              "text-xs font-semibold leading-5 " + appearance.textClassName
            }
          >
            {title}
          </Text>
        ) : null}
        <Text
          className={"text-xs leading-5 " + appearance.textClassName}
        >
          {message}
        </Text>
      </View>
    </View>
  );
}
