import { useReducedMotion } from "framer-motion";
export function useAppReducedMotion() { return useReducedMotion() ?? false; }
