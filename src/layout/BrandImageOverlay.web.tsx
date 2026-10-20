export function BrandImageOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(155deg, rgb(var(--brand-950) / 0.82) 0%, rgb(var(--brand-800) / 0.54) 48%, rgb(var(--brand-950) / 0.92) 100%)",
      }}
    />
  );
}
