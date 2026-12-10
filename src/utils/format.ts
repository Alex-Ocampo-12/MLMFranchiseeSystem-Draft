const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});
export const formatPeso = (value: number | null | undefined) =>
  value == null || !Number.isFinite(value) ? "—" : peso.format(value);
export const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-PH").format(value);
export const formatEnum = (value?: string | null) =>
  value
    ? value.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "—";
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}
export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? parseDateOnly(value)
    : new Date(value);
  return !date || Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      ...(!/^\d{4}-\d{2}-\d{2}$/.test(value)
        ? { timeZone: "Asia/Manila" }
        : {}),
    }).format(date);
}
export function formatDateTime(value?: string | null) {
  const date = value ? new Date(value) : null;
  return !date || Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Manila",
    }).format(date);
}
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDate(value: string, days: number) {
  const date = parseDateOnly(value)!;
  date.setDate(date.getDate() + days);
  return dateKey(date);
}
export function daysBetween(start: string, end: string) {
  return Math.round(
    (parseDateOnly(end)!.getTime() - parseDateOnly(start)!.getTime()) /
    86400000,
  );
}
export const isEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
