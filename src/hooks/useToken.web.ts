// Web SVG and native-web controls resolve the same global.css variables in CSS.
export function useToken(name: string) {
  return "rgb(var(--" + name + "))";
}
