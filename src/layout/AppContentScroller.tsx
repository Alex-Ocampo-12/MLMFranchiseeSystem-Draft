import {
  useCallback,
  useLayoutEffect,
  useRef,
  type PropsWithChildren,
} from "react";
import { ScrollView } from "react-native";
import { usePathname } from "expo-router";
import { PageScrollContext } from "./PageScrollContext";
export function AppContentScroller({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const scroller = useRef<ScrollView>(null);
  const positions = useRef(new Map<string, number>());
  const metrics = useRef({ height: 0, content: 0 });
  const pending = useRef<number | null>(0);
  const restore = useCallback(() => {
    if (pending.current === null) return;
    const target = pending.current;
    const maximum = Math.max(
      0,
      metrics.current.content - metrics.current.height,
    );
    scroller.current?.scrollTo({
      y: Math.min(target, maximum),
      animated: false,
    });
    if (target === 0) pending.current = null;
  }, []);
  useLayoutEffect(() => {
    pending.current = positions.current.get(pathname) ?? 0;
    restore();
  }, [pathname, restore]);
  const scrollToTop = useCallback(() => {
    positions.current.set(pathname, 0);
    pending.current = null;
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [pathname]);
  return (
    <PageScrollContext.Provider value={{ scrollToTop }}>
      <ScrollView
        ref={scroller}
        accessibilityLabel="Application content"
        className="min-h-0 flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => {
          metrics.current.height = event.nativeEvent.layout.height;
          restore();
        }}
        onContentSizeChange={(_, height) => {
          metrics.current.content = height;
          restore();
        }}
        onScrollBeginDrag={() => {
          pending.current = null;
        }}
        onScroll={(event) => {
          const offset = event.nativeEvent.contentOffset.y;
          if (pending.current !== null && Math.abs(offset - pending.current) < 1)
            pending.current = null;
          if (pending.current === null)
            positions.current.set(pathname, offset);
        }}
        scrollEventThrottle={100}
      >
        {children}
      </ScrollView>
    </PageScrollContext.Provider>
  );
}
