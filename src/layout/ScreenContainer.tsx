import { MotionView } from "@/components/animation/MotionView";
import type { PropsWithChildren } from "react";
export function ScreenContainer({ children }: PropsWithChildren) {
  return (
    <MotionView
      effect="fade"
      className="w-full max-w-[1560px] self-center p-4 sm:p-6 xl:p-8"
      style={{ flexGrow: 1, flexShrink: 0 }}
    >
      {children}
    </MotionView>
  );
}
