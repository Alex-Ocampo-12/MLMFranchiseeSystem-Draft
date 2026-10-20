import { motion, useReducedMotion } from "framer-motion";
export function PulseDot({
  pulse,
  className,
}: {
  pulse: boolean;
  className: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className={"h-1.5 w-1.5 shrink-0 rounded-lg " + className}
      animate={{ opacity: pulse && !reduced ? [1, 0.35, 1] : 1 }}
      transition={{ duration: 1.6, repeat: pulse && !reduced ? Infinity : 0 }}
    />
  );
}
