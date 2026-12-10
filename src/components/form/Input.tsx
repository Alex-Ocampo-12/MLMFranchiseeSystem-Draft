import { useId, useRef, useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { Eye, EyeOff, type LucideIcon } from "lucide-react-native";
import { Icon, useToken } from "@/components/Icon";
import { Label } from "./Label";

export interface InputProps extends Omit<TextInputProps, "className"> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  icon?: LucideIcon;
  suffix?: string;
  className?: string;
  labelClassName?: string;
}

export function Input({
  label,
  error,
  hint,
  required,
  icon,
  suffix,
  secureTextEntry,
  className = "",
  labelClassName = "",
  editable = true,
  multiline = false,
  onFocus,
  onBlur,
  style,
  nativeID,
  ...props
}: InputProps) {
  const id = useId();
  const inputRef = useRef<TextInput>(null);
  const muted = useToken("muted");
  const selection = useToken("brand-600");
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const messageId = id + "-message";
  return (
    <View className={"min-w-0 " + className}>
      {label ? (
        <Label nativeID={id} required={required} className={labelClassName}>
          {label}
        </Label>
      ) : null}
      <View
        className={
          "flex-row gap-2 rounded-lg border px-4 web:transition-colors web:duration-150 " +
          (multiline ? "min-h-24 items-start " : "h-11 items-center ") +
          (!editable ? "border-line bg-canvas opacity-50 " : "bg-white ") +
          (error
            ? "border-red-500 " +
            (focused && editable ? "web:ring-[3px] web:ring-red-500/20 " : "")
            : focused && editable
              ? "border-brand-600 web:ring-[3px] web:ring-brand-600/20 "
              : "border-line ")
        }
      >
        {icon ? (
          <View className={multiline ? "pt-3" : ""}>
            <Icon icon={icon} size={16} />
          </View>
        ) : null}
        <TextInput
          {...props}
          ref={inputRef}
          nativeID={nativeID ?? id + "-input"}
          editable={editable}
          multiline={multiline}
          accessibilityLabel={
            label ?? props.accessibilityLabel ?? props.placeholder
          }
          accessibilityLabelledBy={label ? id : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          aria-invalid={!!error}
          className={
            "min-w-0 flex-1 bg-transparent py-2.5 text-sm leading-5 text-ink web:outline-none " +
            (multiline ? "min-h-24" : "h-full")
          }
          style={[
            { fontFamily: "Outfit_400Regular" },
            multiline ? { textAlignVertical: "top" } : undefined,
            style,
          ]}
          placeholderTextColor={muted}
          selectionColor={selection}
          underlineColorAndroid="transparent"
          secureTextEntry={secureTextEntry && !visible}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {suffix ? (
          <View className="h-full justify-center border-l border-line pl-3">
            <Text className="text-xs font-medium text-muted">{suffix}</Text>
          </View>
        ) : null}
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            accessibilityState={{ disabled: !editable }}
            disabled={!editable}
            onPress={() => {
              setVisible((v) => !v);
              inputRef.current?.focus();
            }}
            hitSlop={2}
            className="-mr-3 h-10 w-11 items-center justify-center rounded-lg hover:bg-brand-50 active:bg-brand-100 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600"
          >
            <Icon icon={visible ? EyeOff : Eye} size={16} />
          </Pressable>
        ) : null}
      </View>
      {error || hint ? (
        <Text
          nativeID={messageId}
          accessibilityRole={error ? "alert" : undefined}
          className={
            "mt-1.5 text-xs leading-5 " + (error ? "text-error" : "text-muted")
          }
        >
          {error ?? hint}
        </Text>
      ) : null}
    </View>
  );
}
