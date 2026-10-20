import { useCallback, useRef, useState } from "react";
export function useScrollIndicators() {
  const metrics = useRef({ height: 0, content: 0, offset: 0 });
  const [edges, setEdges] = useState({ up: false, down: false });
  const update = useCallback(() => {
    const { height, content, offset } = metrics.current;
    const next = {
      up: offset > 1,
      down: content > height + 1 && offset < content - height - 1,
    };
    setEdges((previous) =>
      previous.up === next.up && previous.down === next.down ? previous : next,
    );
  }, []);
  return {
    ...edges,
    onLayout: (height: number) => {
      metrics.current.height = height;
      update();
    },
    onContentSizeChange: (height: number) => {
      metrics.current.content = height;
      update();
    },
    onScroll: (offset: number) => {
      metrics.current.offset = offset;
      update();
    },
  };
}
