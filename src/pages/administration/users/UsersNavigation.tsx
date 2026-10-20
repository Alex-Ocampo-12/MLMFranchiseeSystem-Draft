import { Link, usePathname, type Href } from "expo-router";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { useAuth } from "@/context/AuthContext";
import { AuthAccess } from "@/enums";
export function UsersNavigation() {
  const path = usePathname(),
    { can } = useAuth();
  const tabs = [
    { label: "Users", path: "/administration/users" },
    ...(can(AuthAccess.UserAccessEdit)
      ? [
        {
          label: "Admin Role Settings",
          path: "/administration/users/role-settings",
        },
      ]
      : []),
  ];
  return (
    <View
      role="navigation"
      aria-label="Users navigation"
      className="mb-5 flex-row flex-wrap gap-2 border-b border-line pb-3"
    >
      {tabs.map((tab) => (
        <Link key={tab.path} href={tab.path as Href} asChild>
          <Pressable
            accessibilityState={{ selected: path === tab.path }}
            className={
              "min-h-11 justify-center rounded-lg px-4 py-2 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 " +
              (path === tab.path
                ? "bg-brand-600"
                : "bg-white hover:bg-brand-50")
            }
          >
            <Text
              className={
                "text-sm font-medium " +
                (path === tab.path ? "text-white" : "text-brand-700")
              }
            >
              {tab.label}
            </Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
