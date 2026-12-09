import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { View } from "react-native";
import { ToastViewport } from "@/components/alert/ToastViewport";
import type { NoticeType } from "@/types/notice";

export interface ToastOptions {
  title?: string;
  type?: NoticeType;
  duration?: number;
}

export interface ToastItem {
  id: number;
  title?: string;
  message: string;
  type: NoticeType;
  duration: number;
}

interface ToastContextValue {
  showToast: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const toast: ToastItem = {
        id: ++nextId.current,
        message,
        title: options.title,
        type: options.type ?? "positive",
        duration: options.duration ?? 4000,
      };
      setToasts((current) => [...current.slice(-2), toast]);
    },
    [],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      <View className="flex-1">
        {children}
        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("ToastProvider is required");
  return value;
}
