import { Text } from "@/components/typography/Text";

export function AuthWelcome() {
  return (
    <Text
      accessibilityRole="header"
      className="mb-6 self-center font-script text-5xl leading-[1.2] text-white"
      style={{
        textShadowColor: "#ca5d0f",
        textShadowOffset: { width: 2, height: 2 },
        textShadowRadius: 1,
      }}
    >
      Welcome!
    </Text>
  );
}
