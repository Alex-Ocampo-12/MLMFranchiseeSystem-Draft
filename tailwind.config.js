const steps = [25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const palette = (name) =>
  Object.fromEntries(
    steps.map((step) => [
      step,
      "rgb(var(--" + name + "-" + step + ") / <alpha-value>)",
    ]),
  );
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit_400Regular", "sans-serif"],
        secondary: ["PlusJakartaSans_400Regular", "sans-serif"],
        script: ["KaushanScript_400Regular", "cursive"],
      },
      fontSize: {
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.75rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem" }],
      },
      borderRadius: { lg: "0.5rem" },
      colors: {
        brand: palette("brand"),
        secondary: palette("secondary"),
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        error: "rgb(var(--error) / <alpha-value>)",
      },
    },
  },
  plugins: [],
};