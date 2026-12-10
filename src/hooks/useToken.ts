import { useUnstableNativeVariable } from "nativewind";
export function useToken(name: string) {
  const value = useUnstableNativeVariable("--" + name);
  const raw = String(value ?? "27 43 34");
  return raw.startsWith("#") || raw.startsWith("rgb")
    ? raw
    : "rgb(" + raw.trim().split(/\s+/).join(",") + ")";
}
