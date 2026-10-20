import { createContext, useContext, type PropsWithChildren } from "react";
import { View } from "react-native";
const SkeletonContext = createContext(false);
export function SkeletonContainer({
  loading,
  children,
}: PropsWithChildren<{ loading: boolean }>) {
  return (
    <SkeletonContext.Provider value={loading}>
      {children}
    </SkeletonContext.Provider>
  );
}
export function SkeletonBlock({
  children,
  className = "h-5 w-40",
}: PropsWithChildren<{ className?: string }>) {
  const loading = useContext(SkeletonContext);
  return loading ? (
    <View
      accessibilityLabel="Loading"
      className={"rounded-lg bg-slate-200 " + className}
    />
  ) : (
    <>{children}</>
  );
}
export function CollectionSkeleton() {
  return (
    <View accessibilityLabel="Loading records" className="gap-3 p-5">
      {Array.from({ length: 5 }, (_, i) => (
        <View
          key={i}
          className="flex-row items-center gap-3 border-b border-line py-3"
        >
          <View className="h-10 w-10 rounded-lg bg-brand-50" />
          <View className="flex-1 gap-2">
            <View className="h-4 w-2/3 rounded-lg bg-slate-100" />
            <View className="h-3 w-1/3 rounded-lg bg-slate-100" />
          </View>
        </View>
      ))}
    </View>
  );
}
