import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react-native";
import { Icon } from "@/components/Icon";
import type { SearchableSelectProps } from "./SearchableSelect.types";
export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "All",
  disabled = false,
  error,
  required,
}: SearchableSelectProps) {
  const id = useId(),
    input = useRef<HTMLInputElement>(null),
    panel = useRef<HTMLDivElement>(null),
    container = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(""),
    [highlighted, setHighlighted] = useState(0);
  const [host, setHost] = useState<Element | null>(null);
  const [position, setPosition] = useState({
    left: 0,
    top: 0,
    width: 200,
    maxHeight: 240,
  });
  const reduced = useReducedMotion();
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()),
  );
  const activeIndex = Math.min(highlighted, filtered.length - 1);
  const visible = open && !disabled;
  const close = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);
  const show = () => {
    setHost(input.current?.closest('[aria-modal="true"]') ?? document.body);
    setSearch("");
    setHighlighted(
      Math.max(
        0,
        options.findIndex(
          (option) => option.value === value && !option.disabled,
        ),
      ),
    );
    setOpen(true);
  };
  const select = (index: number) => {
    const option = filtered[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
    input.current?.focus();
  };
  useLayoutEffect(() => {
    if (!visible) return;
    const place = () => {
      const rect = input.current!.getBoundingClientRect();
      const below = innerHeight - rect.bottom - 12,
        above = rect.top - 12;
      const desired = Math.min(240, Math.max(44, filtered.length * 44 + 8));
      const upward = below < desired && above > below;
      const maxHeight = Math.min(
        240,
        Math.max(44, upward ? above - 4 : below - 4),
      );
      setPosition({
        left: Math.max(8, Math.min(rect.left, innerWidth - rect.width - 8)),
        top: upward
          ? rect.top - Math.min(desired, maxHeight) - 4
          : rect.bottom + 4,
        width: rect.width,
        maxHeight,
      });
    };
    place();
    const observer = new ResizeObserver(place);
    if (input.current) observer.observe(input.current);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [visible, filtered.length]);
  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: Event) => {
      if (
        !container.current?.contains(event.target as Node) &&
        !panel.current?.contains(event.target as Node)
      )
        close();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [visible, close]);
  useEffect(() => {
    if (visible)
      panel.current
        ?.querySelector('[data-highlighted="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [visible, activeIndex]);
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && visible) {
      event.preventDefault();
      event.stopPropagation();
      if (input.current?.closest('[aria-modal="true"]'))
        window.addEventListener(
          "keyup",
          (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopImmediatePropagation();
            }
          },
          { once: true, capture: true },
        );
      close();
    } else if (event.key === "Tab") close();
    else if (event.key === "Enter" && visible) {
      event.preventDefault();
      select(activeIndex);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!visible) {
        show();
        return;
      }
      const enabled = filtered
        .map((option, index) => (option.disabled ? -1 : index))
        .filter((index) => index >= 0);
      const current = enabled.indexOf(activeIndex);
      const next =
        event.key === "Home"
          ? enabled[0]
          : event.key === "End"
            ? enabled[enabled.length - 1]
            : enabled[
            (current +
              (event.key === "ArrowDown" ? 1 : -1) +
              enabled.length) %
            enabled.length
            ];
      setHighlighted(next ?? 0);
    }
  };
  return (
    <div ref={container} className="min-w-[130px] flex-1">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium leading-5 text-ink"
      >
        {label}
        {required ? <span className="text-error"> *</span> : null}
      </label>
      <div className="relative">
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={visible}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-controls={visible ? id + "-options" : undefined}
          aria-activedescendant={
            visible && activeIndex >= 0
              ? id + "-option-" + activeIndex
              : undefined
          }
          aria-invalid={!!error}
          aria-required={required}
          aria-describedby={error ? id + "-error" : undefined}
          disabled={disabled}
          autoComplete="off"
          placeholder={placeholder}
          value={
            visible
              ? search
              : (options.find((option) => option.value === value)?.label ?? "")
          }
          onClick={() => {
            if (!visible) show();
          }}
          onKeyDown={keyDown}
          onChange={(event) => {
            if (!visible) show();
            setSearch(event.target.value);
            setHighlighted(0);
          }}
          className={
            "h-11 w-full rounded-lg border bg-white px-4 pr-10 text-sm text-ink outline-none transition-colors placeholder:text-muted disabled:cursor-not-allowed disabled:bg-canvas disabled:opacity-50 " +
            (error
              ? "border-red-500 focus:ring-[3px] focus:ring-red-500/20"
              : "border-line hover:border-brand-300 focus:border-brand-600 focus:ring-[3px] focus:ring-brand-600/20")
          }
        />
        <span
          className={
            "pointer-events-none absolute right-3 top-3.5 transition-transform " +
            (visible ? "rotate-180" : "")
          }
        >
          <Icon icon={ChevronDown} size={16} />
        </span>
      </div>
      {error ? (
        <span
          id={id + "-error"}
          role="alert"
          className="mt-1.5 block text-xs leading-5 text-error"
        >
          {error}
        </span>
      ) : null}
      {createPortal(
        <AnimatePresence>
          {visible ? (
            <motion.div
              ref={panel}
              id={id + "-options"}
              role="listbox"
              aria-label={label}
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.12 }}
              className="fixed z-[1100] overflow-auto rounded-lg border border-line bg-white p-1 shadow-lg"
              style={position}
            >
              {filtered.length ? (
                filtered.map((option, index) => (
                  <div
                    key={option.value}
                    id={id + "-option-" + index}
                    role="option"
                    aria-selected={option.value === value}
                    aria-disabled={option.disabled}
                    data-highlighted={index === activeIndex}
                    onPointerMove={() => {
                      if (!option.disabled) setHighlighted(index);
                    }}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => select(index)}
                    className={
                      "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm " +
                      (option.disabled
                        ? "cursor-not-allowed text-muted opacity-50"
                        : "cursor-pointer text-ink hover:bg-brand-50 ") +
                      (index === activeIndex || option.value === value
                        ? " bg-brand-50"
                        : "")
                    }
                  >
                    <span>{option.label}</span>
                    {option.value === value ? (
                      <Icon icon={Check} size={16} tone="brand-600" />
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="px-3 py-4 text-sm text-muted">
                  No matching options.
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>,
        host ?? document.body,
      )}
    </div>
  );
}
