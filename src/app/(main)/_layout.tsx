import { Slot } from "expo-router";
import { AppLayout } from "@/layout/AppLayout";
export default function MainLayout() {
  return (
    <AppLayout>
      <Slot />
    </AppLayout>
  );
}
