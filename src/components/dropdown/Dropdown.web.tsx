import {
  useEffect,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/typography/Text";
import type { DropdownProps } from "./Dropdown.types";
export function Dropdown({
  label,
  trigger,
  header,
  items,
  placement = "bottom",
  align = "end",
  dark,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [portalHost, setPortalHost] = useState<Element | null>(null);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    maxHeight: 400,
    width: 264,
  });
  const triggerRef = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(),
    id = useId();
  const close = useCallback((restore = false) => {
    setOpen(false);
    if (restore) triggerRef.current?.focus();
  }, []);
  const openMenu = () => {
    setPortalHost(triggerRef.current?.closest('[aria-modal="true"]') ?? document.body);
    setOpen(true);
  };
  const closeOnEscape = useCallback(() => {
    if (triggerRef.current?.closest('[aria-modal="true"]')) {
      window.addEventListener("keyup", event => {
        if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); }
      }, { capture: true, once: true });
    }
    close(true);
  }, [close]);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const height = panel.current?.offsetHeight ?? 360,
        width = Math.min(280, window.innerWidth - 24);
      const above =
        placement === "top"
          ? rect.top > 200
          : window.innerHeight - rect.bottom < Math.min(height + 16, 240) &&
          rect.top > height;
      setPosition({
        width,
        left: Math.max(
          12,
          Math.min(
            align === "end" ? rect.right - width : rect.left,
            window.innerWidth - width - 12,
          ),
        ),
        top: above ? Math.max(12, rect.top - height - 8) : rect.bottom + 8,
        maxHeight: Math.max(
          120,
          above ? rect.top - 20 : window.innerHeight - rect.bottom - 20,
        ),
      });
    };
    place();
    const observer = new ResizeObserver(place);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, placement, align]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (
        !panel.current?.contains(event.target as Node) &&
        !triggerRef.current?.contains(event.target as Node)
      )
        close();
    };
    document.addEventListener("pointerdown", outside);
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeOnEscape();
      }
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, close, closeOnEscape]);
  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [
      ...(panel.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? []),
    ];
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeOnEscape();
    } else if (event.key === "Tab") close();
    else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? buttons.length - 1
            : (current +
              (event.key === "ArrowDown" ? 1 : -1) +
              buttons.length) %
            buttons.length;
      buttons[next]?.focus();
    }
  };
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? id : undefined}
        onClick={() => open ? close() : openMenu()}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            openMenu();
            requestAnimationFrame(() =>
              panel.current
                ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
                ?.focus(),
            );
          }
        }}
        className={
          "flex min-h-11 w-full items-center gap-2 rounded-lg p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 " +
          (dark ? "hover:bg-brand-900" : "hover:bg-brand-50")
        }
      >
        {trigger}
      </button>
      {createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div
              ref={panel}
              id={id}
              role="menu"
              aria-label={label}
              onKeyDown={navigate}
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: placement === "top" ? 6 : -6, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: placement === "top" ? 4 : -4 }}
              transition={{ duration: reduced ? 0 : 0.16 }}
              className="custom-scrollbar fixed z-[1000] overflow-y-auto rounded-lg border border-line bg-white p-2 shadow-xl"
              style={position}
            >
              {header ? (
                <View className="mb-2 border-b border-line px-2 pb-3 pt-1">
                  {header}
                </View>
              ) : null}
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    close(true);
                    item.onSelect();
                  }}
                  className={
                    "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 disabled:opacity-50 " +
                    (item.selected ? "bg-brand-50" : "")
                  }
                >
                  {item.icon ? (
                    <Icon
                      icon={item.icon}
                      size={16}
                      tone={item.danger ? "error" : "brand-700"}
                    />
                  ) : null}
                  <Text
                    className={
                      "flex-1 text-sm " +
                      (item.danger ? "text-error" : "text-ink")
                    }
                  >
                    {item.label}
                  </Text>
                  {item.selected ? (
                    <Text className="text-xs text-brand-700">Selected</Text>
                  ) : null}
                </button>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>,
        portalHost ?? document.body,
      )}
    </>
  );
}
